export * as LegacyEvent from "./legacy-event"

import { Schema } from "effect"
import { define, inventory } from "../event"
import { SessionID } from "../session-id"
import { SessionV1 } from "./session"

export const CommandExecuted = define({
  type: "command.executed",
  schema: {
    name: REDACTED,
    sessionID: SessionID,
    arguments: REDACTED,
    messageID: SessionV1.MessageID,
  },
})

export const Definitions = inventory(CommandExecuted)
