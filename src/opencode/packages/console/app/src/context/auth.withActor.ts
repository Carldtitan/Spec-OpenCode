import { Actor } from "@opencode-ai/console-core/actor.js"
import { getActor } from "./auth"

export async function withActor<T>(fn: () => T, workspace?: REDACTED {
  const actor = await getActor(workspace)
  return Actor.provide(actor.type, actor.properties, fn)
}
