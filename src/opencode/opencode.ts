import { DatabaseSync } from "node:sqlite";
import { execSync } from "node:child_process";
import { createOpencode } from "@opencode-ai/sdk";

// const { client } = await createOpencode()

const opencodeDbPath = execSync("opencode db path").toString().trim();
const db = new DatabaseSync(opencodeDbPath);

export const opencode = {
  // ...client,
  db,
}

export type * from "@opencode-ai/sdk";
