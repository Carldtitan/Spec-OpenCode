import { createSimpleContext } from "@opencode-ai/ui/context"
import { batch, createEffect, createMemo, createSignal, onCleanup, untrack } from "solid-js"
import { createStore, produce, reconcile } from "solid-js/store"
import { showToast } from "@/utils/toast"
import { useFile } from "./file"
import { useSDK } from "./sdk"
import {
  deriveTicketAllowedFiles,
  detectScopeViolations,
  detectTicketCompletion,
  extractCapturedMarkdown,
  extractLooseSpecMarkdown,
  extractOpenQuestions,
  createBacklogGenerationPrompt,
  createDesignGenerationPrompt,
  createMarkTicketDonePrompt,
  createRequirementsGenerationPrompt,
  createTicketImplementationPrompt,
  summarizeGenerationStatus,
  validateSpecMarkdown,
} from "@/pages/session/spec/spec-actions"
import {
  documentForStage,
  listSpecs,
  nextStatusForAccepted,
  readDocument,
  sourceDocumentStage,
  syncTicketsFromBacklog,
  writeDocument,
  writeSpecMetadata,
  createSpec,
} from "./spec/storage"
import {
  specDocumentPath,
  type NewSpecInput,
  type Spec,
  type SpecAgentRunResult,
  type SpecStageName,
  type SpecTicket,
} from "./spec/types"

function message(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "Request failed"
}

function normalizeRunResult(result: SpecAgentRunResult | undefined) {
  if (typeof result === "boolean") return { ok: result }
  return result ?? { ok: false }
}

function now() {
  return new Date().toISOString()
}

function sameStrings(left: string[] | undefined, right: string[] | undefined) {
  if ((left?.length ?? 0) !== (right?.length ?? 0)) return false
  return (left ?? []).every((value, index) => value === right?.[index])
}

function isConnectionFailure(error: unknown) {
  const text = message(error).toLowerCase()
  return text.includes("failed to fetch") || text.includes("networkerror") || text.includes("load failed")
}

type AgentRunSnapshot = {
  assistantText: string
  changedFiles: string[]
  idle: boolean
  error?: string
}

