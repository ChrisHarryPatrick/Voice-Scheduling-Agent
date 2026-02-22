import { Router } from "express";
import { chat } from "../lib/openai-agent.js";

export const conversationRouter = Router();

conversationRouter.post("/turn", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array required" });
    }
    const { reply, booking } = await chat(messages);
    res.json({ reply, booking });
  } catch (err) {
    console.error("Conversation error:", err);
    const isQuotaError = err.status === 429 || err.code === "insufficient_quota";
    const userMessage = isQuotaError
      ? "The AI service is over its usage limit. Please add a payment method and credits at https://platform.openai.com/account/billing and try again."
      : "Sorry, I had a small hiccup. Can you say that again?";
    res.status(500).json({
      error: err.message || "Conversation failed",
      reply: userMessage,
    });
  }
});
