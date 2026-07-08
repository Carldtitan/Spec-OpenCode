export type SpecStageName = "requirements" | "design" | "backlog"

export type SpecStageStatus = "not-started" | "drafting" | "needs-review" | "accepted" | "error"

export type SpecDocumentSource = "prd" | "generated-requirements"

export type SpecTicketStatus = "not-started" | "in-progress" | "blocked" | "done"

export type SpecValidationIssue = {
  level: "error" | "warning"
  message: string
  section?: string
}

export type SpecDocument = {
  path: string
  status: SpecStageStatus
  statusMessage?: string
  streamPreview?: string
  sessionID?: string
  messageID?: string
  previousContent?: string
  questions?: string[]
  validation?: SpecValidationIssue[]
}

export type SpecTicket = {
  id: string
  title: string
  group?: string
  description?: string
  acceptanceCriteria?: string[]
  implementationNotes?: string[]
  testPlan?: string[]
  dependsOn: string[]
  status: SpecTicketStatus
  allowedFiles?: string[]
  changedFiles?: string[]
  scopeViolations?: string[]
  sessionID?: string
  messageID?: string
  lastRunAt?: string
  completion?: {
    detected: boolean
    reason: string
    checkedAt: string
  }
}

export type Spec = {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  source: SpecDocumentSource
  status: "requirements-draft" | "requirements-ready" | "design-ready" | "backlog-ready" | "implementing" | "error"
  documents: Partial<Record<SpecStageName | "prd", SpecDocument>>
  tickets: SpecTicket[]
  prompt?: string
  error?: string
}

export type NewSpecInput =
  | {
      title: string
      source: "prd"
      prd: string
    }
  | {
      title: string
      source: "generated-requirements"
      prompt: string
      projectTree: string
    }

export type SpecAgentRunResult =
  | boolean
  | {
      ok: boolean
      sessionID?: string
      messageID?: string
    }

export const SPEC_ROOT = ".opencode/specs"

export function slugifySpecTitle(title: REDACTED {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "untitled-spec"
}

export function specFolder(slug: REDACTED {
  return `${SPEC_ROOT}/${slug}`
}

export function specMetadataPath(slug: REDACTED {
  return `${specFolder(slug)}/spec.json`
}

export function specDocumentPath(slug: string, source: SpecDocumentSource, stage: SpecStageName | "prd") {
  if (stage === "prd") return `${specFolder(slug)}/PRD.md`
  if (stage === "requirements") return `${specFolder(slug)}/${source === "prd" ? "PRD.md" : "requirements.md"}`
  if (stage === "design") return `${specFolder(slug)}/Design.md`
  return `${specFolder(slug)}/Backlog.md`
}

export function parseBacklogTickets(markdown: REDACTED: SpecTicket[] {
  const lines = markdown.split(/\r?\n/)
  const tickets: SpecTicket[] = []
  let current: SpecTicket | undefined
  let group: string | undefined
  let field: "description" | "acceptance" | "implementation" | "test" | undefined

  for (const raw of lines) {
    const line = raw.trim()
    const groupHeading = line.match(/^##\s+(.+)$/i)
    if (groupHeading) {
      const name = groupHeading[1].trim()
      group = /^(ticket tree|tickets)$/i.test(name) ? undefined : name
      continue
    }

    const heading = line.match(/^###\s+(TICKET-\d+):\s+(.+)$/i)
    if (heading) {
      current = {
        id: heading[1].toUpperCase(),
        title: heading[2].trim(),
        group,
        status: "not-started",
        dependsOn: [],
        acceptanceCriteria: [],
        implementationNotes: [],
        testPlan: [],
      }
      tickets.push(current)
      field = undefined
      continue
    }
    if (!current) continue

    const status = line.match(/^Status:\s*(.+)$/i)
    if (status) {
      const value = status[1].trim() as SpecTicketStatus
      current.status = ["not-started", "in-progress", "blocked", "done"].includes(value) ? value : "not-started"
      field = undefined
      continue
    }

    const depends = line.match(/^Depends on:\s*(.+)$/i)
    if (depends) {
      const value = depends[1].trim()
      current.dependsOn =
        value.toLowerCase() === "none"
          ? []
          : value
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
      field = undefined
      continue
    }

    const inlineField = line.match(/^(Description|Acceptance Criteria|Implementation Notes|Test Plan):\s*(.*)$/i)
    if (inlineField) {
      const value = inlineField[2]?.trim()
      if (/^Description$/i.test(inlineField[1])) {
        field = "description"
        if (value) current.description = appendLine(current.description, value)
        continue
      }
      if (/^Acceptance Criteria$/i.test(inlineField[1])) {
        field = "acceptance"
        if (value) current.acceptanceCriteria?.push(cleanListItem(value))
        continue
      }
      if (/^Implementation Notes$/i.test(inlineField[1])) {
        field = "implementation"
        if (value) current.implementationNotes?.push(cleanListItem(value))
        continue
      }
      field = "test"
      if (value) current.testPlan?.push(cleanListItem(value))
      continue
    }

    if (field === "description" && line) current.description = appendLine(current.description, raw)
    if (field === "acceptance" && line) current.acceptanceCriteria?.push(cleanListItem(line))
    if (field === "implementation" && line) current.implementationNotes?.push(cleanListItem(line))
    if (field === "test" && line) current.testPlan?.push(cleanListItem(line))
  }

  return tickets
}

export function serializeSpec(spec: Spec) {
  return `${JSON.stringify(spec, null, 2)}\n`
}

function appendLine(current: string | undefined, next: REDACTED {
  return `${current ?? ""}${current ? "\n" : ""}${next}`
}

function cleanListItem(value: REDACTED {
  return value.replace(/^[-*]\s*/, "").trim()
}
