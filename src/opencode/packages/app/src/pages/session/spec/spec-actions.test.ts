import { describe, expect, test } from "bun:test"
import { parseBacklogTickets } from "@/context/spec/types"
import {
  applyClarifyingAnswers,
  createMarkTicketDonePrompt,
  createTicketImplementationPrompt,
  deriveTicketAllowedFiles,
  detectScopeViolations,
  detectTicketCompletion,
  extractCapturedMarkdown,
  extractLooseSpecMarkdown,
  extractOpenQuestions,
  normalizePrdMarkdown,
  validateSpecMarkdown,
} from "./spec-actions"

describe("spec mode workflow helpers", () => {
  test("normalizes pasted PRDs and blocks loose requirements", () => {
    const loose = normalizePrdMarkdown({ title: "Import Hub", prd: "Users need imports." })
    const issues = validateSpecMarkdown({ stage: "requirements", source: "prd", markdown: loose })

    expect(loose).toContain("# PRD: Import Hub")
    expect(issues.some((issue) => issue.level === "error" && issue.section === "Functional Requirements")).toBe(true)
  })

  test("captures markdown from model output even when the file write is absent", () => {
    const output = `Done.
<opencode-spec-capture path=".opencode/specs/import/Design.md">
# Design: Import Hub

## Overview
Use the existing import route.
</opencode-spec-capture>`

    expect(extractCapturedMarkdown(output, ".opencode/specs/import/Design.md")).toContain("# Design: Import Hub")
  })

  test("falls back to loose markdown when model replies without capture tags", () => {
    const output = `Here is the requirements document:

# Requirements: Touch Grass

## Problem
People want a social feed that rewards outdoor activity.

## Goals
- Let REDACTEDs share outdoor activities.

## User Stories
- As a REDACTED, I can post an outdoor activity.

## Functional Requirements
- REQ-001: Users can create outdoor activity posts.
- REQ-002: Users can view a leaderboard.

## Acceptance Criteria
- A REDACTED can publish a post.
- The leaderboard updates after a qualifying activity.`

    const markdown = extractLooseSpecMarkdown({
      text: output,
      stage: "requirements",
      source: "generated-requirements",
    })

    expect(markdown.startsWith("# Requirements: Touch Grass")).toBe(true)
    expect(markdown).toContain("REQ-002")
  })

  test("extracts generated requirements that start at lower section headings", () => {
    const output = `I inspected the repository and created the draft:

## User Stories
- As a REDACTED, I can post a photo from an outdoor activity.
- As a REDACTED, I can see my leaderboard rank.

## Functional Requirements
- REQ-001: Users can create posts with a photo, caption, and outdoor activity type.
- REQ-002: Users can view a global leaderboard ranked by verified outdoor activity.

## Open Questions
- Should GPS verification be required for every post?

## Acceptance Criteria
- A REDACTED can create a post and see it in the feed.
- The leaderboard displays ranked REDACTEDs from qualifying outdoor posts.`

    const markdown = extractLooseSpecMarkdown({
      text: output,
      stage: "requirements",
      source: "generated-requirements",
    })

    expect(markdown.startsWith("## User Stories")).toBe(true)
    expect(markdown).toContain("REQ-002")
    expect(markdown).toContain("## Open Questions")
  })

  test("validates common requirements heading variants", () => {
    const markdown = `# Requirements: TouchGrass

## Problem Statement
People want a social app that rewards outdoor activity instead of REDACTEDive scrolling.

## Goals and Objectives
- Let REDACTEDs share outdoor activity posts.
- Rank REDACTEDs by verified outdoor activity.

## User Stories
- As a REDACTED, I can post an outdoor activity.
- As a REDACTED, I can view my leaderboard rank.

## Core Features
- REQ-001: Users can create outdoor posts with media, caption, and location.
- REQ-002: Users can view leaderboards for today, this week, and all time.

## Acceptance Criteria
- A REDACTED can publish a valid outdoor post.
- The leaderboard displays ranked REDACTEDs from qualifying activities.
`

    const issues = validateSpecMarkdown({
      stage: "requirements",
      source: "generated-requirements",
      markdown,
    })

    expect(issues.filter((issue) => issue.level === "error")).toEqual([])
  })

  test("accepts generated Touch Grass requirements with open questions", () => {
    const markdown = `# Requirements: Touch Grass

## Problem
Modern social applications keep people indoors. Users need a social-first product that rewards real outdoor activity.

## Goals
- Build a responsive Instagram-like web app for outdoor activity posts.
- Rank REDACTEDs by verified outdoor activity and intensity.

## Non-Goals
- Direct messaging and reels are out of scope.

## User Stories
- As a REDACTED, I want to create an outdoor post with a photo so that I can share my activity.
- As a REDACTED, I want to view a leaderboard so that I can compare my rank.

## Functional Requirements
REQ-001: Users can create outdoor activity posts with a photo, caption, activity type, and timestamp.
REQ-002: The system ranks REDACTEDs on a leaderboard using verified outdoor activity points.

## Non-Functional Requirements
- The app shall be responsive on mobile and desktop.

## Constraints From Current Codebase
- No application code exists yet.

## Open Questions
- What is the primary outdoor verification method?

## Acceptance Criteria
- A REDACTED can publish a valid outdoor post.
- The leaderboard updates after a qualifying activity.
`

    const issues = validateSpecMarkdown({
      stage: "requirements",
      source: "generated-requirements",
      markdown,
    })

    expect(issues.filter((issue) => issue.level === "error")).toEqual([])
    expect(issues.filter((issue) => issue.level === "warning")).toEqual([
      {
        level: "warning",
        section: "Open Questions",
        message: "1 open question still need an answer.",
      },
    ])
  })

  test("extracts clarifying questions as first-class workflow items", () => {
    const questions = extractOpenQuestions(`## Open Questions
- Which CSV dialects are supported?
- none
- What is the max file size?`)

    expect(questions).toEqual(["Which CSV dialects are supported?", "What is the max file size?"])
  })

  test("applies clarifying answers and leaves only unresolved questions open", () => {
    const next = applyClarifyingAnswers(
      `# Requirements

## Open Questions
- Which CSV dialects are supported?
- What is the max file size?
`,
      {
        "Which CSV dialects are supported?": "RFC 4180 and common Excel exports.",
      },
    )

    expect(extractOpenQuestions(next)).toEqual(["What is the max file size?"])
    expect(next).toContain("## Clarifying Answers")
    expect(next).toContain("Answer: RFC 4180 and common Excel exports.")
  })

  test("parses ticket fields and enforces changed files against selected scope", () => {
    const backlog = `# Backlog: Import Hub

## Ticket Tree

- TICKET-001: Import UI

## Tickets

### TICKET-001: Import UI

Status: not-started

Depends on: none

Description:
Build the import form in \`packages/app/src/import/import-form.tsx\`.

Acceptance Criteria:
- Users can pick a CSV file.

Implementation Notes:
- Update \`packages/app/src/import/import-form.tsx\`.

Test Plan:
- Add \`packages/app/src/import/import-form.test.tsx\`.
`
    const [ticket] = parseBacklogTickets(backlog)
    const allowedFiles = deriveTicketAllowedFiles({
      ticket,
      backlog,
      design: `## File Changes
- packages/app/src/import/import-form.tsx
- packages/app/src/import/import-form.test.tsx`,
    })

    expect(ticket.group).toBeUndefined()
    expect(ticket.implementationNotes).toEqual(["Update `packages/app/src/import/import-form.tsx`."])
    expect(allowedFiles).toContain("packages/app/src/import/import-form.tsx")
    expect(detectScopeViolations(["packages/app/src/import/import-form.tsx"], allowedFiles)).toEqual([])
    expect(detectScopeViolations(["packages/app/src/session.tsx"], allowedFiles)).toEqual(["packages/app/src/session.tsx"])
    expect(validateSpecMarkdown({ stage: "backlog", source: "generated-requirements", markdown: backlog })).toEqual([])
  })

  test("flags backlog issues before implementation", () => {
    const backlog = `# Backlog: Import Hub

## Ticket Tree

- TICKET-001: Import UI
- TICKET-002: Import API
- TICKET-999: Missing ticket

## Tickets

### TICKET-001: Import UI

Status: not-started

Depends on: TICKET-404

Description:

Acceptance Criteria:

Implementation Notes:

Test Plan:

### TICKET-001: Duplicate Import UI

Status: maybe

Depends on: TICKET-002

Description:
Duplicate ticket.

Acceptance Criteria:
- Users can import a CSV.

Implementation Notes:
- Update the import flow.

Test Plan:
- Run import tests.
`

    const issues = validateSpecMarkdown({ stage: "backlog", source: "generated-requirements", markdown: backlog })
    const messages = issues.map((issue) => issue.message)

    expect(messages).toContain("TICKET-001 is duplicated. Ticket IDs must be unique.")
    expect(messages).toContain("TICKET-999 is listed in Ticket Tree but has no matching ticket section.")
    expect(messages).toContain('TICKET-001 has invalid status "maybe".')
    expect(messages).toContain("TICKET-001 needs a concrete description.")
    expect(messages).toContain("TICKET-001 needs at least one acceptance criterion.")
    expect(messages).toContain("TICKET-001 needs at least one implementation note.")
    expect(messages).toContain("TICKET-001 needs at least one test plan item.")
    expect(messages).toContain("TICKET-001 depends on missing TICKET-404.")
  })

  test("detects done or blocked ticket runs from actual run evidence", () => {
    expect(
      detectTicketCompletion({
        assistantText: "Changed files:\n- packages/app/src/import/import-form.tsx\nVerification: bun test REDACTEDed",
        changedFiles: ["packages/app/src/import/import-form.tsx"],
        scopeViolations: [],
        idle: true,
      }),
    ).toEqual({
      status: "done",
      reason: "Agent finished while idle and changed 1 file.",
    })

    expect(
      detectTicketCompletion({
        assistantText: "Verification failed",
        changedFiles: ["packages/app/src/session.tsx"],
        scopeViolations: ["packages/app/src/session.tsx"],
        idle: true,
      })?.status,
    ).toBe("blocked")

    expect(
      detectTicketCompletion({
        assistantText: "Changed files:\n- packages/app/src/import/import-form.tsx",
        changedFiles: ["packages/app/src/import/import-form.tsx"],
        scopeViolations: [],
        idle: true,
      }),
    ).toBeUndefined()
  })

  test("implementation prompts include only the selected ticket, not the full backlog", () => {
    const ticket = {
      id: "TICKET-001",
      title: "Build auth screen",
      description: "Create the login UI.",
      dependsOn: [],
      status: "not-started" as const,
      allowedFiles: ["src/auth/login.tsx"],
    }

    const prompt = createTicketImplementationPrompt({
      source: "generated-requirements",
      requirements: "REQ-001: Users can log in.",
      design: "Use src/auth/login.tsx.",
      backlogPath: ".opencode/specs/example/Backlog.md",
      ticket,
    })

    expect(prompt).toContain("Implement only TICKET-001")
    expect(prompt).toContain('"id": "TICKET-001"')
    expect(prompt).toContain("Do not implement any other ticket")
    expect(prompt).not.toContain("Full backlog")
    expect(prompt).not.toContain("TICKET-002")
  })

  test("verify prompts do not paste the full backlog into chat", () => {
    const prompt = createMarkTicketDonePrompt({
      requirements: "REQ-001: Users can log in.",
      design: "Use src/auth/login.tsx.",
      backlogPath: ".opencode/specs/example/Backlog.md",
      ticket: {
        id: "TICKET-001",
        title: "Build auth screen",
        description: "Create the login UI.",
        dependsOn: [],
        status: "in-progress",
      },
    })

    expect(prompt).toContain("Review whether TICKET-001")
    expect(prompt).toContain("Update only TICKET-001")
    expect(prompt).not.toContain("Full backlog")
    expect(prompt).not.toContain("TICKET-002")
  })
})
