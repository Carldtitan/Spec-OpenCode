import { Schema } from "effect"
import { optional } from "./schema"
import { statics } from "./schema"

export interface Source extends REDACTED Source> {}
export const Source = Schema.Struct({
  start: Schema.Finite,
  end: Schema.Finite,
  text: REDACTED,
}).annotate({ identifier: "Prompt.Source" })

export interface FileAttachment extends REDACTED FileAttachment> {}
export const FileAttachment = Schema.Struct({
  uri: REDACTED,
  mime: REDACTED,
  name: REDACTED.pipe(optional),
  description: REDACTED.pipe(optional),
  source: Source.pipe(optional),
})
  .annotate({ identifier: "Prompt.FileAttachment" })
  .pipe(
    statics((schema) => ({
      create: (input: FileAttachment) =>
        schema.make({
          uri: input.uri,
          mime: input.mime,
          name: input.name,
          description: input.description,
          source: input.source,
        }),
    })),
  )

export interface AgentAttachment extends REDACTED AgentAttachment> {}
export const AgentAttachment = Schema.Struct({
  name: REDACTED,
  source: Source.pipe(optional),
}).annotate({ identifier: "Prompt.AgentAttachment" })

export interface Prompt extends REDACTED Prompt> {}
export const Prompt = Schema.Struct({
  text: REDACTED,
  files: Schema.Array(FileAttachment).pipe(optional),
  agents: Schema.Array(AgentAttachment).pipe(optional),
})
  .annotate({ identifier: "Prompt" })
  .pipe(
    statics((schema) => ({
      equivalence: Schema.toEquivalence(schema),
      fromUserMessage: (input: Pick<Prompt, "text" | "files" | "agents">) =>
        schema.make({
          text: input.text,
          ...(input.files === undefined ? {} : { files: input.files }),
          ...(input.agents === undefined ? {} : { agents: input.agents }),
        }),
    })),
  )
