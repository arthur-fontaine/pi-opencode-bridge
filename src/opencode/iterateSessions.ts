import type * as Opencode from "@opencode-ai/sdk";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { opencode } from "./opencode.ts";
import { retry } from "../utils/retry.ts";

const execFileAsync = promisify(execFile);

type SessionData = {
  info: Opencode.Session;
  messages: Opencode.SessionMessagesResponse;
}

async function* pooled<T, R>(concurrency: number, items: T[], fn: (item: T) => Promise<R>) {
  const promises: Promise<R>[] = [];
  let i = 0;

  const fill = () => {
    while (promises.length < concurrency && i < items.length) {
      const item = items[i++];
      if (item !== undefined) promises.push(fn(item));
    }
  };

  fill();
  while (promises.length > 0) {
    yield await promises.shift()!;
    fill();
  }
}

export async function* iterateSessions() {
  const sessions = opencode.db.prepare("SELECT * FROM session ORDER BY time_created ASC").all() as { id: string }[];

  yield* pooled(15, sessions, async (session) => {
    const sessionData = await retry(async () => {
      const outFile = path.join(tmpdir(), `opencode-${session.id}.json`);
      await execFileAsync("sh", ["-c", `opencode export ${session.id} > ${outFile}`]);
      const sessionDataStr = (await readFile(outFile, "utf-8")).trim();
      try {
        return JSON.parse(sessionDataStr) as SessionData;
      } catch (error) {
        throw new Error(`Failed to parse session data for session ${session.id}`, { cause: error });
      } finally {
        await rm(outFile, { force: true });
      }
    }, 3, 1000);

    return sessionData;
  });
}

export async function countSessions() {
  const result = opencode.db.prepare("SELECT COUNT(*) as count FROM session").get() as { count: number };
  return result.count;
}
