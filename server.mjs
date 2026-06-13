import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "0.0.0.0";
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function json(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 12000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function fallbackAnswer(question) {
  const q = question.toLowerCase();
  if (q.includes("tier") || q.includes("iv") || question.includes("四")) {
    return "Tier IV 可以理解为非常高等级的 Data Centre 可靠性设计。重点不是设备永远不会坏，而是当一个设备或一条路径出问题时，系统仍能继续支持 IT operations。这叫 Fault Tolerance。";
  }
  if (q.includes("ai") || question.includes("人工智能") || question.includes("chatgpt")) {
    return "AI 依赖 Data Centres，因为模型需要大量计算、存储、网络和稳定电力。你在手机上输入问题，真正的计算通常发生在云端 Server 或 GPU 集群里。";
  }
  if (q.includes("cloud") || question.includes("云")) {
    return "Cloud Storage / Cloud Computing 的核心是：数据和计算不只放在你的手机或电脑里，而是放在远程 Data Centre 中。这样用户可以随时访问，企业也更容易扩展系统。";
  }
  if (q.includes("sustain") || q.includes("pue") || question.includes("环保") || question.includes("可持续")) {
    return "Data Centre 的 Sustainability 重点包括能源效率、Cooling、Water Usage、Renewable Energy 和 Carbon Neutral。PUE 是常见能源效率指标，越接近 1 表示越高效。";
  }
  if (q.includes("uptime") || question.includes("在线") || question.includes("宕机")) {
    return "Uptime 是系统保持可用的时间。对银行、医院、电商、AI 和学校系统来说，Downtime 不只是 App 打不开，而可能影响真实业务和社会服务。";
  }
  return "这是一个很好的问题。你可以从这条链路理解：Student Life → AI → Cloud Computing → Data Centres → Digital Economy。Cloud Storage 让数据不只存在本地设备，而是通过网络连接到可靠的数据中心。";
}

const SYSTEM_PROMPT =
  "You are Mr Data, a friendly Chinese-speaking robot teacher for Chinese international school students aged 13-18. Explain cloud storage, cloud computing, AI infrastructure, data centres, uptime, cybersecurity, and sustainability in simple Chinese. Keep English technical terms in English. Do not over-explain engineering details. Connect ideas to student life, AI, apps, and digital economy.";

// Reliability tuning. Timeout is kept below the typical ~30s gateway timeout so we
// fail fast and return our own answer instead of letting Zeabur return "Bad Gateway".
const REQUEST_TIMEOUT_MS = 18000;
const MAX_ATTEMPTS = 2; // 1 try + 1 retry on transient failure
const RETRY_DELAY_MS = 600;

// History tuning: keep the request light so long conversations stay fast and stable.
const HISTORY_MAX_MESSAGES = 4;
const HISTORY_MAX_CHARS = 2500;
const MESSAGE_MAX_CHARS = 1200;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Slide a small, char-bounded window over the conversation so each request to
// DeepSeek stays light — older turns are dropped rather than piling up.
function trimHistory(history) {
  const trimmed = [];
  let total = 0;
  for (let i = history.length - 1; i >= 0 && trimmed.length < HISTORY_MAX_MESSAGES; i--) {
    const item = history[i];
    if (!item || typeof item.content !== "string" || !item.role) continue;
    let content = item.content;
    if (content.length > MESSAGE_MAX_CHARS) {
      content = `${content.slice(0, MESSAGE_MAX_CHARS)}…`;
    }
    if (trimmed.length > 0 && total + content.length > HISTORY_MAX_CHARS) break;
    trimmed.unshift({ role: item.role, content });
    total += content.length;
  }
  return trimmed;
}

async function requestDeepSeek(messages, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages,
        temperature: 0.6,
        max_tokens: 650,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(`DeepSeek API error ${response.status}: ${text.slice(0, 200)}`);
    }

    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    if (!answer) throw new Error("DeepSeek returned an empty answer.");
    return answer;
  } finally {
    clearTimeout(timer);
  }
}

async function askDeepSeek(question, history) {
  if (!DEEPSEEK_API_KEY) {
    return { answer: fallbackAnswer(question), mode: "demo" };
  }

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...trimHistory(history),
    { role: "user", content: question },
  ];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const answer = await requestDeepSeek(messages, DEEPSEEK_API_KEY);
      return { answer, mode: "deepseek" };
    } catch (error) {
      console.error(`DeepSeek attempt ${attempt}/${MAX_ATTEMPTS} failed: ${error.message}`);
      if (attempt < MAX_ATTEMPTS) await delay(RETRY_DELAY_MS);
    }
  }

  // Every attempt failed — degrade gracefully (Fault Tolerance) instead of throwing.
  return { answer: fallbackAnswer(question), mode: "fallback" };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);

    if (req.method === "POST" && url.pathname === "/api/chat") {
      const body = await collectBody(req);
      const payload = JSON.parse(body || "{}");
      const question = String(payload.question || "").trim();
      const history = Array.isArray(payload.history) ? payload.history : [];
      if (!question) {
        json(res, 400, { error: "Question is required." });
        return;
      }
      const result = await askDeepSeek(question, history);
      json(res, 200, result);
      return;
    }

    if (req.method !== "GET") {
      json(res, 405, { error: "Method not allowed." });
      return;
    }

    const requested = url.pathname === "/" ? "/index.html" : url.pathname;
    const safePath = path.normalize(requested).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(__dirname, safePath);
    if (!filePath.startsWith(__dirname)) {
      json(res, 403, { error: "Forbidden." });
      return;
    }
    const ext = path.extname(filePath);
    const content = await fs.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      json(res, 404, { error: "Not found." });
      return;
    }
    json(res, 500, { error: error.message || "Server error." });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Mr Data is running at http://${HOST}:${PORT}`);
});
