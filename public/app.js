const messagesList = document.getElementById("messagesList");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

const AGENT_NAMES = {
  supervisor: "Supervisor Agent",
  flight_agent: "Flight Agent",
  hotel_agent: "Hotel Agent",
};

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function appendUserMessage(text) {
  const row = document.createElement("div");
  row.className = "wa-msg-row outgoing";
  row.innerHTML = `
    <div class="wa-bubble outgoing-bubble">
      <div class="wa-answer-text">${escapeHtml(text)}</div>
      <div class="wa-bubble-meta">
        <span>${nowTimeLabel()}</span>
        <span class="wa-ticks">✓✓</span>
      </div>
    </div>
  `;
  messagesList.appendChild(row);
  row.scrollIntoView({ behavior: "smooth", block: "end" });
}

function createAssistantMessage() {
  const row = document.createElement("div");
  row.className = "wa-msg-row incoming";
  row.innerHTML = `
    <div class="wa-avatar-sm" aria-hidden="true">TA</div>
    <div class="wa-bubble incoming-bubble">
      <div class="wa-sender-label">Travel Assistant</div>
      <div class="wa-answer-text">Thinking...</div>
      <div class="wa-trace-strip"></div>
      <div class="wa-email-drawer hidden">
        <form class="wa-email-form">
          <input type="email" required placeholder="Send answer to email..." />
          <button type="submit" class="wa-chip primary">Send</button>
        </form>
        <div class="wa-email-status"></div>
      </div>
      <div class="wa-bubble-meta">
        <span>${nowTimeLabel()}</span>
      </div>
    </div>
  `;
  messagesList.appendChild(row);
  row.scrollIntoView({ behavior: "smooth", block: "end" });

  return {
    answerEl: row.querySelector(".wa-answer-text"),
    traceEl: row.querySelector(".wa-trace-strip"),
    emailDrawer: row.querySelector(".wa-email-drawer"),
    emailForm: row.querySelector(".wa-email-form"),
    emailStatus: row.querySelector(".wa-email-status"),
  };
}

async function askQuestion(promptText) {
  appendUserMessage(promptText);
  const assistantUi = createAssistantMessage();
  sendBtn.disabled = true;

  let finalAnswer = "";

  try {
    const response = await fetch("/api/plan/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: promptText }),
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop();

      for (const block of parts) {
        const lines = block.split("\n");
        let eventType = "message";
        let dataStr = "";

        for (const line of lines) {
          if (line.startsWith("event: ")) eventType = line.slice(7).trim();
          if (line.startsWith("data: ")) dataStr = line.slice(6).trim();
        }

        if (!dataStr) continue;
        const payload = JSON.parse(dataStr);

        if (eventType === "trace") {
          const label = AGENT_NAMES[payload.agentId] || payload.agentId;
          const pill = document.createElement("span");
          pill.className = "wa-trace-pill";
          pill.textContent = `${label}: ${payload.status}`;
          assistantUi.traceEl.appendChild(pill);
        } else if (eventType === "final") {
          finalAnswer = payload.plan;
          assistantUi.answerEl.textContent = payload.plan;
          assistantUi.emailDrawer.classList.remove("hidden");
        } else if (eventType === "error") {
          assistantUi.answerEl.textContent = `Error: ${payload.message}`;
        }
      }
    }

    assistantUi.emailForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = assistantUi.emailForm.querySelector("input[type='email']");
      const btn = assistantUi.emailForm.querySelector("button[type='submit']");
      const email = input.value.trim();
      if (!email || !finalAnswer) return;

      btn.disabled = true;
      btn.textContent = "Sending...";
      assistantUi.emailStatus.textContent = "";

      try {
        const res = await fetch("/api/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, plan: finalAnswer }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to send email");

        assistantUi.emailStatus.innerHTML = data.previewUrl
          ? `Sent! <a href="${data.previewUrl}" target="_blank">Preview Email</a>`
          : `Sent to ${escapeHtml(email)}.`;
      } catch (err) {
        assistantUi.emailStatus.textContent = `Failed: ${err.message}`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Send";
      }
    });
  } catch (err) {
    assistantUi.answerEl.textContent = `Error: ${err.message}`;
  } finally {
    sendBtn.disabled = false;
  }
}

document.querySelectorAll("[data-prompt]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.getAttribute("data-prompt");
    if (q) askQuestion(q);
  });
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  chatInput.value = "";
  askQuestion(msg);
});
