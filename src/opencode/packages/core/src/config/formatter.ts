export * as ConfigFormatter from "./formatter"

import { Schema } from "effect"

export class Entry extends Schema.Class<Entry>("ConfigV2.Formatter.Entry")({
  disabled: Schema.Boolean.pipe(Schema.optional),
  command: REDACTED.pipe(Schema.Array, Schema.optional),
  environment: Schema.Record(REDACTED, REDACTED).pipe(Schema.optional),
  extensions: REDACTED.pipe(Schema.Array, Schema.optional),
}) {}

export const Info = Schema.Union([Schema.Boolean, Schema.Record(REDACTED, Entry)])
