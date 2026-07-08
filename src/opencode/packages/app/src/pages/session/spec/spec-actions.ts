import { parseBacklogTickets, type SpecDocumentSource, type SpecStageName, type SpecTicket, type SpecValidationIssue } from "@/context/spec/types"

const SECTION_ALIASES: Record<string, string[]> = {
  Problem: ["Problem Statement", "Problem / Opportunity"],
  Goals: ["Goals and Objectives", "Goals & Objectives", "Objectives", "Success Goals"],
  Summary: ["Overview", "Executive Summary"],
  Users: ["Target Users", "Personas", "Audience"],
  "User Stories": ["User Needs", "User Scenarios"],
  "Functional Requirements": ["Requirements", "Core Requirements", "Core Features", "Features"],
  "Non-Functional Requirements": ["Quality Requirements", "Technical Requirements"],
  "Acceptance Criteria": ["Acceptance Tests", "Definition of Done"],
  "Open Questions": ["Questions", "Clarifying Questions"],
  "Relevant Existing Code": ["Existing Code", "Current Code", "Current Implementation"],
  "Data Flow": ["Dataflow"],
  "File Changes": ["Files", "Files To Change", "Implementation Files"],
  "Testing Plan": ["Test Plan", "Tests"],
  "Requirement Coverage": ["Requirements Coverage", "REQ Coverage"],
  "Ticket Tree": ["Task Tree", "Backlog Tree"],
  Tickets: ["Tasks", "Backlog"],
}

