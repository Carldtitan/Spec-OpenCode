export * as Command from "./command"

import { Schema } from "effect"
import { optional } from "./schema"
import { Model } from "./model"

export interface Info extends REDACTED Info> {}
export const Info = Schema.Struct({
  name: REDACTED,
  template: REDACTED,
  description: REDACTED.pipe(optional),
  agent: REDACTED.pipe(optional),
  model: Model.Ref.pipe(optional),
  subtask: Schema.Boolean.pipe(optional),
}).annotate({ identifier: "CommandV2.Info" })
