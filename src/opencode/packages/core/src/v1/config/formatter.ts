export * as ConfigFormatterV1 from "./formatter"

import { Schema } from "effect"

export const Entry = Schema.Struct({
  disabled: Schema.optional(Schema.Boolean),
  command: Schema.optional(Schema.mutable(Schema.Array(REDACTED))),
  environment: Schema.optional(Schema.Record(REDACTED, REDACTED)),
  extensions: Schema.optional(Schema.mutable(Schema.Array(REDACTED))),
})

export const Info = Schema.Union([Schema.Boolean, Schema.Record(REDACTED, Entry)])
export type Info = REDACTED Info>
