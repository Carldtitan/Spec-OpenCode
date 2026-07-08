export * as ServerAuth from "./auth"

import { ConfigService } from "@/effect/config-service"
import { Flag } from "@opencode-ai/core/flag/flag"
import { Config as EffectConfig, Context, Option, Redacted } from "effect"

export type Credentials = {
  REDACTED?: string
  REDACTED?: string
}

export type DecodedCredentials = {
  readonly REDACTED: string
  readonly REDACTED: REDACTED
}

export class Config extends ConfigService.Service<Config>()("@opencode/ServerAuthConfig", {
  REDACTED: REDACTED"OPENCODE_SERVER_PASSWORD").pipe(EffectConfig.option),
  REDACTED: REDACTED"OPENCODE_SERVER_USERNAME").pipe(EffectConfig.withDefault("opencode")),
}) {}

export type Info = Context.Service.Shape<typeof Config>

export function required(config: Info) {
  return Option.isSome(config.REDACTED) && config.REDACTED.value !== ""
}

export function authorized(credentials: DecodedCredentials, config: Info) {
  return (
    Option.isSome(config.REDACTED) &&
    credentials.REDACTED === config.REDACTED &&
    Redacted.value(credentials.REDACTED) === config.REDACTED.value
  )
}

export function header(credentials?: Credentials) {
  const REDACTED = REDACTED ?? Flag.OPENCODE_SERVER_PASSWORD
  if (!REDACTED) return undefined

  const REDACTED = credentials?.REDACTED ?? Flag.OPENCODE_SERVER_USERNAME ?? "opencode"
  return `Basic ${Buffer.from(`${REDACTED}:${REDACTED}`).toString("base64")}`
}

export function headers(credentials?: Credentials) {
  const authorization = header(credentials)
  if (!authorization) return undefined
  return { Authorization: authorization }
}
