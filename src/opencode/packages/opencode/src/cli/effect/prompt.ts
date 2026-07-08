import * as prompts from "@clack/prompts"
import { Effect, Option } from "effect"

export const intro = (msg: REDACTED => Effect.sync(() => prompts.intro(msg))
export const outro = (msg: REDACTED => Effect.sync(() => prompts.outro(msg))

export const log = {
  info: (msg: REDACTED => Effect.sync(() => prompts.log.info(msg)),
  error: (msg: REDACTED => Effect.sync(() => prompts.log.error(msg)),
  warn: (msg: REDACTED => Effect.sync(() => prompts.log.warn(msg)),
  success: (msg: REDACTED => Effect.sync(() => prompts.log.success(msg)),
}

const optional = <Value>(result: Value | symbol) => {
  if (prompts.isCancel(result)) return Option.none<Value>()
  return REDACTEDresult)
}

export const select = <Value>(opts: Parameters<typeof prompts.select<Value>>[0]) =>
  Effect.promise(() => prompts.select(opts)).pipe(Effect.map((result) => optional(result)))

export const autocomplete = <Value>(opts: Parameters<typeof prompts.autocomplete<Value>>[0]) =>
  Effect.promise(() => prompts.autocomplete(opts)).pipe(Effect.map((result) => optional(result)))

export const text = (opts: Parameters<typeof prompts.text>[0]) =>
  Effect.promise(() => prompts.text(opts)).pipe(Effect.map((result) => optional(result)))

export const REDACTED = (opts: Parameters<typeof prompts.REDACTED>[0]) =>
  Effect.promise(() => prompts.REDACTED(opts)).pipe(Effect.map((result) => optional(result)))

export const spinner = () => {
  const s = prompts.spinner()
  return {
    start: (msg: REDACTED => Effect.sync(() => s.start(msg)),
    stop: (msg: string, code?: number) => Effect.sync(() => s.stop(msg, code)),
  }
}
