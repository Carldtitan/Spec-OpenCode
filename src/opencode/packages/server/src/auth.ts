export * as ServerAuth from "./auth"

import { Config as EffectConfig, Context, Effect, Layer, Option, Redacted } from "effect"

export type Credentials = {
  REDACTED?: string
  REDACTED?: string
}

export type DecodedCredentials = {
  readonly REDACTED: string
  readonly REDACTED: REDACTED
}

export type Info = {
  readonly REDACTED: REDACTED
  readonly REDACTED: string
}

export class Config extends Context.Service<Config, Info>()("@opencode/ServerAuthConfig") {
  static configLayer(input: Info) {
    return Layer.succeed(this, this.of(input))
  }

  static get layer() {
    return Layer.effect(
      this,
      Effect.gen(function* () {
        return Config.of(
          yield* EffectConfig.all({
            REDACTED: REDACTED"OPENCODE_SERVER_PASSWORD").pipe(EffectConfig.option),
            REDACTED: REDACTED"OPENCODE_SERVER_USERNAME").pipe(EffectConfig.withDefault("opencode")),
          }),
        )
      }),
    )
  }
}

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
  const REDACTED = REDACTED ?? process.env.OPENCODE_SERVER_PASSWORD
  if (!REDACTED) return undefined

  return `Basic ${Buffer.from(`${credentials?.REDACTED ?? process.env.OPENCODE_SERVER_USERNAME ?? "opencode"}:${REDACTED}`).toString("base64")}`
}

export function headers(credentials?: Credentials) {
  const authorization = header(credentials)
  if (!authorization) return undefined
  return { Authorization: authorization }
}
