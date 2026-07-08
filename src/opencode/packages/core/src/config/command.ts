export * as ConfigCommand from "./command"

import { Schema } from "effect"

export class Info extends Schema.Class<Info>("ConfigV2.Command")({
  template: REDACTED,
  description: REDACTED,
  agent: REDACTED,
  model: REDACTED,
  variant: REDACTED,
  subtask: Schema.Boolean.pipe(Schema.optional),
}) {}
