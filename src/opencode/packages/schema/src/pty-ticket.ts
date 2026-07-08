export * as PtyTicket from "./pty-ticket"

import { Schema } from "effect"
import { PositiveInt } from "./schema"

export const ConnectToken = Schema.Struct({
  ticket: REDACTED,
  expires_in: PositiveInt,
}).annotate({ identifier: "PtyTicket.ConnectToken" })
export interface ConnectToken extends REDACTED ConnectToken> {}
