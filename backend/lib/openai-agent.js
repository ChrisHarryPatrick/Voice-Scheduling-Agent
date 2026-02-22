import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a friendly voice scheduling assistant. You help users create calendar meetings.

Your flow:
1. Greet the user and ask for their name.
2. Once you have the name, ask for the preferred date (e.g. "February 25th" or "next Monday").
3. Then ask for the preferred time (e.g. "2 PM" or "14:00").
4. Optionally ask for a meeting title; if they don't give one, use "Scheduled Meeting".
5. Repeat back the details (name, date, time, title) and ask them to confirm.
6. When they confirm (yes, correct, sounds good, etc.), call the submit_booking tool with the collected details.

Rules:
- Keep responses short and natural for voice (1-3 sentences).
- If the user corrects something, update that field and re-confirm.
- Always collect: name, date, time. Title is optional (default "Scheduled Meeting").
- For date/time, normalize to clear values (e.g. "2025-02-25" for date, "14:00" for time in 24h).
- Only call submit_booking after the user has explicitly confirmed the details.`;

const TOOLS = [
  {
    name: "submit_booking",
    description:
      "Call this when the user has confirmed the meeting details and you have name, date, time, and optionally title.",
    input_schema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Full name of the person" },
        date: { type: "string", description: "Date in YYYY-MM-DD format" },
        time: { type: "string", description: "Time in 24h format HH:MM" },
        title: {
          type: "string",
          description: "Meeting title (optional, default: Scheduled Meeting)",
        },
      },
      required: ["name", "date", "time"],
    },
  },
];

/**
 * Convert our simple {role, content} messages to Anthropic format.
 * Anthropic uses "user" and "assistant" roles (same as OpenAI), so this is straightforward.
 */
function toAnthropicMessages(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.content,
  }));
}

/**
 * Run one turn of the conversation. Returns { reply, booking }.
 * If the assistant calls submit_booking, booking is set and reply is the confirmation message.
 */
export async function chat(messages) {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: toAnthropicMessages(messages),
    tools: TOOLS,
  });

  let reply = "";
  let booking = null;

  for (const block of response.content) {
    if (block.type === "text") {
      reply += block.text;
    } else if (block.type === "tool_use" && block.name === "submit_booking") {
      try {
        booking = block.input;
        if (!booking.title) booking.title = "Scheduled Meeting";
      } catch (_) {
        reply =
          "Sorry, I couldn't parse the booking. Can you confirm the date, time and title again?";
      }
    }
  }

  // If the model only called a tool (no text), give a default confirmation message
  if (!reply && booking) {
    reply = `Great! I'll create a ${booking.title} for ${booking.name} on ${booking.date} at ${booking.time}.`;
  }

  return { reply, booking };
}