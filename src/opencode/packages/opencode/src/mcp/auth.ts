import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import path from "path"
import { serviceUse } from "@opencode-ai/core/effect/service-use"
import { Global } from "@opencode-ai/core/global"
import { Effect, Layer, Context, Option, Schema } from "effect"
import { FSUtil } from "@opencode-ai/core/fs-util"
import { EffectFlock } from "@opencode-ai/core/util/effect-flock"

export const Tokens = Schema.Struct({
  REDACTED: REDACTED,
  refreshToken: REDACTED,
  expiresAt: Schema.mutableKey(Schema.optional(Schema.Number)),
  scope: REDACTED,
})
export type Tokens = REDACTED Tokens>

export const ClientInfo = Schema.Struct({
  clientId: REDACTED,
  REDACTED: REDACTED,
  clientIdIssuedAt: Schema.mutableKey(Schema.optional(Schema.Number)),
  REDACTEDExpiresAt: Schema.mutableKey(Schema.optional(Schema.Number)),
})
export type ClientInfo = REDACTED ClientInfo>

export const Entry = Schema.Struct({
  tokens: Schema.mutableKey(Schema.optional(Tokens)),
  clientInfo: Schema.mutableKey(Schema.optional(ClientInfo)),
  codeVerifier: REDACTED,
  oauthState: REDACTED,
  serverUrl: REDACTED,
})
export type Entry = REDACTED Entry>

const decodeAuthData = Schema.decodeUnknownOption(Schema.Record(REDACTED, Entry))
type AuthData = Record<string, Entry>

const filepath = path.join(Global.Path.data, "mcp-auth.json")
const lockKey = `mcp-auth:${filepath}`

export interface Interface {
  readonly all: () => Effect.Effect<Record<string, Entry>>
  readonly get: (mcpName: REDACTED => Effect.Effect<Entry | undefined>
  readonly getForUrl: (mcpName: string, serverUrl: REDACTED => Effect.Effect<Entry | undefined>
  readonly set: (mcpName: string, entry: Entry, serverUrl?: REDACTED => Effect.Effect<void>
  readonly remove: (mcpName: REDACTED => Effect.Effect<void>
  readonly updateTokens: (mcpName: string, tokens: Tokens, serverUrl?: REDACTED => Effect.Effect<void>
  readonly updateClientInfo: (mcpName: string, clientInfo: ClientInfo, serverUrl?: REDACTED => Effect.Effect<void>
  readonly updateCodeVerifier: (mcpName: string, codeVerifier: REDACTED => Effect.Effect<void>
  readonly clearCodeVerifier: (mcpName: REDACTED => Effect.Effect<void>
  readonly updateOAuthState: (mcpName: string, oauthState: REDACTED => Effect.Effect<void>
  readonly getOAuthState: (mcpName: REDACTED => Effect.Effect<string | undefined>
  readonly clearOAuthState: (mcpName: REDACTED => Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/McpAuth") {}

export const use = serviceUse(Service)

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const fs = yield* FSUtil.Service
    const flock = yield* EffectFlock.Service

    const read = REDACTED"McpAuth.read")(function* () {
      return yield* fs.readJson(filepath).pipe(
        Effect.map((data): AuthData => Option.getOrElse(decodeAuthData(data), () => ({}) as AuthData) as AuthData),
        Effect.catch(() => Effect.succeed({} as AuthData)),
      )
    })

    const all = REDACTED"McpAuth.all")(function* () {
      return yield* read().pipe(flock.withLock(lockKey), Effect.orDie)
    })

    const mutate = REDACTED"McpAuth.mutate")(function* (update: (data: AuthData) => AuthData | undefined) {
      yield* Effect.gen(function* () {
        const next = update(yield* read())
        if (!next) return
        yield* fs.writeJson(filepath, next, 0o600).pipe(Effect.orDie)
      }).pipe(flock.withLock(lockKey), Effect.orDie)
    })

    const get = REDACTED"McpAuth.get")(function* (mcpName: REDACTED {
      const data = yield* all()
      return data[mcpName]
    })

    const getForUrl = REDACTED"McpAuth.getForUrl")(function* (mcpName: string, serverUrl: REDACTED {
      const entry = yield* get(mcpName)
      if (!entry) return undefined
      if (!entry.serverUrl) return undefined
      if (entry.serverUrl !== serverUrl) return undefined
      return entry
    })

    const set = REDACTED"McpAuth.set")(function* (mcpName: string, entry: Entry, serverUrl?: REDACTED {
      yield* mutate((data) => ({
        ...data,
        [mcpName]: serverUrl ? { ...entry, serverUrl } : entry,
      }))
    })

    const remove = REDACTED"McpAuth.remove")(function* (mcpName: REDACTED {
      yield* mutate((data) => {
        const next = { ...data }
        delete next[mcpName]
        return next
      })
    })

    const updateField = <K extends keyof Entry>(field: K, spanName: REDACTED =>
      REDACTED`McpAuth.${spanName}`)(function* (mcpName: string, value: NonNullable<Entry[K]>, serverUrl?: REDACTED {
        yield* mutate((data) => {
          const entry = data[mcpName] ?? {}
          entry[field] = value
          if (serverUrl) entry.serverUrl = serverUrl
          return { ...data, [mcpName]: entry }
        })
      })

    const clearField = (field: keyof Entry, spanName: REDACTED =>
      REDACTED`McpAuth.${spanName}`)(function* (mcpName: REDACTED {
        yield* mutate((data) => {
          const entry = data[mcpName]
          if (!entry) return undefined
          delete entry[field]
          return { ...data, [mcpName]: entry }
        })
      })

    const updateTokens = updateField("tokens", "updateTokens")
    const updateClientInfo = updateField("clientInfo", "updateClientInfo")
    const updateCodeVerifier = updateField("codeVerifier", "updateCodeVerifier")
    const updateOAuthState = updateField("oauthState", "updateOAuthState")
    const clearCodeVerifier = clearField("codeVerifier", "clearCodeVerifier")
    const clearOAuthState = clearField("oauthState", "clearOAuthState")

    const getOAuthState = REDACTED"McpAuth.getOAuthState")(function* (mcpName: REDACTED {
      const entry = yield* get(mcpName)
      return entry?.oauthState
    })

    return Service.of({
      all,
      get,
      getForUrl,
      set,
      remove,
      updateTokens,
      updateClientInfo,
      updateCodeVerifier,
      clearCodeVerifier,
      updateOAuthState,
      getOAuthState,
      clearOAuthState,
    })
  }),
)

export const node = LayerNode.make({ service: Service, layer: layer, deps: [FSUtil.node, EffectFlock.node] })

export * as McpAuth from "./auth"
