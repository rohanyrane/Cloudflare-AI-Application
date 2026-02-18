# cf_ai_chat

AI-powered chat application built on Cloudflare: **Workers AI** (Llama 3.3), **Workflows**, **Durable Objects**, and static **Pages**-style UI served from the same Worker.

## GitHub

Repository name must be prefixed with `cf_ai_` (e.g. `cf_ai_chat`). After cloning, add your remote:

```bash
git remote add origin https://github.com/YOUR_USERNAME/cf_ai_chat.git
```

## Components

| Requirement | Implementation |
|-------------|----------------|
| **LLM** | Llama 3.3 70B (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) via Workers AI |
| **Workflow / coordination** | Cloudflare Workflows: load history → call LLM → save to memory (with retries) |
| **User input (chat)** | Chat UI served from the Worker (static assets); user types in the browser |
| **Memory / state** | Durable Object (SQLite-backed) per session: conversation history stored and reused |

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Cloudflare account](https://dash.cloudflare.com/sign-up)
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/) (installed with the project)

## Setup

1. **Clone and install**

   ```bash
   git clone https://github.com/YOUR_USERNAME/cf_ai_chat.git
   cd cf_ai_chat
   npm install
   ```

2. **Log in to Cloudflare** (if not already)

   ```bash
   npx wrangler login
   ```

3. **Deploy**

   ```bash
   npx wrangler deploy
   ```

   After deploy, Wrangler prints the Worker URL (e.g. `https://cf_ai_chat.<subdomain>.workers.dev`). Open that URL in a browser to use the chat UI.

## Run locally

1. Start the Worker (serves both the chat UI and the API):

   ```bash
   npm run dev
   ```

2. Open **http://localhost:8787** in your browser. The same origin is used for the UI and `/api/*`, so no extra configuration is needed.

## API (for trying components)

- **POST /api/chat**  
  Body: `{ "sessionId": "optional-session-id", "message": "your message" }`  
  Returns: `{ "response": "…" }`  
  Uses the Workflow (load history from Durable Object → Workers AI → save back).

- **GET /api/history?sessionId=…**  
  Returns: `{ "messages": [ { "role", "content" }, … ] }`  
  Reads conversation state from the Durable Object.

- **POST /api/clear**  
  Body: `{ "sessionId": "optional-session-id" }`  
  Clears that session’s history in the Durable Object.

You can try these with `curl` or any HTTP client against your deployed Worker URL or `http://localhost:8787` when running locally.

## Project layout

- `src/index.ts` – Worker: routes, workflow trigger, Durable Object and Workflow exports
- `src/chat-room.ts` – Durable Object: SQLite table for messages, `getHistory` / `appendMessages` / `clear`
- `src/chat-workflow.ts` – Workflow: durable steps for load history → LLM → save
- `public/index.html` – Chat UI (static asset served by the Worker)
- `wrangler.toml` – Worker config: AI binding, Durable Object, Workflow, assets

## License

MIT
