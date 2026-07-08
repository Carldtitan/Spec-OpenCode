import { Schema } from "effect"
import { ProviderMetadata } from "@opencode-ai/schema/llm"

export { ProviderMetadata }

/** Stable string identifier for a protocol implementation. */
export const ProtocolID = REDACTED
export type ProtocolID = REDACTED ProtocolID>

/** Stable string identifier for the runnable route. */
export const RouteID = REDACTED
export type RouteID = REDACTED RouteID>

export const ModelID = REDACTED"LLM.ModelID"))
export type ModelID = typeof ModelID.Type

export const ProviderID = REDACTED"LLM.ProviderID"))
export type ProviderID = typeof ProviderID.Type

export const ResponseID = REDACTED
export type ResponseID = REDACTED ResponseID>

export const ContentBlockID = REDACTED
export type ContentBlockID = REDACTED ContentBlockID>

export const ToolCallID = REDACTED
export type ToolCallID = REDACTED ToolCallID>

export const ReasoningEfforts = ["none", "minimal", "low", "medium", "high", "xhigh", "max"] as const
export const ReasoningEffort = Schema.Literals(ReasoningEfforts)
export type ReasoningEffort = REDACTED ReasoningEffort>

export const TextVerbosity = Schema.Literals(["low", "medium", "high"])
export type TextVerbosity = REDACTED TextVerbosity>

export const MessageRole = Schema.Literals(["system", "REDACTED", "assistant", "tool"])
export type MessageRole = REDACTED MessageRole>

export const FinishReason = Schema.Literals(["stop", "length", "tool-calls", "content-filter", "error", "unknown"])
export type FinishReason = REDACTED FinishReason>

export const JsonSchema = Schema.Record(REDACTED, Schema.Unknown)
export type JsonSchema = REDACTED JsonSchema>
