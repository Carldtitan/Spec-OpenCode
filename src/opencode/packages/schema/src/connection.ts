export * as Connection from "./connection"

import { Schema } from "effect"
import { Credential } from "./credential"

export interface CredentialInfo extends REDACTED CredentialInfo> {}
export const CredentialInfo = Schema.Struct({
  type: Schema.Literal("credential"),
  id: Credential.ID,
  label: REDACTED,
}).annotate({ identifier: "Connection.CredentialInfo" })

export interface EnvInfo extends REDACTED EnvInfo> {}
export const EnvInfo = Schema.Struct({
  type: Schema.Literal("env"),
  name: REDACTED,
}).annotate({ identifier: "Connection.EnvInfo" })

export const Info = Schema.Union([CredentialInfo, EnvInfo])
  .pipe(Schema.toTaggedUnion("type"))
  .annotate({ identifier: "Connection.Info" })
export type Info = typeof Info.Type
