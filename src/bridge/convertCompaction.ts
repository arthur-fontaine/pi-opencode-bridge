import type { SessionManager } from "@mariozechner/pi-coding-agent";
import type { OpencodeMessage } from "../opencode/types/OpencodeMessage.ts";

export const convertCompaction = (message: OpencodeMessage<"assistant"> & {
  info: OpencodeMessage<"assistant">["info"] & { mode: "compaction" };
}): Parameters<SessionManager['appendCompaction']> => ([
  message.parts.filter(part => part.type === "text").map(part => part.text).join("\n"),
  "", // firstKeptEntryId
  0, // tokensBefore
  undefined, // details
  undefined, // fromHook
]);
