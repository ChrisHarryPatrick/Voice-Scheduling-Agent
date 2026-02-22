import { google } from "googleapis";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_PATH = path.join(__dirname, "..", "token.json");
const CREDENTIALS_PATH = process.env.GOOGLE_CREDENTIALS_PATH || path.join(__dirname, "..", "credentials.json");

/** When true, no Google credentials needed; events are simulated. */
export function isDemoMode() {
  return process.env.CALENDAR_DEMO_MODE === "true" || process.env.CALENDAR_DEMO_MODE === "1";
}

/**
 * Load OAuth2 client. Requires credentials.json and (after first auth) token.json.
 */
function getAuthClient() {
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    throw new Error(
      "Google credentials not found. Download OAuth2 credentials from Google Cloud Console and save as credentials.json in the backend folder."
    );
  }
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, "utf8"));
  const { client_secret, client_id, redirect_uris } = credentials.installed || credentials.web;
  const oauth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris?.[0] || "http://localhost:3001/api/calendar/oauth-callback");

  if (fs.existsSync(TOKEN_PATH)) {
    oauth2Client.setCredentials(JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8")));
  }
  return oauth2Client;
}

/**
 * Get auth URL for OAuth flow (for first-time setup).
 */
export function getAuthUrl() {
  if (isDemoMode()) {
    throw new Error("Demo mode: no Google sign-in needed. Events are simulated.");
  }
  const oauth2Client = getAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/calendar.events"],
    prompt: "consent",
  });
}

/**
 * Save token after user completes OAuth (callback).
 */
export function saveTokenFromCode(code) {
  const oauth2Client = getAuthClient();
  return oauth2Client.getToken(code).then(({ tokens }) => {
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
    oauth2Client.setCredentials(tokens);
    return tokens;
  });
}

/**
 * Create a calendar event. booking: { name, date, time, title }.
 * Returns created event or throws.
 * In demo mode, returns a mock event without calling Google.
 */
export async function createEvent(booking) {
  const [year, month, day] = booking.date.split("-").map(Number);
  const [hour, minute] = (booking.time || "09:00").split(":").map(Number);
  const start = new Date(year, month - 1, day, hour, minute, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  if (isDemoMode()) {
    console.log("[Demo] Would create calendar event:", {
      title: booking.title || "Scheduled Meeting",
      name: booking.name,
      start: start.toISOString(),
      end: end.toISOString(),
    });
    return {
      id: "demo-" + Date.now(),
      summary: booking.title || "Scheduled Meeting",
      description: `Scheduled with ${booking.name} (demo – not in real calendar)`,
      start: { dateTime: start.toISOString(), timeZone },
      end: { dateTime: end.toISOString(), timeZone },
    };
  }

  const auth = getAuthClient();
  const calendar = google.calendar({ version: "v3", auth });
  const calendarId = process.env.GOOGLE_CALENDAR_ID || "primary";

  const event = {
    summary: booking.title || "Scheduled Meeting",
    description: `Scheduled with ${booking.name}`,
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
  };

  const res = await calendar.events.insert({
    calendarId,
    requestBody: event,
  });
  return res.data;
}

/**
 * Check if calendar is configured (demo mode, or credentials + token exist).
 */
export function isCalendarConfigured() {
  if (isDemoMode()) return true;
  if (!fs.existsSync(CREDENTIALS_PATH)) return false;
  return fs.existsSync(TOKEN_PATH);
}
