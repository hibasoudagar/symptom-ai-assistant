import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// Chat endpoint
app.post("/chat", async (req, res) => {
  const userMessage = req.body.message;
  if (!userMessage) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3.2", // or "llama3.2:3b"
        prompt: `The user says: "${userMessage}". 
        Reply in structured Markdown with **bold**, *italics*, bullet points, and clear formatting.
        Always include a disclaimer: "⚠️ This is not medical advice. Please consult a doctor."`
      }),
    });

    let fullReply = "";

    // ✅ Use async iterator instead of getReader()
    for await (const chunk of response.body) {
      const lines = chunk.toString("utf8").trim().split("\n");
      for (let line of lines) {
        if (!line.trim()) continue;
        try {
          const json = JSON.parse(line);
          if (json.response) {
            fullReply += json.response;
          }
        } catch (err) {
          console.error("Chunk parse error:", err);
        }
      }
    }

    res.json({ reply: fullReply.trim() });
  } catch (error) {
    console.error("Error talking to Ollama:", error);
    res.status(500).json({ error: "Failed to get AI response" });
  }
});

app.listen(PORT, () => {
  console.log(`🤖 Symptom Chatbot running at http://localhost:${PORT}`);
});
