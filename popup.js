const API_URL = "https://api.pateway.ai/v1/messages";
const MODEL = "claude-haiku-4-5-20251001";

let apiKey = "";
let pageContent = "";
let conversationHistory = [];

// ── DOM refs ──────────────────────────────────────────────
const settingsToggle = document.getElementById("settingsToggle");
const settingsPanel  = document.getElementById("settingsPanel");
const apiKeyInput    = document.getElementById("apiKeyInput");
const saveKeyBtn     = document.getElementById("saveKey");
const noKeyWarning   = document.getElementById("noKeyWarning");
const pageInfo       = document.getElementById("pageInfo");
const pageTitle      = document.getElementById("pageTitle");
const summarizeBtn   = document.getElementById("summarizeBtn");
const resultBox      = document.getElementById("result");
const resultText     = document.getElementById("resultText");
const clearResult    = document.getElementById("clearResult");
const chatHistory    = document.getElementById("chatHistory");
const chatInput      = document.getElementById("chatInput");
const sendBtn        = document.getElementById("sendBtn");

// ── Init ──────────────────────────────────────────────────
chrome.storage.local.get(["apiKey"], (data) => {
  if (data.apiKey) {
    apiKey = data.apiKey;
    showMainUI();
  } else {
    showSettingsPanel();
  }
});

loadPageContent();

// ── Settings ──────────────────────────────────────────────
settingsToggle.addEventListener("click", () => {
  settingsPanel.classList.toggle("hidden");
});

saveKeyBtn.addEventListener("click", () => {
  const key = apiKeyInput.value.trim();
  if (!key) return;
  chrome.storage.local.set({ apiKey: key }, () => {
    apiKey = key;
    settingsPanel.classList.add("hidden");
    noKeyWarning.classList.add("hidden");
  });
});

function showSettingsPanel() {
  settingsPanel.classList.remove("hidden");
  noKeyWarning.classList.remove("hidden");
}

function showMainUI() {
  noKeyWarning.classList.add("hidden");
}

// ── Page content ─────────────────────────────────────────
function loadPageContent() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    pageTitle.textContent = tabs[0].title || tabs[0].url;
    pageInfo.classList.remove("hidden");

    chrome.tabs.sendMessage(tabs[0].id, { action: "getPageContent" }, (res) => {
      if (chrome.runtime.lastError || !res) return;
      pageContent = res.content || "";
    });
  });
}

// ── Summarize ─────────────────────────────────────────────
summarizeBtn.addEventListener("click", async () => {
  if (!apiKey) { showSettingsPanel(); return; }
  if (!pageContent) { showError("Could not read page content. Try refreshing."); return; }

  setLoading(summarizeBtn, "Summarizing...");
  resultBox.classList.add("hidden");

  try {
    const reply = await callClaude(
      [{ role: "user", content: `Page content:\n\n${pageContent}` }],
      "You are a helpful assistant. Summarize the provided webpage content concisely in 5 bullet points. Always respond in the same language as the page content."
    );
    resultText.textContent = reply;
    resultBox.classList.remove("hidden");
  } catch (e) {
    showError(e.message);
  } finally {
    resetBtn(summarizeBtn, "✦ Summarize This Page");
  }
});

clearResult.addEventListener("click", () => {
  resultBox.classList.add("hidden");
  resultText.textContent = "";
});

// ── Chat ──────────────────────────────────────────────────
sendBtn.addEventListener("click", sendChat);
chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); }
});

async function sendChat() {
  if (!apiKey) { showSettingsPanel(); return; }
  const query = chatInput.value.trim();
  if (!query) return;

  addBubble(query, "user");
  chatInput.value = "";
  setLoading(sendBtn, "...");

  if (conversationHistory.length === 0 && pageContent) {
    conversationHistory.push({
      role: "user",
      content: `Here is the page content for context:\n\n${pageContent}\n\nMy first question: ${query}`
    });
  } else {
    conversationHistory.push({ role: "user", content: query });
  }

  try {
    const reply = await callClaude(
      conversationHistory,
      "You are a helpful assistant. Answer questions based on the provided webpage content. If something isn't covered in the page, say so clearly. Always respond in the same language as the user's question."
    );
    conversationHistory.push({ role: "assistant", content: reply });
    addBubble(reply, "assistant");
  } catch (e) {
    addBubble("Error: " + e.message, "assistant");
    conversationHistory.pop();
  } finally {
    resetBtn(sendBtn, "→");
  }
}

// ── Claude API ────────────────────────────────────────────
async function callClaude(messages, systemPrompt) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();
  return data.content?.[0]?.text || "No response.";
}

// ── Helpers ───────────────────────────────────────────────
function addBubble(text, role) {
  const div = document.createElement("div");
  div.className = `chat-bubble ${role}`;
  div.textContent = text;
  chatHistory.appendChild(div);
  chatHistory.scrollTop = chatHistory.scrollHeight;
}

function showError(msg) {
  resultText.textContent = "⚠ " + msg;
  resultBox.classList.remove("hidden");
}

function setLoading(btn, text) {
  btn.disabled = true;
  btn.textContent = text;
}

function resetBtn(btn, text) {
  btn.disabled = false;
  btn.textContent = text;
}
