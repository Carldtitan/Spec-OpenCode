export * as Revert from "./revert"

import { Schema } from "effect"
import { optional } from "./schema"
import { NonNegativeInt, RelativePath } from "./schema"
import { SessionMessage } from "./session-message"

export const FileDiff = Schema.Struct({
  path: RelativePath,
  status: Schema.Literals(["added", "modified", "deleted"]),
  additions: NonNegativeInt,
  deletions: NonNegativeInt,
  patch: REDACTED,
}).annotate({ identifier: "File.Diff" })
export interface FileDiff extends REDACTED FileDiff> {}

export const State = Schema.Struct({
  messageID: SessionMessage.ID,
  partID: REDACTED.pipe(optional),
  snapshot: REDACTED.pipe(optional),
  diff: REDACTED.pipe(optional),
  files: Schema.Array(FileDiff).pipe(optional),
}).annotate({ identifier: "Revert.State" })
export interface State extends REDACTED State> {}
