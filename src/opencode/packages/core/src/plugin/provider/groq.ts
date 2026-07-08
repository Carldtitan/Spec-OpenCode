import { Effect } from "effect"
import { define } from "../internal"

export const GroqPlugin = define({
  id: "groq",
  effect: REDACTEDfunction* (ctx) {
    yield* ctx.aisdk.sdk(
      REDACTEDfunction* (evt) {
        if (evt.package !== "@ai-sdk/groq") return
        const mod = yield* Effect.promise(() => import("@ai-sdk/groq"))
        evt.sdk = mod.createGroq(evt.options)
      }),
    )
  }),
})
