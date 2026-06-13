const robot = document.getElementById("robot");
const stateText = document.getElementById("stateText");
const modePill = document.getElementById("modePill");
const messages = document.getElementById("messages");
const form = document.getElementById("chatForm");
const input = document.getElementById("questionInput");
const sendButton = document.getElementById("sendButton");
const resetButton = document.getElementById("resetButton");
const suggestionButtons = document.querySelectorAll(".suggestions button");

const history = [];

const states = {
  idle: "Ready to teach",
  listening: "Listening to your question",
  thinking: "Thinking like a cloud teacher",
  speaking: "Explaining in student language",
};

function setState(state) {
  robot.dataset.state = state;
  stateText.textContent = states[state] || states.idle;
}

function addMessage(role, text) {
  const article = document.createElement("article");
  article.className = `message ${role === "user" ? "user" : "bot"}`;

  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "U" : "M";

  const bubble = document.createElement("div");
  const p = document.createElement("p");
  p.textContent = text;
  bubble.appendChild(p);

  article.appendChild(avatar);
  article.appendChild(bubble);
  messages.appendChild(article);
  messages.scrollTop = messages.scrollHeight;
}

async function askMrData(question) {
  setState("thinking");
  sendButton.disabled = true;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, history }),
    });

    // Read as text first: a gateway 502 returns "Bad Gateway", not JSON, and
    // calling response.json() on that would throw and break the chat.
    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (!response.ok || !data || typeof data.answer !== "string") {
      throw new Error(data?.error || `服务暂时不可用 (${response.status})`);
    }

    setState("speaking");
    addMessage("bot", data.answer);
    modePill.textContent = data.mode === "deepseek" ? "DeepSeek Live" : "本地模式";
    history.push({ role: "user", content: question });
    history.push({ role: "assistant", content: data.answer });
  } catch (error) {
    setState("speaking");
    addMessage(
      "bot",
      "AI 老师暂时有点忙（云端 Data Centre 繁忙），请过几秒再问一次 🙂 这正是我们要讲的 Uptime 和 Fault Tolerance。"
    );
    console.error("askMrData failed:", error);
  } finally {
    sendButton.disabled = false;
    setTimeout(() => setState("idle"), 900);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question) return;
  addMessage("user", question);
  input.value = "";
  askMrData(question);
});

input.addEventListener("focus", () => setState("listening"));
input.addEventListener("blur", () => {
  if (!input.value.trim()) setState("idle");
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

suggestionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.textContent.trim();
    input.focus();
    setState("listening");
  });
});

resetButton.addEventListener("click", () => {
  history.length = 0;
  messages.innerHTML = "";
  addMessage("bot", "已重置。我是 Mr Data，请继续问我关于 Cloud Storage、AI infrastructure 或 Data Centre 的问题。");
  setState("idle");
});

setState("idle");
