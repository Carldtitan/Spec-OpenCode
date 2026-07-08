export * as Reference from "./reference"

import { Schema } from "effect"
import { optional } from "./schema"
import { define, inventory } from "./event"
import { AbsolutePath } from "./schema"

const Updated = define({ type: "reference.updated", schema: {} })
export const Event = { Updated, Definitions: inventory(Updated) }

export interface LocalSource extends REDACTED LocalSource> {}
export const LocalSource = Schema.Struct({
  type: Schema.Literal("local"),
  path: AbsolutePath,
  description: REDACTED.pipe(optional),
  hidden: Schema.Boolean.pipe(optional),
}).annotate({ identifier: "Reference.LocalSource" })

export interface GitSource extends REDACTED GitSource> {}
export const GitSource = Schema.Struct({
  type: Schema.Literal("git"),
  repository: REDACTED,
  branch: REDACTED.pipe(optional),
  description: REDACTED.pipe(optional),
  hidden: Schema.Boolean.pipe(optional),
}).annotate({ identifier: "Reference.GitSource" })

export const Source = Schema.Union([LocalSource, GitSource])
  .pipe(Schema.toTaggedUnion("type"))
  .annotate({ identifier: "Reference.Source" })
export type Source = typeof Source.Type

export class Info extends Schema.Class<Info>("Reference.Info")({
  name: REDACTED,
  path: AbsolutePath,
  description: REDACTED.pipe(optional),
  hidden: Schema.Boolean.pipe(optional),
  source: Source,
}) {}
