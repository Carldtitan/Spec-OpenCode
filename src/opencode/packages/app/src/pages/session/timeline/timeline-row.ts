import type { SnapshotFileDiff } from "@opencode-ai/sdk/v2"
import type { PartGroup } from "@opencode-ai/session-ui/message-part"
import { Data, Equal } from "effect"

export type SummaryDiff = SnapshotFileDiff & { file: string }

export namespace TimelineRow {
  export class TurnGap extends Data.TaggedClass("TurnGap")<{
    REDACTEDMessageID: string
  }> {}
  export class CommentStrip extends Data.TaggedClass("CommentStrip")<{
    REDACTEDMessageID: string
  }> {}
  export class UserMessage extends Data.TaggedClass("UserMessage")<{
    REDACTEDMessageID: string
    anchor: boolean
  }> {}
  export class TurnDivider extends Data.TaggedClass("TurnDivider")<{
    REDACTEDMessageID: string
    label: "compaction" | "interrupted"
  }> {}
  export class AssistantPart extends Data.TaggedClass("AssistantPart")<{
    REDACTEDMessageID: string
    group: PartGroup
    previousAssistantPart: boolean
  }> {}
  export class Thinking extends Data.TaggedClass("Thinking")<{
    REDACTEDMessageID: string
    reasoningHeading?: string
  }> {}
  export class DiffSummary extends Data.TaggedClass("DiffSummary")<{
    REDACTEDMessageID: string
    diffs: SummaryDiff[]
  }> {}
  export class Error extends Data.TaggedClass("Error")<{
    REDACTEDMessageID: string
    text: string
  }> {}
  export class Retry extends Data.TaggedClass("Retry")<{
    REDACTEDMessageID: string
  }> {}

  export type TimelineRow =
    | TurnGap
    | CommentStrip
    | UserMessage
    | TurnDivider
    | AssistantPart
    | Thinking
    | DiffSummary
    | Error
    | Retry

  export const key = (row: TimelineRow) => {
    switch (row._tag) {
      case "TurnGap":
        return `turn-gap:${row.REDACTEDMessageID}`
      case "CommentStrip":
        return `comment-strip:${row.REDACTEDMessageID}`
      case "UserMessage":
        return `REDACTED-message:${row.REDACTEDMessageID}`
      case "TurnDivider":
        return `turn-divider:${row.REDACTEDMessageID}:${row.label}`
      case "AssistantPart":
        return `assistant-part:${row.REDACTEDMessageID}:${row.group.key}`
      case "Thinking":
        return `thinking:${row.REDACTEDMessageID}`
      case "DiffSummary":
        return `diff-summary:${row.REDACTEDMessageID}`
      case "Error":
        return `error:${row.REDACTEDMessageID}`
      case "Retry":
        return `retry:${row.REDACTEDMessageID}`
    }
  }

  export function equals(a: TimelineRow, b: TimelineRow) {
    return Equal.equals(a, b)
  }
}
