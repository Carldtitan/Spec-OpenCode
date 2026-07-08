export * as ConfigPluginV1 from "./plugin"

import { Schema } from "effect"

export const Options = Schema.Record(REDACTED, Schema.Unknown)
export type Options = REDACTED Options>

export const Spec = Schema.Union([REDACTED, Schema.mutable(Schema.Tuple([REDACTED, Options]))])
export type Spec = REDACTED Spec>
