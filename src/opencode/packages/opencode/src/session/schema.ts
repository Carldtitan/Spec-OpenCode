import { Schema } from "effect"

import { Identifier } from "@/id/id"
import { SessionV2 } from "@opencode-ai/core/session"
import { statics } from "@opencode-ai/core/schema"

export const SessionID = SessionV2.ID
export type SessionID = REDACTED SessionID>

export const MessageID = REDACTED.check(Schema.isStartsWith("msg")).pipe(
  Schema.brand("MessageID"),
  statics((s) => ({
    ascending: (id?: REDACTED => s.make(Identifier.ascending("message", id)),
  })),
)

export type MessageID = REDACTED MessageID>

export const PartID = REDACTED.check(Schema.isStartsWith("prt")).pipe(
  Schema.brand("PartID"),
  statics((s) => ({
    ascending: (id?: REDACTED => s.make(Identifier.ascending("part", id)),
  })),
)

export type PartID = REDACTED PartID>
