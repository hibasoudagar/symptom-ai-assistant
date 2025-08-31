const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");

sendBtn.addEventListener("click", sendMessage);
userInput.addEventListener("keypress", function (e) {
  if (e.key === "Enter") {
    sendMessage();
  }
});

async function sendMessage() {
  const message = userInput.value.trim();
  if (!message) return;

  // Show user message (right bubble)
  appendMessage(message, "user");

  // Clear input
  userInput.value = "";

  try {
    const response = await fetch("http://localhost:3000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });

    const data = await response.json();

    // Show bot reply (left bubble, with Markdown)
    appendMessage(data.reply, "bot");
  } catch (error) {
    appendMessage("⚠️ Error: Unable to connect to the chatbot server.", "bot");
  }
}

function appendMessage(text, sender) {
  const messageEl = document.createElement("div");
  messageEl.classList.add("message", sender);

  if (sender === "bot") {
    // Render Markdown in bot messages
    messageEl.innerHTML = marked.parse(text);
  } else {
    messageEl.textContent = text;
  }

  chatBox.appendChild(messageEl);
  chatBox.scrollTop = chatBox.scrollHeight; // Auto-scroll
}
// --- Hero typing animation ---
document.addEventListener("DOMContentLoaded", () => {
  const text = "Not feeling well? Describe your symptoms and get instant AI-powered insights.";
  const tagline = document.getElementById("hero-tagline");
  const startBtn = document.getElementById("startBtn");
  let i = 0;

  function typeEffect() {
    if (i < text.length) {
      tagline.textContent += text.charAt(i);
      i++;
      setTimeout(typeEffect, 50);
    } else {
      // Show Start Chat button below tagline
      startBtn.classList.remove("d-none");
      startBtn.classList.add("fade-in-up");
    }
  }
  typeEffect();
});
