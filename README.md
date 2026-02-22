# Voice Scheduling Agent

A real-time voice assistant that schedules meetings through natural conversation. It asks for your name, preferred date and time, an optional meeting title, confirms the details, and creates the event in Google Calendar.

---

## Features

- **Conversational flow** — Collects name → date → time → optional title, then confirms and books.
- **Voice + text input** — Use your microphone (Web Speech API) or type messages.
- **LLM** — Anthropic Claude (claude-sonnet-4-20250514) for natural dialogue and structured booking extraction.
- **Calendar** — Google Calendar API; creates real events after user confirmation.
- **Demo mode** — Run without Google credentials; events are logged to the console instead.

---

## Deployed URL

> Open the URL, allow microphone access, click **Start conversation**, then say your name, preferred date, time, and optional meeting title.

*(Add your deployed URL here once hosted.)*

---

## How to Run Locally

### Prerequisites

- Node.js 18+
- An Anthropic API key — get one at [console.anthropic.com](https://console.anthropic.com)
- *(Optional)* Google Cloud project with Calendar API enabled for real event creation

---

### 1. Clone and install

```bash
git clone https://github.com/your-username/voice-scheduling-agent.git
cd voice-scheduling-agent/backend
npm install
```

---

### 2. Set up environment variables

Create a `.env` file inside the `backend/` folder:

```bash
# Mac / Linux
touch .env

# Or in VS Code terminal
code .env
```

Add the following:

```
ANTHROPIC_API_KEY=your-anthropic-api-key-here
CALENDAR_DEMO_MODE=true
PORT=3001
```

> Set `CALENDAR_DEMO_MODE=true` to test without Google Calendar. Events will be printed to the terminal instead of created in a real calendar.

---

### 3. Start the server

```bash
npm start
```

Or with auto-restart on file changes:

```bash
npm run dev
```

Server runs at **http://localhost:3001**

---

### 4. Use the assistant

1. Open **http://localhost:3001** in your browser.
2. Click **Start conversation** — the agent will greet you and ask for your name.
3. Use **Push to talk** to speak, or type in the text box and press **Send**.
4. Provide your name, date (e.g. "March 10th"), time (e.g. "3 PM"), and optionally a title.
5. When the agent reads back the details, confirm with "Yes" or "That's correct."
6. The agent will create the event and confirm in both the UI and by voice.

---

## Google Calendar Integration (Real Events)

### Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create or select a project → **APIs & Services** → **Enable APIs** → enable **Google Calendar API**
3. Go to **Credentials** → **Create credentials** → **OAuth 2.0 Client ID**
4. Application type: **Web application**
5. Under **Authorized redirect URIs** add: `http://localhost:3001/api/calendar/oauth-callback`
6. Download the JSON file and save it as `backend/credentials.json`
7. In your `.env`, set `CALENDAR_DEMO_MODE=false`
8. Open **http://localhost:3001/frontend/setup.html** and click the link to connect your Google account
9. After authorizing, the backend saves a `token.json` and the assistant can now create real events

### How it works

- The user visits `/frontend/setup.html` and completes the Google OAuth flow
- The backend stores a refresh token in `token.json` and reuses it for all subsequent requests
- When the user confirms a booking, the backend calls `calendar.events.insert` with the collected details
- Events are created in the calendar set by `GOOGLE_CALENDAR_ID` (defaults to `primary`)

---

## Project Structure

```
voice-scheduling-agent/
├── backend/
│   ├── lib/
│   │   ├── openai-agent.js     # Claude conversation + booking extraction
│   │   └── calendar.js         # Google Calendar OAuth + createEvent
│   ├── routes/
│   │   ├── conversation.js     # POST /api/conversation/turn
│   │   └── calendar.js         # Auth URL, OAuth callback, create endpoint
│   ├── server.js
│   ├── .env                    # Your local secrets (never commit this)
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── setup.html              # Google OAuth setup page
│   ├── app.js
│   └── styles.css
└── README.md
```

---

## Tech Stack

- **Backend** — Node.js, Express, Anthropic Claude API, Google APIs
- **Frontend** — Vanilla HTML/CSS/JS
- **Voice** — Web Speech API (built into Chrome/Edge, no third-party service required)