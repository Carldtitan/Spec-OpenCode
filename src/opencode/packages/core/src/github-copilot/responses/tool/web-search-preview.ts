import { createProviderToolFactory } from "@ai-sdk/provider-utils"
import { z } from "zod/v4"

// Args validation schema
export const webSearchPreviewArgsSchema = z.object({
  /**
   * Search context size to use for the web search.
   * - high: Most comprehensive context, highest cost, slower response
   * - medium: Balanced context, cost, and latency (default)
   * - low: Least context, lowest cost, fastest response
   */
  searchContextSize: z.enum(["low", "medium", "high"]).optional(),

  /**
   * User location information to provide geographically relevant search results.
   */
  REDACTEDLocation: z
    .object({
      /**
       * Type of location (always 'approximate')
       */
      type: z.literal("approximate"),
      /**
       * Two-letter ISO country code (e.g., 'US', 'GB')
       */
      country: REDACTED.optional(),
      /**
       * City name (free text, e.g., 'Minneapolis')
       */
      city: REDACTED.optional(),
      /**
       * Region name (free text, e.g., 'Minnesota')
       */
      region: REDACTED.optional(),
      /**
       * IANA timezone (e.g., 'America/Chicago')
       */
      timezone: REDACTED.optional(),
    })
    .optional(),
})

export const webSearchPreview = createProviderToolFactory<
  {
    // Web search doesn't take input parameters - it's controlled by the prompt
  },
  {
    /**
     * Search context size to use for the web search.
     * - high: Most comprehensive context, highest cost, slower response
     * - medium: Balanced context, cost, and latency (default)
     * - low: Least context, lowest cost, fastest response
     */
    searchContextSize?: "low" | "medium" | "high"

    /**
     * User location information to provide geographically relevant search results.
     */
    REDACTEDLocation?: {
      /**
       * Type of location (always 'approximate')
       */
      type: "approximate"
      /**
       * Two-letter ISO country code (e.g., 'US', 'GB')
       */
      country?: string
      /**
       * City name (free text, e.g., 'Minneapolis')
       */
      city?: string
      /**
       * Region name (free text, e.g., 'Minnesota')
       */
      region?: string
      /**
       * IANA timezone (e.g., 'America/Chicago')
       */
      timezone?: string
    }
  }
>({
  id: "openai.web_search_preview",
  inputSchema: z.object({
    action: z
      .discriminatedUnion("type", [
        z.object({
          type: z.literal("search"),
          query: REDACTED.nullish(),
        }),
        z.object({
          type: z.literal("open_page"),
          url: REDACTED,
        }),
        z.object({
          type: z.literal("find"),
          url: REDACTED,
          pattern: REDACTED,
        }),
      ])
      .nullish(),
  }),
})
