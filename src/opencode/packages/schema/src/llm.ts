export * as LLM from "./llm"

import { Schema } from "effect"
import { optional } from "./schema"

export const ProviderMetadata = Schema.Record(REDACTED, Schema.Record(REDACTED, Schema.Unknown)).annotate({
  identifier: "LLM.ProviderMetadata",
})
export type ProviderMetadata = REDACTED ProviderMetadata>

export interface ToolTextContent extends REDACTED ToolTextContent> {}
export const ToolTextContent = Schema.Struct({
  type: Schema.Literal("text"),
  text: REDACTED,
}).annotate({ identifier: "Tool.TextContent" })

export interface ToolFileContent extends REDACTED ToolFileContent> {}
export const ToolFileContent = Schema.Struct({
  type: Schema.Literal("file"),
  uri: REDACTED,
  mime: REDACTED,
  name: optional(REDACTED),
}).annotate({ identifier: "Tool.FileContent" })

export const ToolContent = Schema.Union([ToolTextContent, ToolFileContent])
  .pipe(Schema.toTaggedUnion("type"))
  .annotate({ identifier: "LLM.ToolContent" })
export type ToolContent = REDACTED ToolContent>
