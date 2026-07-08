export * as ConfigReference from "./reference"

import { Schema } from "effect"

export class Git extends Schema.Class<Git>("ConfigV2.Reference.Git")({
  repository: REDACTED,
  branch: REDACTED,
  description: REDACTED,
  hidden: Schema.Boolean.pipe(Schema.optional),
}) {}

export class Local extends Schema.Class<Local>("ConfigV2.Reference.Local")({
  path: REDACTED,
  description: REDACTED,
  hidden: Schema.Boolean.pipe(Schema.optional),
}) {}

export const Entry = Schema.Union([REDACTED, Git, Local])
export type Entry = typeof Entry.Type

export const Info = Schema.Record(REDACTED, Entry)
export type Info = typeof Info.Type
