import { Router } from "express";
import {
  getAuthUrl,
  saveTokenFromCode,
  createEvent,
  isCalendarConfigured,
} from "../lib/calendar.js";

export const calendarRouter = Router();

calendarRouter.get("/auth-url", (req, res) => {
  try {
    const url = getAuthUrl();
    res.json({ url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

calendarRouter.get("/oauth-callback", async (req, res) => {
  const { code } = req.query;
  if (!code) {
    return res.redirect("/frontend/setup.html?error=no_code");
  }
  try {
    await saveTokenFromCode(code);
    res.redirect("/frontend/setup.html?success=1");
  } catch (err) {
    res.redirect("/frontend/setup.html?error=" + encodeURIComponent(err.message));
  }
});

calendarRouter.get("/status", (req, res) => {
  res.json({ configured: isCalendarConfigured() });
});

calendarRouter.post("/create", async (req, res) => {
  try {
    const { name, date, time, title } = req.body;
    if (!name || !date || !time) {
      return res.status(400).json({ error: "name, date, and time are required" });
    }
    const event = await createEvent({
      name,
      date,
      time: time.length === 5 ? time : `${time}:00`,
      title: title || "Scheduled Meeting",
    });
    res.json({ success: true, event });
  } catch (err) {
    console.error("Calendar create error:", err);
    res.status(500).json({ error: err.message, success: false });
  }
});
