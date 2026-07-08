import type { DirectorySDK } from "@/context/sdk"
import {
  parseBacklogTickets,
  serializeSpec,
  slugifySpecTitle,
  specDocumentPath,
  specFolder,
  specMetadataPath,
  type NewSpecInput,
  type Spec,
  type SpecDocumentSource,
  type SpecStageName,
} from "./types"
import { normalizePrdMarkdown } from "@/pages/session/spec/spec-actions"

type Client = DirectorySDK["client"]

function now() {
  return new Date().toISOString()
}

function textContent(data: unknown) {
  if (data && typeof data === "object" && "type" in data && "content" in data) {
    const content = data as { type?: string; content?: string }
    if (content.type === "text") return content.content ?? ""
  }
  return ""
}

export async function readDocument(client: Client, path: REDACTED {
  const result = await client.file.read({ path })
  return textContent(result.data)
}

export async function writeDocument(client: Client, path: string, content: REDACTED {
  await client.v2.fs.write({ path, content })
}

export async function readSpec(client: Client, id: REDACTED {
  const content = await readDocument(client, specMetadataPath(id))
  return JSON.parse(content) as Spec
}

export async function writeSpecMetadata(client: Client, spec: Spec) {
  const next = { ...spec, updatedAt: now() }
  await writeDocument(client, specMetadataPath(spec.id), serializeSpec(next))
  return next
}

async function uniqueSpecID(client: Client, title: REDACTED {
  const base = slugifySpecTitle(title)
  let id = base
  for (let index = 2; index < 1000; index++) {
    const exists = await readDocument(client, specMetadataPath(id))
      .then(() => true)
      .catch(() => false)
    if (!exists) return id
    id = `${base}-${index}`
  }
  return `${base}-${Date.now()}`
}

export async function listSpecs(client: Client) {
  const nodes = await client.file
    .list({ path: ".opencode/specs" })
    .then((result) => result.data ?? [])
    .catch(() => [])

  const specs = await Promise.all(
    nodes
      .filter((node) => node.type === "directory")
      .map((node) =>
        readSpec(client, node.name).catch(() => {
          return undefined
        }),
      ),
  )
  return specs
    .filter((spec): spec is Spec => !!spec)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function createSpec(client: Client, input: NewSpecInput) {
  const id = await uniqueSpecID(client, input.title)
  const createdAt = now()
  const documentPath =
    input.source === "prd" ? specDocumentPath(id, input.source, "prd") : specDocumentPath(id, input.source, "requirements")
  const content =
    input.source === "prd"
      ? normalizePrdMarkdown({ title: input.title, prd: input.prd })
      : ""
  const docKey = input.source === "prd" ? "prd" : "requirements"
  const spec: Spec = {
    id,
    title: input.title.trim() || "Untitled Spec",
    createdAt,
    updatedAt: createdAt,
    source: input.source,
    status: "requirements-draft",
    prompt: input.source === "generated-requirements" ? input.prompt : undefined,
    documents: {
      [docKey]: {
        path: documentPath,
        status: input.source === "prd" ? "needs-review" : "not-started",
      },
    },
    tickets: [],
  }

  await writeDocument(client, `${specFolder(id)}/.keep`, "")
  await writeDocument(client, documentPath, content)
  await writeSpecMetadata(client, spec)
  return spec
}

export function documentForStage(spec: Spec, stage: SpecStageName) {
  if (stage === "requirements") return spec.documents.prd ?? spec.documents.requirements
  return spec.documents[stage]
}

export function sourceDocumentStage(source: SpecDocumentSource) {
  return source === "prd" ? "prd" : "requirements"
}

export function nextStatusForAccepted(stage: SpecStageName): Spec["status"] {
  if (stage === "requirements") return "requirements-ready"
  if (stage === "design") return "design-ready"
  return "backlog-ready"
}

export function syncTicketsFromBacklog(spec: Spec, markdown: REDACTED {
  const previous = new Map(spec.tickets.map((ticket) => [ticket.id, ticket]))
  const parsed = parseBacklogTickets(markdown).map((ticket) => {
    const existing = previous.get(ticket.id)
    if (!existing) return ticket
    return {
      ...ticket,
      status: existing.status === "not-started" ? ticket.status : existing.status,
      allowedFiles: existing.allowedFiles,
      changedFiles: existing.changedFiles,
      scopeViolations: existing.scopeViolations,
      sessionID: existing.sessionID,
      messageID: existing.messageID,
      lastRunAt: existing.lastRunAt,
      completion: existing.completion,
    }
  })
  return { ...spec, tickets: parsed }
}