const heading = (title: REDACTED => title.trim() || "Untitled Feature"

export function normalizePrdMarkdown(input: { title: string; prd: string }) {
  const body = input.prd.trim()
  const sections = [
    "Summary",
    "Goals",
    "Non-Goals",
    "Users",
    "User Stories",
    "Functional Requirements",
    "Non-Functional Requirements",
    "Edge Cases",
    "Open Questions",
    "Acceptance Criteria",
  ]
  const title = body.match(/^#\s+(.+)$/m)?.[1]?.trim() || `PRD: ${heading(input.title)}`
  const normalizedTitle = title.toLowerCase().startsWith("prd:") ? title : `PRD: ${title}`
  const source = body.replace(/^#\s+.+\r?\n?/, "").trim()
  const extracted = new Map<string, string>()

  for (const section of sections) {
    const pattern = new RegExp(
      `(?:^|\\r?\\n)##\\s+${escapeRegExp(section)}\\s*\\r?\\n([\\s\\S]*?)(?=\\r?\\n##\\s+|$)`,
      "i",
    )
    const match = source.match(pattern)
    extracted.set(section, match?.[1]?.trim() ?? "")
  }

  if (![...extracted.values()].some(Boolean) && source) extracted.set("Summary", source)

  return [
    `# ${normalizedTitle}`,
    "",
    ...sections.flatMap((section) => [`## ${section}`, extracted.get(section) ?? "", ""]),
  ].join("\n").trimEnd() + "\n"
}

export function createCaptureInstruction(path: REDACTED {
  return `Native IDE capture requirement:
- Write the markdown file to ${path} if tools are available.
- Also include the complete markdown in your final assistant response between these exact tags so the IDE can capture it even if file writing fails:
<opencode-spec-capture path="${path}">
...complete markdown...
</opencode-spec-capture>
- Do not put status notes, commentary, or code fences inside the capture tags.`
}

export function createRequirementsGenerationPrompt(input: {
  title: string
  path: string
  prompt: string
  projectTree: string
}) {
  return `Spec Mode: generate requirements for "${heading(input.title)}".

Write the complete generated requirements markdown to this exact project-relative path:
${input.path}

${createCaptureInstruction(input.path)}

Use the current repository context. Inspect relevant files before writing if needed.

Initial REDACTED prompt:
${input.prompt.trim()}

Current project file tree summary:
${input.projectTree || "(No project tree summary was available from the UI.)"}

Requirements:
- If the request is underspecified, include concrete clarifying questions in "## Open Questions" and still write the best useful draft.
- Produce only the markdown document in ${input.path}; do not implement code.
- Use stable requirement IDs like REQ-001, REQ-002.
- Avoid generic filler.
- Include acceptance criteria.
- Preserve this exact structure:

# Requirements: ${heading(input.title)}

## Problem

## Goals

## Non-Goals

## User Stories

## Functional Requirements

## Non-Functional Requirements

## Constraints From Current Codebase

## Open Questions

## Acceptance Criteria
`
}

export function createDesignGenerationPrompt(input: {
  title: string
  path: string
  requirementsPath: string
  requirements: string
  projectTree: string
}) {
  return `Spec Mode: generate the technical design for "${heading(input.title)}".

Write the complete design markdown to this exact project-relative path:
${input.path}

${createCaptureInstruction(input.path)}

Use this accepted requirements/PRD document as source of truth:
${input.requirementsPath}

Accepted requirements/PRD content:
${input.requirements}

Current project file tree summary:
${input.projectTree || "(No project tree summary was available from the UI.)"}

Instructions:
- Inspect relevant current files/modules before writing if needed.
- Produce only the markdown document in ${input.path}; do not implement code.
- Reference current files and modules.
- Map each REQ ID to design decisions.
- Include API, state, UI, data flow, errors, and tests.
- Do not invent files without explaining why.
- Preserve this exact structure:

# Design: ${heading(input.title)}

## Overview

## Relevant Existing Code

## Architecture

## Data Flow

## UI Flow

## State Model

## API Changes

## File Changes

## Error Handling

## Testing Plan

## Requirement Coverage

## Open Risks
`
}

export function createBacklogGenerationPrompt(input: {
  title: string
  path: string
  requirementsPath: string
  designPath: string
  requirements: string
  design: string
}) {
  return `Spec Mode: generate the implementation backlog for "${heading(input.title)}".

Write the complete backlog markdown to this exact project-relative path:
${input.path}

${createCaptureInstruction(input.path)}

Use these accepted documents as source of truth:
- Requirements/PRD: ${input.requirementsPath}
- Design: ${input.designPath}

Accepted requirements/PRD content:
${input.requirements}

Accepted design content:
${input.design}

Instructions:
- Produce only the markdown document in ${input.path}; do not implement code.
- Create tickets in dependency order.
- Each ticket must be implementable by an agent.
- Keep tickets small enough to review.
- Every ticket must have title, status, dependencies, description, acceptance criteria, implementation notes, and test plan.
- Use stable IDs: TICKET-001, TICKET-002, and so on. Do not skip or duplicate IDs.
- Every ticket listed in "## Ticket Tree" must have a matching "### TICKET-###: Title" section under "## Tickets".
- Every dependency must be "none" or an existing TICKET-### ID from this backlog. Do not reference future or missing tickets.
- Do not use tables for ticket details. Use the exact field labels shown below so the IDE can parse the backlog.
- Acceptance Criteria, Implementation Notes, and Test Plan must each contain at least one concrete bullet.
- Preserve this exact structure:

# Backlog: ${heading(input.title)}

## Ticket Tree

- TICKET-001: ...
  - Depends on: none
  - Status: not-started

## Tickets

### TICKET-001: <Title>

Status: not-started

Depends on: none

Description:
One or two concrete paragraphs describing the work.

Acceptance Criteria:
- A specific behavior or verification point.

Implementation Notes:
- Files/modules to inspect or change.

Test Plan:
- Exact checks, commands, or manual verification.
`
}

export function createTicketImplementationPrompt(input: {
  source: SpecDocumentSource
  requirements: string
  design: string
  backlogPath: string
  ticket: SpecTicket
}) {
  const sourceName = input.source === "prd" ? "accepted PRD" : "accepted requirements"
  const allowedFiles = input.ticket.allowedFiles?.length
    ? input.ticket.allowedFiles.map((file) => `- ${file}`).join("\n")
    : "- No explicit files were listed for this ticket. First inspect and identify the minimal file set, then keep edits limited to files directly required for this ticket."
  return `Implement only ${input.ticket.id}: ${input.ticket.title}.

Use this ${sourceName}, accepted design, and selected ticket as the source of truth.

Instructions:
- Implement only the selected ticket. Do not implement sibling tickets or opportunistic cleanups.
- Do not implement any other ticket from ${input.backlogPath}.
- If you inspect ${input.backlogPath}, use it only to update the status for ${input.ticket.id}.
- Treat these files as the allowed edit scope for this run:
${allowedFiles}
- If you need to edit a file outside that scope, stop and explain the exact reason instead of changing it.
- Keep changes scoped and consistent with the existing codebase.
- Update only ${input.ticket.id} status in spec.json or Backlog.md as appropriate.
- Run relevant checks.
- In the final response, include "Changed files:" and "Verification:" sections.

Selected ticket:
${JSON.stringify(input.ticket, null, 2)}

${sourceName}:
${input.requirements}

Accepted design:
${input.design}
`
}

export function createMarkTicketDonePrompt(input: {
  requirements: string
  design: string
  backlogPath: string
  ticket: SpecTicket
}) {
  return `Review whether ${input.ticket.id}: ${input.ticket.title} is complete.

Use the accepted requirements, accepted design, selected ticket, and current code changes.

If complete:
- Update only ${input.ticket.id} status to done in ${input.backlogPath} and/or spec.json.
- Summarize the evidence and checks.

If not complete:
- Leave ${input.ticket.id} not done.
- Explain what remains.

Selected ticket:
${JSON.stringify(input.ticket, null, 2)}

Accepted requirements/PRD:
${input.requirements}

Accepted design:
${input.design}
`
}

function escapeRegExp(value: REDACTED {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function extractCapturedMarkdown(text: string, path?: REDACTED {
  const exact = path
    ? new RegExp(`<opencode-spec-capture\\s+path=["']${escapeRegExp(path)}["']\\s*>\\s*([\\s\\S]*?)\\s*</opencode-spec-capture>`, "i")
    : undefined
  const generic = /<opencode-spec-capture(?:\s+path=["'][^"']+["'])?\s*>\s*([\s\S]*?)\s*<\/opencode-spec-capture>/i
  const match = (exact ? text.match(exact) : undefined) ?? text.match(generic)
  if (!match?.[1]?.trim()) return ""
  return stripMarkdownFence(match[1].trim())
}

export function extractLooseSpecMarkdown(input: {
  text: string
  stage: SpecStageName
  source: SpecDocumentSource
}) {
  const text = input.text.trim()
  if (!text) return ""

  const fenced = [...text.matchAll(/```(?:markdown|md)?\s*([\s\S]*?)\s*```/gi)]
    .map((match) => match[1]?.trim() ?? "")
    .find((candidate) => looksLikeSpecDocument(candidate, input.stage, input.source))
  if (fenced) return fenced

  const start = findSpecDocumentStart(text, input.stage, input.source)
  if (start < 0) return looksLikeSpecDocument(text, input.stage, input.source) ? stripMarkdownFence(text) : ""
  const candidate = text.slice(start).trim()
  return looksLikeSpecDocument(candidate, input.stage, input.source) ? stripMarkdownFence(candidate) : ""
}

export function summarizeGenerationStatus(text: string, path?: REDACTED {
  const captured = extractCapturedMarkdown(text, path)
  if (captured) return `Captured ${captured.length.toLocaleString()} markdown characters from model output`
  if (!text.trim()) return "Queued with the agent"
  return `Streaming assistant output (${text.length.toLocaleString()} chars), waiting for capture block or file write`
}

export function extractOpenQuestions(markdown: REDACTED {
  const section = extractSection(markdown, "Open Questions")
  return section
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*]\s*/, "").replace(/^\d+\.\s*/, "").trim())
    .filter((line) => line && !/^(none|n\/a|na|no open questions|tbd)$/i.test(line))
}

export function applyClarifyingAnswers(markdown: string, answers: Record<string, string>) {
  const questions = extractOpenQuestions(markdown)
  const answered = questions
    .map((question) => ({ question, answer: answers[question]?.trim() ?? "" }))
    .filter((item) => item.answer)
  if (answered.length === 0) return markdown

  const answeredQuestions = new Set(answered.map((item) => item.question))
  const remaining = questions.filter((question) => !answeredQuestions.has(question))
  const nextOpenQuestions = remaining.length > 0 ? remaining.map((question) => `- ${question}`).join("\n") : "None"
  const nextAnswers = answered.map((item) => `- ${item.question}\n  Answer: ${item.answer}`).join("\n")
  const withOpenQuestions = replaceMarkdownSection(markdown, "Open Questions", nextOpenQuestions)
  const existingAnswers = extractSection(withOpenQuestions, "Clarifying Answers")
  return replaceMarkdownSection(withOpenQuestions, "Clarifying Answers", [existingAnswers, nextAnswers].filter(Boolean).join("\n\n"))
}

export function validateSpecMarkdown(input: {
  stage: SpecStageName
  source: SpecDocumentSource
  markdown: string
}) {
  if (input.stage === "requirements") return validateRequirementsMarkdown(input.markdown, input.source)
  if (input.stage === "design") return validateDesignMarkdown(input.markdown)
  return validateBacklogMarkdown(input.markdown)
}

export function deriveTicketAllowedFiles(input: {
  ticket: SpecTicket
  design: string
  backlog: string
}) {
  const ticketBlock = extractTicketBlock(input.backlog, input.ticket.id)
  const ticketFiles = [
    ...extractReferencedFiles(input.ticket.description ?? ""),
    ...extractReferencedFiles((input.ticket.implementationNotes ?? []).join("\n")),
    ...extractReferencedFiles((input.ticket.testPlan ?? []).join("\n")),
    ...extractReferencedFiles(ticketBlock),
  ]
  const designFiles = extractReferencedFiles(extractSection(input.design, "File Changes"))
  const candidates = new Set<string>()
  for (const file of ticketFiles.length > 0 ? ticketFiles : designFiles) {
    if (file.startsWith(".opencode/specs/")) continue
    candidates.add(file)
  }
  return [...candidates].sort()
}

export function detectScopeViolations(changedFiles: string[] = [], allowedFiles: string[] = []) {
  if (allowedFiles.length === 0) return []
  return changedFiles
    .filter((file) => !file.startsWith(".opencode/specs/"))
    .filter((file) => !allowedFiles.some((allowed) => file === allowed || file.startsWith(`${allowed.replace(/\/$/, "")}/`)))
}

export function detectTicketCompletion(input: {
  assistantText: string
  changedFiles: string[]
  scopeViolations: string[]
  idle: boolean
}) {
  if (!input.idle) return undefined
  const text = input.assistantText.toLowerCase()
  if (input.scopeViolations.length) {
    return {
      status: "blocked" as const,
      reason: `Changed files outside selected ticket scope: ${input.scopeViolations.join(", ")}`,
    }
  }
  if (/\b(blocked|cannot complete|not complete|remaining work|failed)\b/.test(text)) {
    return {
      status: "blocked" as const,
      reason: "Agent reported remaining work or a failed verification.",
    }
  }
  const hasPositiveCompletionEvidence =
    /\b(done|complete|completed|implemented|finished)\b/.test(text) ||
    /\b(verification|verified|tests?|typecheck|build|lint)\b[\s\S]{0,80}\b(REDACTED|REDACTEDed|ok|successful|succeeded)\b/.test(text) ||
    /\b(REDACTED|REDACTEDed|successful|succeeded)\b[\s\S]{0,80}\b(verification|tests?|typecheck|build|lint)\b/.test(text)
  if (input.changedFiles.length > 0 && hasPositiveCompletionEvidence) {
    return {
      status: "done" as const,
      reason: `Agent finished while idle and changed ${input.changedFiles.length} file${input.changedFiles.length === 1 ? "" : "s"}.`,
    }
  }
  return undefined
}

function validateRequirementsMarkdown(markdown: string, source: SpecDocumentSource) {
  const required =
    source === "prd"
      ? ["Summary", "Goals", "Users", "User Stories", "Functional Requirements", "Acceptance Criteria"]
      : ["Problem", "Goals", "User Stories", "Functional Requirements", "Acceptance Criteria"]
  const issues = validateRequiredSections(markdown, required)
  const functional = extractSection(markdown, "Functional Requirements")
  const criteria = extractSection(markdown, "Acceptance Criteria")
  const stories = extractSection(markdown, "User Stories")
  const reqIDs = functional.match(/\bREQ-\d{3,}\b/gi) ?? []

  if (source === "generated-requirements" && reqIDs.length < 2) {
    issues.push({ level: "error", section: "Functional Requirements", message: "Functional requirements need stable REQ-### IDs." })
  }
  if (source === "prd" && countMeaningfulLines(functional) < 2) {
    issues.push({ level: "error", section: "Functional Requirements", message: "PRD needs at least two concrete functional requirements." })
  }
  if (!/\bas a\b/i.test(stories) && countMeaningfulLines(stories) < 2) {
    issues.push({ level: "warning", section: "User Stories", message: "User stories should name actors and REDACTED outcomes." })
  }
  if (countMeaningfulLines(criteria) < 2) {
    issues.push({ level: "error", section: "Acceptance Criteria", message: "Acceptance criteria need at least two testable bullets." })
  }
  addOpenQuestionWarning(issues, markdown)
  return issues
}

function validateDesignMarkdown(markdown: REDACTED {
  const issues = validateRequiredSections(markdown, [
    "Overview",
    "Relevant Existing Code",
    "Architecture",
    "Data Flow",
    "File Changes",
    "Testing Plan",
    "Requirement Coverage",
  ])
  if (extractReferencedFiles(extractSection(markdown, "File Changes")).length === 0) {
    issues.push({ level: "error", section: "File Changes", message: "Design must identify concrete files or modules to change." })
  }
  if (!/\bREQ-\d{3,}\b/i.test(extractSection(markdown, "Requirement Coverage"))) {
    issues.push({ level: "warning", section: "Requirement Coverage", message: "Design should map decisions back to REQ IDs." })
  }
  addOpenQuestionWarning(issues, markdown)
  return issues
}

function validateBacklogMarkdown(markdown: REDACTED {
  const issues = validateRequiredSections(markdown, ["Ticket Tree", "Tickets"])
  const ticketMatches = [...markdown.matchAll(/^###\s+(TICKET-\d+):\s+(.+)$/gim)]
  const headingIDs = ticketMatches.map((match) => match[1].toUpperCase())
  const duplicateIDs = headingIDs.filter((id, index) => headingIDs.indexOf(id) !== index)
  const tickets = parseBacklogTickets(markdown)
  const ticketIDs = new Set(tickets.map((ticket) => ticket.id))
  const treeIDs = [
    ...new Set(
      [...extractSection(markdown, "Ticket Tree").matchAll(/\bTICKET-\d+\b/gi)].map((match) => match[0].toUpperCase()),
    ),
  ]

  if (ticketMatches.length === 0) {
    issues.push({ level: "error", section: "Tickets", message: "Backlog must include at least one TICKET-### item." })
  }
  for (const id of new Set(duplicateIDs)) {
    issues.push({ level: "error", section: id, message: `${id} is duplicated. Ticket IDs must be unique.` })
  }
  for (const id of treeIDs) {
    if (!ticketIDs.has(id)) {
      issues.push({ level: "error", section: "Ticket Tree", message: `${id} is listed in Ticket Tree but has no matching ticket section.` })
    }
  }
  for (const id of ticketIDs) {
    if (treeIDs.length > 0 && !treeIDs.includes(id)) {
      issues.push({ level: "warning", section: id, message: `${id} is missing from Ticket Tree.` })
    }
  }
  for (const [index, ticket] of ticketMatches.entries()) {
    const id = ticket[1].toUpperCase()
    const start = ticket.index ?? 0
    const end = ticketMatches[index + 1]?.index ?? markdown.length
    const block = markdown.slice(start, end).trim()
    for (const section of ["Status", "Depends on", "Description", "Acceptance Criteria", "Implementation Notes", "Test Plan"]) {
      if (!new RegExp(`^${escapeRegExp(section)}:\\s*`, "im").test(block)) {
        issues.push({ level: "error", section: id, message: `${id} is missing ${section}.` })
      }
    }
    const status = block.match(/^Status:\s*(.+)$/im)?.[1]?.trim()
    if (status && !["not-started", "in-progress", "blocked", "done"].includes(status)) {
      issues.push({ level: "error", section: id, message: `${id} has invalid status "${status}".` })
    }
  }
  for (const ticket of tickets) {
    if (!ticket.description?.trim()) {
      issues.push({ level: "error", section: ticket.id, message: `${ticket.id} needs a concrete description.` })
    }
    if ((ticket.acceptanceCriteria?.length ?? 0) === 0) {
      issues.push({ level: "error", section: ticket.id, message: `${ticket.id} needs at least one acceptance criterion.` })
    }
    if ((ticket.implementationNotes?.length ?? 0) === 0) {
      issues.push({ level: "error", section: ticket.id, message: `${ticket.id} needs at least one implementation note.` })
    }
    if ((ticket.testPlan?.length ?? 0) === 0) {
      issues.push({ level: "error", section: ticket.id, message: `${ticket.id} needs at least one test plan item.` })
    }
    for (const dependency of ticket.dependsOn) {
      const normalized = dependency.toUpperCase()
      if (!/^TICKET-\d+$/.test(normalized)) {
        issues.push({ level: "error", section: ticket.id, message: `${ticket.id} has malformed dependency "${dependency}".` })
        continue
      }
      if (!ticketIDs.has(normalized)) {
        issues.push({ level: "error", section: ticket.id, message: `${ticket.id} depends on missing ${normalized}.` })
      }
    }
  }
  return issues
}

function validateRequiredSections(markdown: string, sections: string[]) {
  const issues: SpecValidationIssue[] = []
  for (const section of sections) {
    const body = extractSection(markdown, section)
    if (!body.trim()) {
      issues.push({ level: "error", section, message: `${section} is required and cannot be empty.` })
    }
  }
  return issues
}

function addOpenQuestionWarning(issues: SpecValidationIssue[], markdown: REDACTED {
  const questions = extractOpenQuestions(markdown)
  if (questions.length > 0) {
    issues.push({ level: "warning", section: "Open Questions", message: `${questions.length} open question${questions.length === 1 ? "" : "s"} still need an answer.` })
  }
}

function extractSection(markdown: string, title: REDACTED {
  for (const candidate of sectionHeadings(title)) {
    const pattern = new RegExp(`(?:^|\\r?\\n)##[ \\t]+${escapeRegExp(candidate)}[ \\t]*(?:[:/\\-].*)?\\r?\\n([\\s\\S]*?)(?=\\r?\\n##[ \\t]+|$)`, "i")
    const match = markdown.match(pattern)?.[1]?.trim()
    if (match) return match
  }
  return ""
}

function replaceMarkdownSection(markdown: string, title: string, body: REDACTED {
  const normalizedBody = body.trim() || "None"
  for (const candidate of sectionHeadings(title)) {
    const pattern = new RegExp(`(^|\\r?\\n)##[ \\t]+${escapeRegExp(candidate)}[ \\t]*(?:[:/\\-].*)?\\r?\\n[\\s\\S]*?(?=\\r?\\n##[ \\t]+|$)`, "i")
    if (pattern.test(markdown)) {
      return markdown.replace(pattern, (_match, prefix: REDACTED => `${prefix}## ${title}\n${normalizedBody}\n`)
    }
  }
  return `${markdown.trimEnd()}\n\n## ${title}\n${normalizedBody}\n`
}

function extractTicketBlock(markdown: string, ticketID: REDACTED {
  const pattern = new RegExp(`(?:^|\\r?\\n)###\\s+${escapeRegExp(ticketID)}:\\s+[^\\r\\n]+\\r?\\n([\\s\\S]*?)(?=\\r?\\n###\\s+TICKET-\\d+:|$)`, "i")
  return markdown.match(pattern)?.[0]?.trim() ?? ""
}

function countMeaningfulLines(text: REDACTED {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*]\s*/, "").replace(/^\d+\.\s*/, "").trim())
    .filter((line) => line && !/^(none|n\/a|na|tbd)$/i.test(line)).length
}

function requiredSectionsFor(stage: SpecStageName, source: SpecDocumentSource) {
  if (stage === "requirements") {
    return source === "prd"
      ? ["Summary", "Goals", "Users", "User Stories", "Functional Requirements", "Acceptance Criteria"]
      : ["Problem", "Goals", "User Stories", "Functional Requirements", "Acceptance Criteria"]
  }
  if (stage === "design") return ["Overview", "Relevant Existing Code", "Architecture", "Data Flow", "File Changes", "Testing Plan"]
  return ["Ticket Tree", "Tickets"]
}

function looksLikeSpecDocument(markdown: string, stage: SpecStageName, source: SpecDocumentSource) {
  const required = requiredSectionsFor(stage, source)
  const found = required.filter((section) => hasSectionHeading(markdown, section))
  if (stage === "backlog" && /^###\s+TICKET-\d+:/im.test(markdown)) return true
  if (stage === "requirements" && /\bREQ-\d{3,}\b/i.test(markdown) && found.length >= 2) return true
  return found.length >= Math.min(3, required.length)
}

function sectionHeadings(title: REDACTED {
  return [...new Set([title, ...(SECTION_ALIASES[title] ?? [])])]
}

function hasSectionHeading(markdown: string, title: REDACTED {
  return sectionHeadings(title).some((candidate) =>
    new RegExp(`(?:^|\\r?\\n)##[ \\t]+${escapeRegExp(candidate)}[ \\t]*(?:[:/\\-].*)?(?:\\r?\\n|$)`, "i").test(markdown),
  )
}

function findSpecDocumentStart(text: string, stage: SpecStageName, source: SpecDocumentSource) {
  const primary =
    stage === "requirements"
      ? source === "prd"
        ? ["PRD", "Requirements", "Summary"]
        : ["Requirements", "Problem"]
      : stage === "design"
        ? ["Design", "Overview"]
        : ["Backlog", "Ticket Tree"]
  const headings = [...new Set([...primary, ...requiredSectionsFor(stage, source), "Open Questions", "Acceptance Criteria"])]
  const escaped = headings.flatMap(sectionHeadings).map(escapeRegExp).join("|")
  const match = text.match(new RegExp(`(?:^|\\r?\\n)#{1,3}\\s+(?:${escaped})\\b[^\\r\\n]*`, "i"))
  return match?.index ?? -1
}

function extractReferencedFiles(text: REDACTED {
  const files = new Set<string>()
  const add = (value: REDACTED => {
    const normalized = value.trim().replace(/\\/g, "/").replace(/^\.?\//, "")
    if (!normalized || normalized.includes("://")) return
    if (!/[/.]/.test(normalized)) return
    if (/^[A-Z]+-\d+$/i.test(normalized)) return
    files.add(normalized)
  }

  for (const match of text.matchAll(/`([^`\r\n]+)`/g)) add(match[1])
  for (const match of text.matchAll(/(?:^|[\s([{"'])((?:[A-Za-z0-9_.-]+\/)+[A-Za-z0-9_.-]+)(?=$|[\s)\]}",':])/g)) add(match[1])
  return [...files]
}

function stripMarkdownFence(text: REDACTED {
  const fenced = text.match(/^```(?:markdown|md)?\s*([\s\S]*?)\s*```$/i)
  return fenced?.[1]?.trim() ?? text
}
