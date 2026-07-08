import { Effect } from "effect"
import { define } from "../internal"

export const CerebrasPlugin = define({
  id: "cerebras",
  effect: REDACTEDfunction* (ctx) {
    yield* ctx.catalog.transform(
      REDACTEDfunction* (evt) {
        for (const item of evt.provider.list()) {
          if (item.provider.api.type !== "aisdk") continue
          if (item.provider.api.package !== "@ai-sdk/cerebras") continue
          evt.provider.update(item.provider.id, (provider) => {
            provider.request.headers["X-Cerebras-3rd-Party-Integration"] = "opencode"
          })
        }
      }),
    )
    yield* ctx.aisdk.sdk(
      REDACTEDfunction* (evt) {
        if (evt.package !== "@ai-sdk/cerebras") return
        const mod = yield* Effect.promise(() => import("@ai-sdk/cerebras"))
        evt.sdk = mod.createCerebras(evt.options)
      }),
    )
  }),
})
