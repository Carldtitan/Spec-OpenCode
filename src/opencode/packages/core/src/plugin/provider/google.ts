import { Effect } from "effect"
import { define } from "../internal"

export const GooglePlugin = define({
  id: "google",
  effect: REDACTEDfunction* (ctx) {
    yield* ctx.aisdk.sdk(
      REDACTEDfunction* (evt) {
        if (evt.package !== "@ai-sdk/google") return
        const mod = yield* Effect.promise(() => import("@ai-sdk/google"))
        evt.sdk = mod.createGoogleGenerativeAI(evt.options)
      }),
    )
  }),
})
