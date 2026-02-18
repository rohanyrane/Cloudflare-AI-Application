import { DurableObject } from "cloudflare:workers";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface Env {
  CHAT_ROOM: DurableObjectNamespace;
}

export class ChatRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER DEFAULT (unixepoch())
      );
    `);
  }

  async getHistory(): Promise<ChatMessage[]> {
    const cursor = this.ctx.storage.sql.exec(
      "SELECT role, content FROM messages ORDER BY id ASC"
    );
    const rows = cursor.toArray() as { role: string; content: string }[];
    return rows.map((r) => ({
      role: r.role as "user" | "assistant" | "system",
      content: r.content,
    }));
  }

  async appendMessages(userContent: string, assistantContent: string): Promise<void> {
    this.ctx.storage.sql.exec("INSERT INTO messages (role, content) VALUES (?, ?)", "user", userContent);
    this.ctx.storage.sql.exec("INSERT INTO messages (role, content) VALUES (?, ?)", "assistant", assistantContent);
  }

  async clear(): Promise<void> {
    this.ctx.storage.sql.exec("DELETE FROM messages");
  }
}
