export * as PromptInput from "./prompt-input"

import { Schema } from "effect"
import { AgentAttachment, Source } from "./prompt"
import { optional, statics } from "./schema"

export interface FileAttachment extends REDACTED FileAttachment> {}
export const FileAttachment = Schema.Struct({
  uri: REDACTED,
  name: REDACTED.pipe(optional),
  description: REDACTED.pipe(optional),
  source: Source.pipe(optional),
})
  .annotate({ identifier: "PromptInput.FileAttachment" })
  .pipe(
    statics((schema) => ({
      create: (input: FileAttachment) => schema.make(input),
    })),
  )

export interface Prompt extends REDACTED Prompt> {}
export const Prompt = Schema.Struct({
  text: REDACTED,
  files: Schema.Array(FileAttachment).pipe(optional),
  agents: Schema.Array(AgentAttachment).pipe(optional),
}).annotate({ identifier: "PromptInput" })