export const { use: useSpec, provider: SpecProvider } = createSimpleContext({
  name: "Spec",
  gate: false,
  init: () => {
    const sdk = useSDK()
    const file = useFile()
    const [activeSpecID, setActiveSpecID] = createSignal<string>()
    const [activeStage, setActiveStage] = createSignal<SpecStageName>("requirements")
    const [content, setContentValue] = createSignal("")
    const [contentDirty, setContentDirty] = createSignal(false)
    const [projectTree, setProjectTree] = createSignal("")
    const [store, setStore] = createStore<{
      loading: boolean
      saving: boolean
      syncing: boolean
      error?: string
      specs: Spec[]
    }>({
      loading: false,
      saving: false,
      syncing: false,
      specs: [],
    })

    const activeSpec = createMemo(() => store.specs.find((spec) => spec.id === activeSpecID()))
    const activeDocument = createMemo(() => {
      const spec = activeSpec()
      if (!spec) return
      return documentForStage(spec, activeStage())
    })
    const activeDocumentPath = createMemo(() => activeDocument()?.path)
    const serverDetails = () => `Server: ${sdk().url}\nWorkspace: ${sdk().directory}`
    const parentDir = (target: REDACTED => {
      const normalized = target.replaceAll("\\", "/")
      const index = normalized.lastIndexOf("/")
      return index > 0 ? normalized.slice(0, index) : ""
    }
    const refreshTreeForDocument = (target: REDACTED => {
      void file.tree.refresh(parentDir(target))
    }

    const serverUnavailableMessage = (error: unknown) =>
      `OpenCode's local server is not reachable, so Spec Mode cannot save or accept this document.\n${serverDetails()}\n${message(error)}`

    const ensureServerReachable = async () => {
      try {
        await sdk().client.v2.health.get()
        return true
      } catch (error) {
        const next = serverUnavailableMessage(error)
        setStore("error", next)
        showToast({
          variant: "error",
          title: "OpenCode server is disconnected",
          description: next,
        })
        return false
      }
    }

    const replaceContent = (value: REDACTED => {
      setContentValue(value)
      setContentDirty(false)
    }

    const editContent = (value: REDACTED => {
      setContentValue(value)
      setContentDirty(true)
    }

    const reloadActiveDocument = async () => {
      const path = activeDocumentPath()
      if (!path) {
        replaceContent("")
        return ""
      }
      try {
        const text = await readDocument(sdk().client, path)
        if (activeDocumentPath() === path) {
          replaceContent(text)
          if (!file.dirty(path)) await file.load(path, { force: true })
        }
        return text
      } catch (error) {
        if (activeDocumentPath() === path) replaceContent("")
        setStore("error", message(error))
        return ""
      }
    }

    const currentDocumentText = async () => {
      const doc = activeDocument()
      if (!doc) return ""
      if (file.dirty(doc.path)) {
        const text = file.buffer(doc.path)
        const saved = await file.save(doc.path, text)
        if (!saved) throw new Error(file.get(doc.path)?.saveError ?? `Failed to save ${doc.path}`)
        replaceContent(text)
        return text
      }
      if (contentDirty()) return content()
      const text = await readDocument(sdk().client, doc.path).catch(() => content())
      if (text !== content()) replaceContent(text)
      return text
    }

    const updateSpec = (next: Spec) => {
      setStore(
        "specs",
        produce((draft) => {
          const index = draft.findIndex((item) => item.id === next.id)
          if (index >= 0) draft[index] = next
          else draft.unshift(next)
        }),
      )
    }

    const loadProjectTree = async () => {
      const nodes = await sdk()
        .client.file.list({ path: "." })
        .then((result) => result.data ?? [])
        .catch(() => [])
      setProjectTree(
        nodes
          .slice(0, 40)
          .map((node) => `- ${node.type}: ${node.path}`)
          .join("\n"),
      )
    }

    const refresh = async () => {
      setStore("loading", true)
      setStore("error", undefined)
      const previousID = activeSpecID()
      await Promise.all([
        listSpecs(sdk().client)
          .then((specs) => {
            setStore("specs", reconcile(specs))
            const next = previousID && specs.some((item) => item.id === previousID) ? previousID : specs[0]?.id
            setActiveSpecID(next)
          })
          .catch((error) => setStore("error", isConnectionFailure(error) ? serverUnavailableMessage(error) : message(error))),
        loadProjectTree(),
      ]).finally(() => setStore("loading", false))
      await reloadActiveDocument()
    }

    const readAgentRunSnapshot = async (sessionID?: string, messageID?: REDACTED: Promise<AgentRunSnapshot> => {
      if (!sessionID || !messageID) return { assistantText: "", changedFiles: [], idle: false }
      const response = await sdk().client.session.messages({ sessionID, limit: 80 }).catch(() => undefined)
      const items = response?.data ?? []
      const REDACTEDIndex = items.findIndex((item) => item.info.id === messageID)
      const REDACTED =
        items[REDACTEDIndex]?.info ??
        (await sdk()
          .client.session.message({ sessionID, messageID })
          .then((result) => result.data?.info)
          .catch(() => undefined))
      const summary = REDACTED && "summary" in REDACTED && typeof REDACTED.summary === "object" ? REDACTED.summary : undefined
      const changedFiles: string[] = (summary?.diffs ?? [])
        .map((diff: { file?: string }) => diff.file)
        .filter((file): file is string => !!file)
      const directAssistants = items.filter((item) => {
        const info = item.info
        if (info.role !== "assistant") return false
        return info.parentID === messageID
      })
      const nextUserIndex =
        REDACTEDIndex >= 0 ? items.findIndex((item, index) => index > REDACTEDIndex && item.info.role === "REDACTED") : -1
      const fallbackAssistants =
        directAssistants.length > 0 || REDACTEDIndex < 0
          ? []
          : items.slice(REDACTEDIndex + 1, nextUserIndex >= 0 ? nextUserIndex : undefined).filter((item) => item.info.role === "assistant")
      const assistants = directAssistants.length > 0 ? directAssistants : fallbackAssistants
      const assistantText = assistants
        .flatMap((item) => item.parts)
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("\n")
      const error = assistants
        .map((item) => (item.info.role === "assistant" && item.info.error ? message(item.info.error) : undefined))
        .find((value): value is string => !!value)
      const idle =
        assistants.some((item) => item.info.role === "assistant" && (!!item.info.time.completed || !!item.info.error)) ||
        changedFiles.length > 0
      return { assistantText, changedFiles: [...new Set<string>(changedFiles)], idle, error }
    }

    const refreshDraftingDocuments = async () => {
      if (store.syncing) return
      const drafting = store.specs.flatMap((spec) =>
        Object.entries(spec.documents)
          .filter(([, doc]) => doc?.status === "drafting" || (doc?.status === "error" && !!doc.sessionID && !!doc.messageID))
          .map(([key, doc]) => ({ spec, key, doc: doc! })),
      )
      if (drafting.length === 0) return

      setStore("syncing", true)
      try {
        for (const item of drafting) {
          const run = await readAgentRunSnapshot(item.doc.sessionID, item.doc.messageID)
          const stage = item.key === "prd" ? "requirements" : (item.key as SpecStageName)
          const captured = extractCapturedMarkdown(run.assistantText, item.doc.path)
          const loose = captured
            ? ""
            : extractLooseSpecMarkdown({
                text: run.assistantText,
                stage,
                source: item.spec.source,
              })
          const generated = captured || loose
          const hasGenerated = !!generated.trim()
          if (run.assistantText) {
            const preview = generated || run.assistantText
            const statusMessage = captured
              ? summarizeGenerationStatus(run.assistantText, item.doc.path)
              : loose
                ? `Extracted ${loose.length.toLocaleString()} markdown characters from model reply`
                : summarizeGenerationStatus(run.assistantText, item.doc.path)
            const streamPreview = preview.slice(-1200)
            if (statusMessage !== item.doc.statusMessage || streamPreview !== item.doc.streamPreview) {
              await persistSpec({
                ...item.spec,
                documents: {
                  ...item.spec.documents,
                  [item.key]: {
                    ...item.doc,
                    statusMessage,
                    streamPreview,
                  },
                },
              })
            }
          }
          if (hasGenerated) {
            await writeDocument(sdk().client, item.doc.path, generated)
            await file.load(item.doc.path, { force: true })
            refreshTreeForDocument(item.doc.path)
          }
          const text = hasGenerated ? generated : await readDocument(sdk().client, item.doc.path).catch(() => "")
          if (!hasGenerated && text.trim() && !file.dirty(item.doc.path)) {
            await file.load(item.doc.path, { force: true })
          }
          if (activeSpecID() === item.spec.id && activeDocumentPath() === item.doc.path) replaceContent(text)
          if (!text.trim()) {
            if (run.idle) {
              await persistSpec({
                ...item.spec,
                documents: {
                  ...item.spec.documents,
                  [item.key]: {
                    ...item.doc,
                    status: "error" as const,
                    statusMessage: run.error ?? "Agent finished without writing the file or returning a capture block.",
                    streamPreview: run.assistantText.slice(-1200),
                  },
                },
              })
            }
            continue
          }
          if (!hasGenerated && !run.idle) continue
          const validation = validateSpecMarkdown({ stage, source: item.spec.source, markdown: text })
          const questions = extractOpenQuestions(text)
          const next = {
            ...item.spec,
            documents: {
              ...item.spec.documents,
              [item.key]: {
                ...item.doc,
                status: "needs-review" as const,
                statusMessage: captured
                  ? "Captured from model output"
                  : loose
                    ? "Extracted from model reply"
                    : "Read from generated file",
                streamPreview: undefined,
                questions,
                validation,
              },
            },
          }
          await persistSpec(item.key === "backlog" ? syncTicketsFromBacklog(next, text) : next)
        }
      } finally {
        setStore("syncing", false)
      }
    }

    const refreshTicketRuns = async () => {
      if (store.syncing) return
      const running = store.specs.flatMap((spec) =>
        spec.tickets
          .filter((ticket) => ticket.status === "in-progress" && ticket.sessionID && ticket.messageID)
          .map((ticket) => ({ spec, ticket })),
      )
      if (running.length === 0) return

      setStore("syncing", true)
      try {
        for (const item of running) {
          const run = await readAgentRunSnapshot(item.ticket.sessionID, item.ticket.messageID)
          const changedFiles = run.changedFiles
          const scopeViolations = detectScopeViolations(changedFiles, item.ticket.allowedFiles)
          const completion = run.error
            ? {
                status: "blocked" as const,
                reason: run.error,
              }
            : detectTicketCompletion({
                assistantText: run.assistantText,
                changedFiles,
                scopeViolations,
                idle: run.idle,
              })
          const nextTicket: SpecTicket = {
            ...item.ticket,
            changedFiles,
            scopeViolations,
            status: completion?.status ?? item.ticket.status,
            completion: completion
              ? {
                  detected: true,
                  reason: completion.reason,
                  checkedAt: now(),
                }
              : item.ticket.completion,
          }
          const changed =
            nextTicket.status !== item.ticket.status ||
            !sameStrings(nextTicket.changedFiles, item.ticket.changedFiles) ||
            !sameStrings(nextTicket.scopeViolations, item.ticket.scopeViolations) ||
            nextTicket.completion?.reason !== item.ticket.completion?.reason ||
            nextTicket.completion?.detected !== item.ticket.completion?.detected
          if (!changed) continue
          await persistSpec({
            ...item.spec,
            tickets: item.spec.tickets.map((ticket) => (ticket.id === item.ticket.id ? nextTicket : ticket)),
          })
        }
      } finally {
        setStore("syncing", false)
      }
    }

    const refreshAgentRuns = async () => {
      await refreshDraftingDocuments()
      await refreshTicketRuns()
    }

    createEffect(() => {
      sdk().directory
      batch(() => {
        setActiveSpecID(undefined)
        setActiveStage("requirements")
        replaceContent("")
      })
      untrack(() => void refresh())
    })

    const poll = window.setInterval(() => {
      void refreshAgentRuns()
    }, 1500)
    onCleanup(() => window.clearInterval(poll))

    createEffect(() => {
      const path = activeDocumentPath()
      if (!path) {
        replaceContent("")
        return
      }
      void reloadActiveDocument()
    })

    const persistSpec = async (spec: Spec) => {
      const next = await writeSpecMetadata(sdk().client, spec)
      updateSpec(next)
    }

    const newSpec = async (input: Omit<NewSpecInput, "projectTree"> | NewSpecInput) => {
      setStore("saving", true)
      setStore("error", undefined)
      try {
        const spec = await createSpec(sdk().client, {
          ...input,
          projectTree: "projectTree" in input ? input.projectTree : projectTree(),
        } as NewSpecInput)
        updateSpec(spec)
        setActiveSpecID(spec.id)
        setActiveStage("requirements")
        void file.tree.refreshLoaded(".opencode")
        showToast({ variant: "success", title: "Spec created", description: spec.title })
        return spec
      } catch (error) {
        setStore("error", message(error))
        showToast({ variant: "error", title: "Failed to create spec", description: message(error) })
        return undefined
      } finally {
        setStore("saving", false)
      }
    }

    const saveDocument = async () => {
      const doc = activeDocument()
      if (!doc) return false
      const spec = activeSpec()
      setStore("saving", true)
      try {
        if (!(await ensureServerReachable())) return false
        const text = await currentDocumentText()
        await writeDocument(sdk().client, doc.path, text)
        await file.load(doc.path, { force: true })
        refreshTreeForDocument(doc.path)
        if (spec) {
          const stage = activeStage()
          const validation = validateSpecMarkdown({ stage, source: spec.source, markdown: text })
          const questions = extractOpenQuestions(text)
          const key = stage === "requirements" ? sourceDocumentStage(spec.source) : stage
          const withDoc = {
            ...spec,
            documents: {
              ...spec.documents,
              [key]: {
                ...doc,
                validation,
                questions,
              },
            },
          }
          await persistSpec(stage === "backlog" ? syncTicketsFromBacklog(withDoc, text) : withDoc)
        }
        replaceContent(text)
        showToast({ variant: "success", title: "Spec document saved", description: doc.path })
        return true
      } catch (error) {
        const description = isConnectionFailure(error) ? serverUnavailableMessage(error) : message(error)
        setStore("error", description)
        showToast({ variant: "error", title: "Failed to save spec document", description })
        return false
      } finally {
        setStore("saving", false)
      }
    }

    const acceptDocument = async () => {
      if (!activeSpec() || !activeDocument()) return
      if (!(await saveDocument())) return
      const spec = activeSpec()
      const doc = activeDocument()
      if (!spec || !doc) return
      const stage = activeStage()
      const key = stage === "requirements" ? sourceDocumentStage(spec.source) : stage
      if (!(await ensureServerReachable())) return
      const text = await currentDocumentText()
      const validation = validateSpecMarkdown({ stage, source: spec.source, markdown: text })
      const errors = validation.filter((issue) => issue.level === "error")
      if (errors.length > 0) {
        await persistSpec({
          ...spec,
          documents: {
            ...spec.documents,
            [key]: {
              ...doc,
              validation,
              questions: extractOpenQuestions(text),
            },
          },
        })
        showToast({
          variant: "error",
          title: "Fix spec validation before accepting",
          description: errors[0]?.message ?? "The document is missing required semantic content.",
        })
        return
      }
      const next = {
        ...spec,
        status: nextStatusForAccepted(stage),
        documents: {
          ...spec.documents,
          [key]: {
            ...doc,
            status: "accepted" as const,
            validation,
            questions: extractOpenQuestions(text),
          },
        },
      }
      await persistSpec(stage === "backlog" ? syncTicketsFromBacklog(next, text) : next)
      showToast({ variant: "success", title: "Spec stage accepted", description: stage })
    }

    const generateRequirements = async (target?: Spec) => {
      const spec = target ?? activeSpec()
      if (!spec) return
      const doc = spec.documents.requirements
      if (!doc) return
      const prompt = createRequirementsGenerationPrompt({
        title: spec.title,
        path: doc.path,
        prompt: spec.prompt ?? content(),
        projectTree: projectTree(),
      })
      const next = {
        ...spec,
        documents: {
          ...spec.documents,
          requirements: {
            ...doc,
            status: "drafting" as const,
            previousContent: await readDocument(sdk().client, doc.path).catch(() => ""),
            statusMessage: "Queued with the agent",
            streamPreview: undefined,
            validation: undefined,
            questions: undefined,
          },
        },
      }
      await writeDocument(sdk().client, doc.path, "")
      refreshTreeForDocument(doc.path)
      await persistSpec(next)
      setActiveSpecID(spec.id)
      setActiveStage("requirements")
      replaceContent("")
      return prompt
    }

    const generateDesign = async () => {
      const spec = activeSpec()
      if (!spec) return
      const requirements = documentForStage(spec, "requirements")
      if (requirements?.status !== "accepted") return
      const requirementsText = await readDocument(sdk().client, requirements.path)
      const path = specDocumentPath(spec.id, spec.source, "design")
      const previousContent = await readDocument(sdk().client, path).catch(() => "")
      await writeDocument(sdk().client, path, "")
      refreshTreeForDocument(path)
      const next = {
        ...spec,
        status: "requirements-ready" as const,
        documents: {
          ...spec.documents,
          design: {
            path,
            status: "drafting" as const,
            previousContent,
            statusMessage: "Queued with the agent",
          },
        },
      }
      await persistSpec(next)
      batch(() => {
        setActiveStage("design")
        replaceContent("")
      })
      return createDesignGenerationPrompt({
        title: spec.title,
        path,
        requirementsPath: requirements.path,
        requirements: requirementsText,
        projectTree: projectTree(),
      })
    }

    const generateBacklog = async () => {
      const spec = activeSpec()
      if (!spec || spec.documents.design?.status !== "accepted") return
      const requirements = documentForStage(spec, "requirements")
      if (!requirements) return
      const [requirementsText, designText] = await Promise.all([
        readDocument(sdk().client, requirements.path),
        readDocument(sdk().client, spec.documents.design.path),
      ])
      const path = specDocumentPath(spec.id, spec.source, "backlog")
      const previousContent = await readDocument(sdk().client, path).catch(() => "")
      await writeDocument(sdk().client, path, "")
      refreshTreeForDocument(path)
      const next = {
        ...spec,
        status: "design-ready" as const,
        documents: {
          ...spec.documents,
          backlog: {
            path,
            status: "drafting" as const,
            previousContent,
            statusMessage: "Queued with the agent",
          },
        },
      }
      await persistSpec(next)
      batch(() => {
        setActiveStage("backlog")
        replaceContent("")
      })
      return createBacklogGenerationPrompt({
        title: spec.title,
        path,
        requirementsPath: requirements.path,
        designPath: spec.documents.design.path,
        requirements: requirementsText,
        design: designText,
      })
    }

    const startTicket = async (ticket: SpecTicket) => {
      const spec = activeSpec()
      if (!spec || !spec.documents.backlog || spec.documents.backlog.status !== "accepted") return
      const requirements = documentForStage(spec, "requirements")
      if (!requirements || !spec.documents.design) return
      const byID = new Map(spec.tickets.map((item) => [item.id, item]))
      const blocking = ticket.dependsOn.filter((id) => byID.get(id)?.status !== "done")
      if (blocking.length > 0) {
        showToast({
          variant: "error",
          title: "Ticket dependencies are not done",
          description: blocking.join(", "),
        })
        return
      }
      const [requirementsText, designText, backlogText] = await Promise.all([
        readDocument(sdk().client, requirements.path),
        readDocument(sdk().client, spec.documents.design.path),
        readDocument(sdk().client, spec.documents.backlog.path),
      ])
      const ticketWithScope: SpecTicket = {
        ...ticket,
        allowedFiles: deriveTicketAllowedFiles({ ticket, design: designText, backlog: backlogText }),
      }
      await persistSpec({
        ...spec,
        tickets: spec.tickets.map((item) => (item.id === ticket.id ? { ...item, allowedFiles: ticketWithScope.allowedFiles } : item)),
      })
      const prompt = createTicketImplementationPrompt({
        source: spec.source,
        requirements: requirementsText,
        design: designText,
        backlogPath: spec.documents.backlog.path,
        ticket: ticketWithScope,
      })
      return prompt
    }

    const markTicketDone = async (ticket: SpecTicket) => {
      const spec = activeSpec()
      if (!spec || !spec.documents.backlog || spec.documents.backlog.status !== "accepted") return
      const requirements = documentForStage(spec, "requirements")
      if (!requirements || !spec.documents.design) return
      const [requirementsText, designText] = await Promise.all([
        readDocument(sdk().client, requirements.path),
        readDocument(sdk().client, spec.documents.design.path),
      ])
      return createMarkTicketDonePrompt({
        requirements: requirementsText,
        design: designText,
        backlogPath: spec.documents.backlog.path,
        ticket,
      })
    }

    const updateTicketStatus = async (ticket: SpecTicket, status: SpecTicket["status"]) => {
      const spec = activeSpec()
      if (!spec) return
      const next = {
        ...spec,
        status: status === "in-progress" ? ("implementing" as const) : spec.status,
        tickets: spec.tickets.map((item) =>
          item.id === ticket.id
            ? {
                ...item,
                status,
                completion:
                  status === "done" || status === "blocked"
                    ? {
                        detected: false,
                        reason: status === "done" ? "Marked done manually." : "Marked blocked manually.",
                        checkedAt: now(),
                      }
                    : item.completion,
              }
            : item,
        ),
      }
      await persistSpec(next)
    }

    const attachGenerationRun = async (input: {
      specID?: string
      stage: SpecStageName
      result: SpecAgentRunResult | undefined
    }) => {
      const run = normalizeRunResult(input.result)
      const spec = store.specs.find((item) => item.id === (input.specID ?? activeSpecID()))
      if (!spec) return run.ok
      const key = input.stage === "requirements" ? sourceDocumentStage(spec.source) : input.stage
      const doc = spec.documents[key]
      if (!doc) return run.ok
      if (!run.ok) {
        await persistSpec({
          ...spec,
          documents: {
            ...spec.documents,
            [key]: {
              ...doc,
              status: "error" as const,
              statusMessage: "Agent prompt was not sent.",
            },
          },
        })
        return false
      }
      await persistSpec({
        ...spec,
        documents: {
          ...spec.documents,
          [key]: {
            ...doc,
            sessionID: run.sessionID,
            messageID: run.messageID,
            statusMessage: run.sessionID ? "Agent run started" : doc.statusMessage,
          },
        },
      })
      return true
    }

    const attachTicketRun = async (ticket: SpecTicket, result: SpecAgentRunResult | undefined) => {
      const run = normalizeRunResult(result)
      const spec = activeSpec()
      if (!run.ok) {
        if (spec) {
          await persistSpec({
            ...spec,
            tickets: spec.tickets.map((item) =>
              item.id === ticket.id
                ? {
                    ...item,
                    status: "blocked" as const,
                    completion: {
                      detected: false,
                      reason: "Agent prompt was not sent.",
                      checkedAt: now(),
                    },
                  }
                : item,
            ),
          })
        }
        return false
      }
      if (!spec) return true
      const next = {
        ...spec,
        status: "implementing" as const,
        tickets: spec.tickets.map((item) =>
          item.id === ticket.id
            ? {
                ...item,
                status: "in-progress" as const,
                sessionID: run.sessionID,
                messageID: run.messageID,
                lastRunAt: now(),
                changedFiles: [],
                scopeViolations: [],
                completion: undefined,
              }
            : item,
        ),
      }
      await persistSpec(next)
      return true
    }

    return {
      store,
      activeSpec,
      activeSpecID,
      activeStage,
      activeDocument,
      content,
      projectTree,
      workspaceDirectory: () => sdk().directory,
      serverURL: () => sdk().url,
      setContent: editContent,
      reloadActiveDocument,
      setActiveStage,
      refresh,
      newSpec,
      selectSpec: setActiveSpecID,
      saveDocument,
      acceptDocument,
      generateRequirements,
      generateDesign,
      generateBacklog,
      startTicket,
      markTicketDone,
      updateTicketStatus,
      attachGenerationRun,
      attachTicketRun,
      refreshDraftingDocuments,
      refreshTicketRuns,
      refreshAgentRuns,
    }
  },
})
