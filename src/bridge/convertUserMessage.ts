import type { OpencodeMessage } from "../opencode/types/OpencodeMessage.ts";
import type * as Pi from "@mariozechner/pi-ai";

export const convertUserMessage = (message: OpencodeMessage<"user">): Pi.UserMessage => ({
  role: "user",
  content: message.parts
    .map(part => {
      if (part.type === "text") {
        return {
          type: "text",
          text: part.text,
          // textSignature: ??,
        } as const;
      }

      if (part.type === "file" && part.mime.startsWith("image/")) {
        return {
          type: "image",
          mimeType: part.mime,
          data: part.url,
        } as const;
      }

      if (part.type === "file") {
        return {
          type: "text",
          text: part.url,
        } as const;
      }

      if (part.type === "compaction" && part.auto) {
        return; // Handled in assistant message
      }

      console.warn(`Unsupported user message part type: ${part.type}`, part);
      throw new Error(`Unsupported part type for user message: ${part.type}`);
    })
    .filter((part => part !== undefined)),
  timestamp: message.info.time.created,
})
