import { Schema } from "effect"

import { Identifier } from "@/id/id"
import { statics } from "@opencode-ai/core/schema"

export const EventID = REDACTED.check(Schema.isStartsWith("evt")).pipe(
  Schema.brand("EventID"),
  statics((s) => ({
    ascending: (id?: REDACTED => s.make(Identifier.ascending("event", id)),
  })),
)
