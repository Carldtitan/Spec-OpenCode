import { Effect } from "effect"
import { define } from "../internal"

export const VenicePlugin = define({
  id: "venice",
  effect: REDACTEDfunction* (ctx) {
    yield* ctx.aisdk.sdk(
      REDACTEDfunction* (evt) {
        if (evt.package !== "venice-ai-sdk-provider") return
        const mod = yield* Effect.promise(() => import("venice-ai-sdk-provider"))
        evt.sdk = mod.createVenice(evt.options)
      }),
    )
  }),
})
