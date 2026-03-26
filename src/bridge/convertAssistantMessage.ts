import type { OpencodeMessage } from "../opencode/types/OpencodeMessage.ts";
import type * as Pi from "@mariozechner/pi-ai";

export const convertAssistantMessage = (message: OpencodeMessage<"assistant">): Pi.AssistantMessage => ({
  role: "assistant",
  content: message.parts
    .map(part => {
      if (part.type === "text") {
        return {
          type: "text",
          text: part.text,
          // textSignature: ??,
        } as const;
      }
      if (part.type === "step-start") {
        return;
      }
      if (part.type === "reasoning") {
        return {
          type: "thinking",
          thinking: part.text,
        } as const;
      }
      if (part.type === "tool") {
        return {
          type: "toolCall",
          id: part.callID,
          name: part.tool,
          arguments: part.state.input,
        } as const;
      }
      if (part.type === "step-finish") {
        return;
      }
      if (part.type === "patch") {
        return {
          type: "toolCall",
          id: part.id,
          name: "patch",
          arguments: {
            files: part.files,
          },
        } as const;
      }
      console.warn(`Unsupported assistant message part type: ${part.type}`, part);
      throw new Error(`Unsupported part type for assistant message: ${part.type}`);
    })
    .filter((part => part !== undefined)),
  timestamp: message.info.time.created,
  usage: {
    input: message.info.tokens.input,
    output: message.info.tokens.output,
    cacheRead: message.info.tokens.cache.read,
    cacheWrite: message.info.tokens.cache.write,
    totalTokens: (
      message.info.tokens.cache.read +
      message.info.tokens.cache.write +
      message.info.tokens.input +
      message.info.tokens.output +
      message.info.tokens.reasoning
    ),
    cost: {
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      total: message.info.cost,
    }
  },
  model: message.info.modelID,
  provider: message.info.providerID,
  api: "",
  stopReason: (() => {
    if (message.info.error !== undefined) return "error";
    if (message.info.finish === "step-finish") return "stop";
    if (message.info.finish === "tool-calls") return "toolUse";
    if (message.info.finish === "stop") return "stop";
    if (message.info.finish !== undefined) throw new Error(`Unknown finish reason: ${message.info.finish}`);
    return "stop";
  })(),
});
