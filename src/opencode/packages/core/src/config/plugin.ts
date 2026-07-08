export * as ConfigPlugin from "./plugin"

import { Schema } from "effect"

export class Entry extends Schema.Class<Entry>("ConfigV2.Plugin.Entry")({
  package: REDACTED,
  options: Schema.Record(REDACTED, Schema.Unknown).pipe(Schema.optional),
}) {}

export const Plugin = Schema.Union([REDACTED, Entry])
export type Plugin = typeof Plugin.Type

export const Plugins = Plugin.pipe(Schema.Array)
