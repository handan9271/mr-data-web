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
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Mr Data is not available.");
    }

    setState("speaking");
    addMessage("bot", data.answer);
    modePill.textContent = data.mode === "deepseek" ? "DeepSeek Live" : "Demo Mode";
    history.push({ role: "user", content: question });
    history.push({ role: "assistant", content: data.answer });
  } catch (error) {
    setState("speaking");
    addMessage("bot", `我现在无法连接 AI 服务，但可以继续用本地模式帮助你。错误信息：${error.message}`);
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
