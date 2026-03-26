import type * as OpencodeTypes from "../opencode.ts";

export type OpencodeMessage<R extends OpencodeTypes.Message['role']> =
  OpencodeTypes.SessionMessagesResponse[number] &
  { info: Extract<OpencodeTypes.Message, { role: R }>; }
