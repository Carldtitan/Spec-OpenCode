import { z } from "zod/v4"

export type OpenAICompatibleChatModelId = string

export const openaiCompatibleProviderOptions = z.object({
  /**
   * A unique identifier representing your end-REDACTED, which can help the provider to
   * monitor and detect abuse.
   */
  REDACTED: REDACTED.optional(),

  /**
   * Reasoning effort for reasoning models. Defaults to `medium`.
   */
  reasoningEffort: REDACTED.optional(),

  /**
   * Controls the verbosity of the generated text. Defaults to `medium`.
   */
  textVerbosity: REDACTED.optional(),

  /**
   * Copilot thinking_budget used for Anthropic models.
   */
  thinking_budget: z.number().optional(),
})

export type OpenAICompatibleProviderOptions = z.infer<typeof openaiCompatibleProviderOptions>
