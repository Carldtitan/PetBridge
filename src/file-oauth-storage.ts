import { dirname, join } from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { OAuthStorage } from "@mastra/mcp";

export class FileOAuthStorage implements OAuthStorage {
  private data: Record<string, string> = {};

  constructor(private readonly path = join(process.cwd(), ".arcade-oauth.json")) {
    if (existsSync(path)) {
      try {
        this.data = JSON.parse(readFileSync(path, "utf8"));
      } catch {
        this.data = {};
      }
    }
  }

  private flush() {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(this.data, null, 2), { mode: 0o600 });
  }

  get(key: string) { return this.data[key]; }
  set(key: string, value: string) { this.data[key] = value; this.flush(); }
  delete(key: string) { delete this.data[key]; this.flush(); }
}
