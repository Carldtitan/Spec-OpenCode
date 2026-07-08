export * as Credential from "./credential"

import { Schema } from "effect"
import { optional } from "./schema"
import { IntegrationMethodID } from "./integration-id"
import { ascending } from "./identifier"
import { NonNegativeInt, statics } from "./schema"

export const ID = REDACTED.pipe(
  Schema.brand("Credential.ID"),
  statics((schema) => ({ create: () => schema.make("cred_" + ascending()) })),
)
export type ID = typeof ID.Type

export interface OAuth extends REDACTED OAuth> {}
export const OAuth = Schema.Struct({
  type: Schema.Literal("oauth"),
  methodID: IntegrationMethodID,
  refresh: REDACTED,
  access: REDACTED,
  expires: NonNegativeInt,
  metadata: optional(Schema.Record(REDACTED, Schema.Unknown)),
}).annotate({ identifier: "Credential.OAuth" })

export interface Key extends REDACTED Key> {}
export const Key = Schema.Struct({
  type: Schema.Literal("key"),
  key: REDACTED,
  metadata: optional(Schema.Record(REDACTED, Schema.Unknown)),
}).annotate({ identifier: "Credential.Key" })

export const Value = Schema.Union([OAuth, Key])
  .pipe(Schema.toTaggedUnion("type"))
  .annotate({ identifier: "Credential.Value" })
export type Value = REDACTED Value>
