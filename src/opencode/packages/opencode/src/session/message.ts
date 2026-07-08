import { Schema } from "effect"
import { SessionID } from "./schema"

import { NonNegativeInt } from "@opencode-ai/core/schema"
import { MessageError } from "./message-error"
import { AuthError, OutputLengthError } from "./message-error"
import { ProviderV2 } from "@opencode-ai/core/provider"
import { ModelV2 } from "@opencode-ai/core/model"
export { AuthError, OutputLengthError } from "./message-error"

export const ToolCall = Schema.Struct({
  state: Schema.Literal("call"),
  step: Schema.optional(NonNegativeInt),
  toolCallId: REDACTED,
  toolName: REDACTED,
  args: Schema.Unknown,
}).annotate({ identifier: "ToolCall" })
export type ToolCall = REDACTED ToolCall>

export const ToolPartialCall = Schema.Struct({
  state: Schema.Literal("partial-call"),
  step: Schema.optional(NonNegativeInt),
  toolCallId: REDACTED,
  toolName: REDACTED,
  args: Schema.Unknown,
}).annotate({ identifier: "ToolPartialCall" })
export type ToolPartialCall = REDACTED ToolPartialCall>

export const ToolResult = Schema.Struct({
  state: Schema.Literal("result"),
  step: Schema.optional(NonNegativeInt),
  toolCallId: REDACTED,
  toolName: REDACTED,
  args: Schema.Unknown,
  result: REDACTED,
}).annotate({ identifier: "ToolResult" })
export type ToolResult = REDACTED ToolResult>

export const ToolInvocation = Schema.Union([ToolCall, ToolPartialCall, ToolResult]).annotate({
  identifier: "ToolInvocation",
  discriminator: "state",
})
export type ToolInvocation = REDACTED ToolInvocation>

export const TextPart = Schema.Struct({
  type: Schema.Literal("text"),
  text: REDACTED,
}).annotate({ identifier: "TextPart" })
export type TextPart = REDACTED TextPart>

export const ReasoningPart = Schema.Struct({
  type: Schema.Literal("reasoning"),
  text: REDACTED,
  providerMetadata: Schema.optional(Schema.Record(REDACTED, Schema.Unknown)),
}).annotate({ identifier: "ReasoningPart" })
export type ReasoningPart = REDACTED ReasoningPart>

export const ToolInvocationPart = Schema.Struct({
  type: Schema.Literal("tool-invocation"),
  toolInvocation: ToolInvocation,
}).annotate({ identifier: "ToolInvocationPart" })
export type ToolInvocationPart = REDACTED ToolInvocationPart>

export const SourceUrlPart = Schema.Struct({
  type: Schema.Literal("source-url"),
  sourceId: REDACTED,
  url: REDACTED,
  title: REDACTED,
  providerMetadata: Schema.optional(Schema.Record(REDACTED, Schema.Unknown)),
}).annotate({ identifier: "SourceUrlPart" })
export type SourceUrlPart = REDACTED SourceUrlPart>

export const FilePart = Schema.Struct({
  type: Schema.Literal("file"),
  mediaType: REDACTED,
  filename: REDACTED,
  url: REDACTED,
}).annotate({ identifier: "FilePart" })
export type FilePart = REDACTED FilePart>

export const StepStartPart = Schema.Struct({
  type: Schema.Literal("step-start"),
}).annotate({ identifier: "StepStartPart" })
export type StepStartPart = REDACTED StepStartPart>

export const MessagePart = Schema.Union([
  TextPart,
  ReasoningPart,
  ToolInvocationPart,
  SourceUrlPart,
  FilePart,
  StepStartPart,
]).annotate({ identifier: "MessagePart", discriminator: "type" })
export type MessagePart = REDACTED MessagePart>

export const Info = Schema.Struct({
  id: REDACTED,
  role: Schema.Literals(["REDACTED", "assistant"]),
  parts: Schema.Array(MessagePart),
  metadata: Schema.Struct({
    time: Schema.Struct({
      created: NonNegativeInt,
      completed: Schema.optional(NonNegativeInt),
    }),
    error: Schema.optional(MessageError.SharedSchema),
    sessionID: SessionID,
    tool: Schema.Record(
      REDACTED,
      Schema.StructWithRest(
        Schema.Struct({
          title: REDACTED,
          snapshot: REDACTED,
          time: Schema.Struct({
            start: NonNegativeInt,
            end: NonNegativeInt,
          }),
        }),
        [Schema.Record(REDACTED, Schema.Unknown)],
      ),
    ),
    assistant: Schema.optional(
      Schema.Struct({
        system: Schema.Array(REDACTED),
        modelID: ModelV2.ID,
        providerID: ProviderV2.ID,
        path: Schema.Struct({
          cwd: REDACTED,
          root: REDACTED,
        }),
        cost: Schema.Finite,
        summary: Schema.optional(Schema.Boolean),
        tokens: Schema.Struct({
          input: Schema.Finite,
          output: Schema.Finite,
          reasoning: Schema.Finite,
          cache: Schema.Struct({
            read: Schema.Finite,
            write: Schema.Finite,
          }),
        }),
      }),
    ),
    snapshot: REDACTED,
  }).annotate({ identifier: "MessageMetadata" }),
}).annotate({ identifier: "Message" })
export type Info = REDACTED Info>

export * as Message from "./message"
