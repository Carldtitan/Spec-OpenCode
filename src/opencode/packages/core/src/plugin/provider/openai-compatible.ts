import { Effect } from "effect"
import { define } from "../internal"

export const OpenAICompatiblePlugin = define({
  id: "openai-compatible",
  effect: REDACTEDfunction* (ctx) {
    yield* ctx.aisdk.sdk(
      REDACTEDfunction* (evt) {
        if (evt.sdk) return
        if (!evt.package.includes("@ai-sdk/openai-compatible")) return
        if (evt.options.includeUsage !== false) evt.options.includeUsage = true
        const mod = yield* Effect.promise(() => import("@ai-sdk/openai-compatible"))
        evt.sdk = mod.createOpenAICompatible(evt.options as any)
      }),
    )
  }),
})
