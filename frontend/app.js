const API_BASE = "";

const conversationEl = document.getElementById("conversation");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("startBtn");
const listenBtn = document.getElementById("listenBtn");
const transcriptInput = document.getElementById("transcriptInput");
const sendBtn = document.getElementById("sendBtn");

let messages = [];
let recognition = null;
let synthesis = window.speechSynthesis;
let isListening = false;

function setStatus(text, className = "idle") {
  statusEl.textContent = text;
  statusEl.className = "status " + className;
}

function appendMessage(role, content) {
  const wrap = document.createElement("div");
  wrap.className = "message " + role;
  wrap.innerHTML = `<div class="role">${role}</div><div class="bubble">${escapeHtml(content)}</div>`;
  conversationEl.appendChild(wrap);
  conversationEl.scrollTop = conversationEl.scrollHeight;
}

function escapeHtml(s) {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

async function sendUserMessage(text) {
  if (!text.trim()) return;
  messages.push({ role: "user", content: text.trim() });
  appendMessage("user", text.trim());
  transcriptInput.value = "";
  setStatus("Thinking…", "listening");

  try {
    const res = await fetch(API_BASE + "/api/conversation/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.reply || "Request failed");

    messages.push({ role: "assistant", content: data.reply });
    appendMessage("assistant", data.reply);

    if (data.booking) {
      setStatus("Creating calendar event…", "listening");
      const calRes = await fetch(API_BASE + "/api/calendar/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.booking),
      });
      const calData = await calRes.json();
      if (calRes.ok && calData.success) {
        const confirm = "I've added the event to your calendar.";
        appendMessage("assistant", confirm);
        messages.push({ role: "assistant", content: confirm });
        speak(confirm);
        setStatus("Event created", "speaking");
      } else {
        const errMsg = "Calendar error: " + (calData.error || "Could not create event.");
        appendMessage("assistant", errMsg);
        speak(errMsg);
        setStatus("Calendar error", "error");
      }
      return;
    }

    speak(data.reply);
    setStatus("Ready", "idle");
  } catch (err) {
    const msg = err.message || "Something went wrong.";
    setStatus("Error", "error");
    appendMessage("assistant", "Sorry, " + msg);
    speak("Sorry, " + msg);
  }
}

function speak(text) {
  if (!synthesis) return;
  synthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  u.onstart = () => setStatus("Speaking…", "speaking");
  u.onend = () => setStatus("Ready", "idle");
  synthesis.speak(u);
}

async function startConversation() {
  startBtn.disabled = true;
  listenBtn.disabled = false;
  messages = [];
  conversationEl.innerHTML = "";
  setStatus("Starting…", "listening");

  try {
    const res = await fetch(API_BASE + "/api/conversation/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Hello, I'd like to schedule a meeting." }],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");

    messages.push(
      { role: "user", content: "Hello, I'd like to schedule a meeting." },
      { role: "assistant", content: data.reply }
    );
    appendMessage("user", "Hello, I'd like to schedule a meeting.");
    appendMessage("assistant", data.reply);
    speak(data.reply);
    setStatus("Ready", "idle");
  } catch (err) {
    setStatus("Error", "error");
    appendMessage("assistant", "Sorry, I couldn't start. " + (err.message || "Please try again."));
  }
  startBtn.disabled = false;
}

function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    listenBtn.style.display = "none";
    return;
  }
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = "en-US";

  recognition.onresult = (e) => {
    const text = e.results[0][0].transcript;
    if (text) sendUserMessage(text);
  };
  recognition.onerror = (e) => {
    if (e.error !== "aborted") setStatus("Listening error", "error");
    isListening = false;
    listenBtn.textContent = "Push to talk";
  };
  recognition.onend = () => {
    isListening = false;
    listenBtn.textContent = "Push to talk";
  };
}

listenBtn.addEventListener("click", () => {
  if (!recognition) return;
  if (isListening) {
    recognition.stop();
    return;
  }
  isListening = true;
  listenBtn.textContent = "Listening… (click to stop)";
  setStatus("Listening…", "listening");
  recognition.start();
});

startBtn.addEventListener("click", startConversation);

sendBtn.addEventListener("click", () => {
  const text = transcriptInput.value.trim();
  if (text) sendUserMessage(text);
});

transcriptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const text = transcriptInput.value.trim();
    if (text) sendUserMessage(text);
  }
});

initSpeechRecognition();
