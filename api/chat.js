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

async function askDeepSeek(question, history) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return { answer: fallbackAnswer(question), mode: "demo" };
  }

  const messages = [
    {
      role: "system",
      content:
        "You are Mr Data, a friendly Chinese-speaking robot teacher for Chinese international school students aged 13-18. Explain cloud storage, cloud computing, AI infrastructure, data centres, uptime, cybersecurity, and sustainability in simple Chinese. Keep English technical terms in English. Do not over-explain engineering details. Connect ideas to student life, AI, apps, and digital economy.",
    },
    ...history.slice(-6),
    { role: "user", content: question },
  ];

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
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`DeepSeek API error ${response.status}: ${text.slice(0, 300)}`);
  }

  const data = await response.json();
  return {
    answer: data?.choices?.[0]?.message?.content || fallbackAnswer(question),
    mode: "deepseek",
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const question = String(req.body?.question || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    if (!question) {
      res.status(400).json({ error: "Question is required." });
      return;
    }

    const result = await askDeepSeek(question, history);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message || "Server error." });
  }
}
