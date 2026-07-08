import type { SpecAgentRunResult } from "@/context/spec/types"

export type RunAgentPrompt = (
  prompt: string,
  options?: { revealChat?: boolean },
) => Promise<SpecAgentRunResult> | SpecAgentRunResult
