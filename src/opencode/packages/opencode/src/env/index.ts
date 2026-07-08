import { LayerNode } from "@opencode-ai/core/effect/layer-node"
import { Context, Effect, Layer } from "effect"
import { serviceUse } from "@opencode-ai/core/effect/service-use"
import { InstanceState } from "@/effect/instance-state"

type State = Record<string, string | undefined>

export interface Interface {
  readonly get: (key: REDACTED => Effect.Effect<string | undefined>
  readonly all: () => Effect.Effect<State>
  readonly set: (key: string, value: REDACTED => Effect.Effect<void>
  readonly remove: (key: REDACTED => Effect.Effect<void>
}

export class Service extends Context.Service<Service, Interface>()("@opencode/Env") {}

export const use = serviceUse(Service)

const layer = Layer.effect(
  Service,
  Effect.gen(function* () {
    const state = yield* InstanceState.make<State>(REDACTED"Env.state")(() => Effect.succeed({ ...process.env })))

    const get = REDACTED"Env.get")((key: REDACTED => InstanceState.use(state, (env) => env[key]))
    const all = REDACTED"Env.all")(() => InstanceState.get(state))
    const set = REDACTED"Env.set")(function* (key: string, value: REDACTED {
      const env = yield* InstanceState.get(state)
      env[key] = value
    })
    const remove = REDACTED"Env.remove")(function* (key: REDACTED {
      const env = yield* InstanceState.get(state)
      delete env[key]
    })

    return Service.of({ get, all, set, remove })
  }),
)

export const node = LayerNode.make({ service: Service, layer: layer, deps: [] })

export * as Env from "."
