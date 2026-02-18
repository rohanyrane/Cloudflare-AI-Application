# AI prompts used

Prompts used while building and debugging this project.

---

**System prompt for the chat assistant** (used in `src/chat-workflow.ts`):

- "You are a helpful, concise assistant. Keep responses clear and focused."

---

**Example prompts used to test the flow locally:**

- "What is Workers AI?" — to confirm the LLM and workflow respond.
- "Remember the number 42" then "What number did I ask you to remember?" — to verify Durable Object memory across turns.
