import { styleText } from "node:util";
import * as Pi from "@mariozechner/pi-coding-agent";
import cliProgress from "cli-progress";
import { countSessions, iterateSessions } from "./opencode/iterateSessions.ts";
import type { OpencodeMessage } from "./opencode/types/OpencodeMessage.ts";
import { convertUserMessage } from "./bridge/convertUserMessage.ts";
import { convertAssistantMessage } from "./bridge/convertAssistantMessage.ts";
import { convertCompaction } from "./bridge/convertCompaction.ts";
import { parallel } from "./utils/parallel.ts";

const totalSessions = await countSessions();

const progressBar = new cliProgress.MultiBar({
  format: [
    styleText("cyan", "Progress"),
    "|{bar}|",
    styleText("yellow", "{percentage}%"),
    "||",
    styleText("green", "{value}/{total} Sessions"),
    "||",
    "{duration_formatted}",
    "||",
    "ETA:",
    styleText("red", "{eta_formatted}"),
    "||",
    "Current Session:",
    styleText("magenta", "{currentSession}"),
  ].join(" "),
}, cliProgress.Presets.shades_classic);

const bar = progressBar.create(totalSessions, 0, { currentSession: "N/A" });

const sessionMap = new Map<string, Pi.SessionManager>();

await parallel(iterateSessions(), 5, async (opencodeSession) => {
  const piSession = Pi.SessionManager.create(opencodeSession.info.directory);
  sessionMap.set(opencodeSession.info.id, piSession);

  const parentSession = opencodeSession.info.parentID ? sessionMap.get(opencodeSession.info.parentID) : undefined;

  const piSessionPath = piSession.newSession({
    id: opencodeSession.info.id,
    ...(parentSession?.getSessionFile() && { parentSession: parentSession.getSessionFile()! }),
  })
  if (!piSessionPath) {
    throw new Error(`Failed to create session for ${opencodeSession.info.id}`);
  }

  piSession.appendSessionInfo(opencodeSession.info.title);

  for (const message of opencodeSession.messages) {
    if (message.info.role === "user") {
      const userMessage = convertUserMessage(message as OpencodeMessage<"user">);
      piSession.appendMessage(userMessage);
    } else if (message.info.role === "assistant" && message.info.mode === "compaction") {
      const compaction = convertCompaction(message as OpencodeMessage<"assistant"> & {
        info: OpencodeMessage<"assistant">["info"] & { mode: "compaction" };
      });
      piSession.appendCompaction(...compaction);
    } else if (message.info.role === "assistant") {
      const assistantMessage = convertAssistantMessage(message as OpencodeMessage<"assistant">);
      piSession.appendMessage(assistantMessage);
    }
  }

  piSession.setSessionFile(piSessionPath);

  let log = `${opencodeSession.info.id} converted for Pi: `;
  let filePath = piSession.getSessionFile() ?? "";
  if (log.length + filePath.length > process.stdout.columns) {
    const availableSpace = process.stdout.columns - log.length - 1;
    filePath = filePath.length > availableSpace ? "..." + filePath.substring(filePath.length - availableSpace + 3)
      : filePath;
  }
  log += styleText("green", filePath) + "\n";

  progressBar.log(log);

  bar.increment(1, { currentSession: opencodeSession.info.id });
});

progressBar.stop();
process.exit(0);
