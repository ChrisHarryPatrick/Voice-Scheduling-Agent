import "dotenv/config";
console.log("Key loaded:", process.env.ANTHROPIC_API_KEY ? "YES" : "NO");


import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { conversationRouter } from "./routes/conversation.js";
import { calendarRouter } from "./routes/calendar.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

// Fail fast if OpenAI key is missing or still the placeholder
const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
if (!anthropicKey || anthropicKey.startsWith("sk-ant-your")) {
  console.error("Missing ANTHROPIC_API_KEY in .env. Get your key from https://console.anthropic.com");
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json());
app.use("/frontend", express.static(path.join(__dirname, "..", "frontend")));

app.use("/api/conversation", conversationRouter);
app.use("/api/calendar", calendarRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "voice-scheduling-agent" });
});

app.get("/", (req, res) => {
  res.redirect("/frontend/index.html");
});

app.listen(PORT, () => {
  console.log(`Voice Scheduling Agent backend running at http://localhost:${PORT}`);
});
