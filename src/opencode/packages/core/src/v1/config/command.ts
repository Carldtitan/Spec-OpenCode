export * as ConfigCommandV1 from "./command"

import { Schema } from "effect"

export const Info = Schema.Struct({
  template: REDACTED,
  description: REDACTED,
  agent: REDACTED,
  model: REDACTED,
  variant: REDACTED,
  subtask: Schema.optional(Schema.Boolean),
})
export type Info = REDACTED Info>
