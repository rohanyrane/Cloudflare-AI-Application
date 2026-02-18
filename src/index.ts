import { ChatRoom } from "./chat-room";
import { ChatWorkflow } from "./chat-workflow";

export { ChatRoom } from "./chat-room";
export { ChatWorkflow } from "./chat-workflow";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(data: unknown, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...headers },
  });
}

function corsPreflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") return corsPreflight();

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/api/chat" && request.method === "POST") {
        const body = (await request.json()) as { sessionId?: string; message?: string };
        const sessionId = body.sessionId ?? "default";
        const message = String(body.message ?? "").trim();
        if (!message) return jsonResponse({ error: "message is required" }, 400);

        const instance = await env.CHAT_WORKFLOW.create({
          params: { sessionId, message },
        });

        const deadline = Date.now() + 90_000;
        while (Date.now() < deadline) {
          const status = await instance.status();
          if (status.status === "complete" && status.output != null) {
            return jsonResponse({ response: (status.output as { response: string }).response });
          }
          if (status.status === "errored") {
            const err = status.error?.message ?? "Workflow failed";
            return jsonResponse({ error: err }, 500);
          }
          await new Promise((r) => setTimeout(r, 400));
        }
        return jsonResponse({ error: "Timeout waiting for response" }, 504);
      }

      if (path === "/api/history" && request.method === "GET") {
        const sessionId = url.searchParams.get("sessionId") ?? "default";
        const stub = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(sessionId));
        const history = await stub.getHistory();
        return jsonResponse({ messages: history });
      }

      if (path === "/api/clear" && request.method === "POST") {
        const body = (await request.json()) as { sessionId?: string };
        const sessionId = body?.sessionId ?? "default";
        const stub = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(sessionId));
        await stub.clear();
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: "Not found" }, 404);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Internal error";
      return jsonResponse({ error: message }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
