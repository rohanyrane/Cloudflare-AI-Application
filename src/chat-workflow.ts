import { WorkflowEntrypoint, WorkflowStep } from "cloudflare:workers";
import type { WorkflowEvent } from "cloudflare:workers";
import type { ChatMessage, ChatRoom } from "./chat-room";

const LLAMA_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const SYSTEM_PROMPT = "You are a helpful, concise assistant. Keep responses clear and focused.";

export type ChatWorkflowPayload = {
  sessionId: string;
  message: string;
};

interface WorkflowEnv {
  AI: Ai;
  CHAT_ROOM: DurableObjectNamespace<ChatRoom>;
}

export class ChatWorkflow extends WorkflowEntrypoint<WorkflowEnv, ChatWorkflowPayload> {
  async run(event: WorkflowEvent<ChatWorkflowPayload>, step: WorkflowStep): Promise<{ response: string }> {
    const env = (this as unknown as { env: WorkflowEnv }).env;
    const { sessionId, message } = event.payload;

    const history = await step.do("load history", async () => {
      const stub = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(sessionId));
      return (await stub.getHistory()) as ChatMessage[];
    });

    const response = await step.do(
      "call LLM",
      { retries: { limit: 2, delay: "2 seconds", backoff: "exponential" } },
      async () => {
        const messages: { role: string; content: string }[] = [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: message },
        ];
        const result = (await env.AI.run(LLAMA_MODEL, {
          messages,
          max_tokens: 512,
        })) as { response: string };
        return result.response;
      }
    );

    await step.do("save to memory", async () => {
      const stub = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(sessionId));
      await stub.appendMessages(message, response);
    });

    return { response };
  }
}
