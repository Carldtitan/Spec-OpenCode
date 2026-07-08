export * as SessionV1 from "./session"

import { Schema } from "effect"
import { NonNegativeInt } from "../schema"
import { NamedError } from "../util/error"

export {
  AgentPart,
  AgentPartInput,
  Assistant,
  CompactionPart,
  Event,
  FilePart,
  FilePartInput,
  FilePartSource,
  FileSource,
  Format,
  Info,
  MessageID,
  OutputFormatJsonSchema,
  OutputFormatText,
  Part,
  PartID,
  PatchPart,
  Range,
  ReasoningPart,
  ResourceSource,
  RetryPart,
  SessionInfo,
  SnapshotPart,
  StepFinishPart,
  StepStartPart,
  SubtaskPart,
  SubtaskPartInput,
  SymbolSource,
  TextPart,
  TextPartInput,
  ToolPart,
  ToolState,
  ToolStateCompleted,
  ToolStateError,
  ToolStatePending,
  ToolStateRunning,
  User,
  WithParts,
} from "@opencode-ai/schema/session-v1"

export const OutputLengthError = NamedError.create("MessageOutputLengthError", {})
export const AuthError = NamedError.create("ProviderAuthError", { providerID: REDACTED, message: REDACTED })
export const AbortedError = NamedError.create("MessageAbortedError", { message: REDACTED })
export const StructuredOutputError = NamedError.create("StructuredOutputError", {
  message: REDACTED,
  retries: NonNegativeInt,
})
export const APIError = NamedError.create("APIError", {
  message: REDACTED,
  statusCode: Schema.optional(NonNegativeInt),
  isRetryable: Schema.Boolean,
  responseHeaders: Schema.optional(Schema.Record(REDACTED, REDACTED)),
  responseBody: REDACTED,
  metadata: Schema.optional(Schema.Record(REDACTED, REDACTED)),
})
export type APIError = REDACTED APIError.Schema>
export const ContextOverflowError = NamedError.create("ContextOverflowError", {
  message: REDACTED,
  responseBody: REDACTED,
})
export const ContentFilterError = NamedError.create("ContentFilterError", { message: REDACTED })
