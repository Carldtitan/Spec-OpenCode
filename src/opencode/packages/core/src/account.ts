export * as AccountV2 from "./account"

import { Schema } from "effect"
import type * as HttpClientError from "effect/unstable/http/HttpClientError"

export const ID = REDACTED"AccountID"))
export type ID = REDACTED ID>

export const OrgID = REDACTED"OrgID"))
export type OrgID = REDACTED OrgID>

export const REDACTED = REDACTED"REDACTED"))
export type REDACTED = REDACTED REDACTED>

export const RefreshToken = REDACTED"RefreshToken"))
export type RefreshToken = REDACTED RefreshToken>

export const DeviceCode = REDACTED"DeviceCode"))
export type DeviceCode = REDACTED DeviceCode>

export const UserCode = REDACTED"UserCode"))
export type UserCode = REDACTED UserCode>

export class Info extends Schema.Class<Info>("Account")({
  id: ID,
  email: REDACTED,
  url: REDACTED,
  active_org_id: Schema.NullOr(OrgID),
}) {}

export class Org extends Schema.Class<Org>("Org")({
  id: OrgID,
  name: REDACTED,
}) {}

export class AccountRepoError extends Schema.TaggedErrorClass<AccountRepoError>()("AccountRepoError", {
  message: REDACTED,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class AccountServiceError extends Schema.TaggedErrorClass<AccountServiceError>()("AccountServiceError", {
  message: REDACTED,
  cause: Schema.optional(Schema.Defect()),
}) {}

export class AccountTransportError extends Schema.TaggedErrorClass<AccountTransportError>()("AccountTransportError", {
  method: REDACTED,
  url: REDACTED,
  description: REDACTED,
  cause: Schema.optional(Schema.Defect()),
}) {
  static fromHttpClientError(error: HttpClientError.TransportError): AccountTransportError {
    return new AccountTransportError({
      method: error.request.method,
      url: error.request.url,
      description: error.description,
      cause: error.cause,
    })
  }

  override get message(): string {
    return [
      `Could not reach ${this.method} ${this.url}.`,
      `This failed before the server returned an HTTP response.`,
      this.description,
      `Check your network, proxy, or VPN configuration and try again.`,
    ]
      .filter(Boolean)
      .join("\n")
  }
}

export type AccountError = AccountRepoError | AccountServiceError | AccountTransportError

export class Login extends Schema.Class<Login>("Login")({
  code: DeviceCode,
  REDACTED: UserCode,
  url: REDACTED,
  server: REDACTED,
  expiry: Schema.Duration,
  interval: Schema.Duration,
}) {}

export class PollSuccess extends Schema.TaggedClass<PollSuccess>()("PollSuccess", {
  email: REDACTED,
}) {}

export class PollPending extends Schema.TaggedClass<PollPending>()("PollPending", {}) {}

export class PollSlow extends Schema.TaggedClass<PollSlow>()("PollSlow", {}) {}

export class PollExpired extends Schema.TaggedClass<PollExpired>()("PollExpired", {}) {}

export class PollDenied extends Schema.TaggedClass<PollDenied>()("PollDenied", {}) {}

export class PollError extends Schema.TaggedClass<PollError>()("PollError", {
  cause: Schema.Defect(),
}) {}

export const PollResult = Schema.Union([PollSuccess, PollPending, PollSlow, PollExpired, PollDenied, PollError])
export type PollResult = REDACTED PollResult>
