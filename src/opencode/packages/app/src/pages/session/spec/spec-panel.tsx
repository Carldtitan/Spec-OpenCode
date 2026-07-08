import { ButtonV2 } from "@opencode-ai/ui/v2/button-v2"
import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js"
import { useSpec } from "@/context/spec"
import type { Spec, SpecStageName, SpecStageStatus, SpecTicket } from "@/context/spec/types"
import { DocumentWorkspace } from "./document-workspace"
import { ImplementHub } from "./implement-hub"
import { MarkdownEditor } from "./markdown-editor"
import type { RunAgentPrompt } from "./panel-types"
import { showToast } from "@/utils/toast"
import "./spec-panel.css"

type Props = {
  onRunAgentPrompt: RunAgentPrompt
  onOpenDocument?: (path: REDACTED => void
}

type SpecPanelView = SpecStageName | "implement"

const stages: Array<{ id: SpecPanelView; label: string }> = [
  { id: "requirements", label: "Requirements/PRD" },
  { id: "design", label: "Design" },
  { id: "backlog", label: "Backlog" },
  { id: "implement", label: "Implement" },
]

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "Request failed"
}

export function SpecPanel(props: Props) {
  const spec = useSpec()
  const [view, setView] = createSignal<SpecPanelView>("requirements")
  const [creating, setCreating] = createSignal(false)
  const [source, setSource] = createSignal<"prd" | "generated-requirements">("generated-requirements")
  const [title, setTitle] = createSignal("")
  const [prompt, setPrompt] = createSignal("")
  const [prd, setPrd] = createSignal("")
  const [runningTicket, setRunningTicket] = createSignal<string>()

  const active = spec.activeSpec
  const selectedView = createMemo(() => view())
  const requirementsAccepted = createMemo(() => {
    const current = active()
    if (!current) return false
    return (current.documents.prd ?? current.documents.requirements)?.status === "accepted"
  })
  const designAccepted = createMemo(() => active()?.documents.design?.status === "accepted")
  const backlogAccepted = createMemo(() => active()?.documents.backlog?.status === "accepted")

  let lastOpenedDocument = ""
  createEffect(() => {
    const path = spec.activeDocument()?.path
    if (!path || !props.onOpenDocument || path === lastOpenedDocument) return
    lastOpenedDocument = path
    props.onOpenDocument(path)
  })

  createEffect(() => {
    const specs = spec.store.specs
    const current = spec.activeSpecID()
    if (specs.length === 0) return
    if (current && specs.some((item) => item.id === current)) return
    spec.selectSpec(specs[0].id)
  })

  const create = () => {
    let createdSpecID: string | undefined
    void (async () => {
      if (source() === "prd") {
        const created = await spec.newSpec({ title: title(), source: "prd", prd: prd() })
        createdSpecID = created?.id
        if (created) setCreating(false)
        return
      }
      const created = await spec.newSpec({ title: title(), source: "generated-requirements", prompt: prompt(), projectTree: spec.projectTree() })
      if (created) {
        createdSpecID = created.id
        setCreating(false)
        const agentPrompt = await spec.generateRequirements(created)
        if (!agentPrompt) {
          await spec.attachGenerationRun({ specID: created.id, stage: "requirements", result: false })
          return
        }
        const result = await props.onRunAgentPrompt(agentPrompt)
        await spec.attachGenerationRun({ specID: created.id, stage: "requirements", result })
      }
    })().catch((error) =>
      showToast({
        variant: "error",
        title: createdSpecID ? "Spec created, but generation hit an app error" : "Failed to create spec",
        description: errorMessage(error),
      }),
    )
  }

  const startTicket = (ticket: SpecTicket) => {
    setRunningTicket(ticket.id)
    void (async () => {
      try {
        const implementationPrompt = await spec.startTicket(ticket)
        if (!implementationPrompt) return
        const result = await props.onRunAgentPrompt(implementationPrompt, { revealChat: true })
        await spec.attachTicketRun(ticket, result)
      } catch (error) {
        showToast({
          variant: "error",
          title: "Failed to start ticket",
          description: errorMessage(error),
        })
      } finally {
        setRunningTicket(undefined)
      }
    })()
  }

  const askAgentToMarkDone = (ticket: SpecTicket) => {
    setRunningTicket(ticket.id)
    void (async () => {
      try {
        const prompt = await spec.markTicketDone(ticket)
        if (prompt) await props.onRunAgentPrompt(prompt, { revealChat: true })
      } catch (error) {
        showToast({
          variant: "error",
          title: "Failed to verify ticket",
          description: errorMessage(error),
        })
      } finally {
        setRunningTicket(undefined)
      }
    })()
  }

  const stageStatus = (current: Spec, stage: SpecPanelView): SpecStageStatus | "ready" => {
    if (stage === "implement") return current.documents.backlog?.status === "accepted" ? "ready" : "not-started"
    if (stage === "requirements") return (current.documents.prd ?? current.documents.requirements)?.status ?? "not-started"
    return current.documents[stage]?.status ?? "not-started"
  }

  return (
    <div data-component="spec-panel" class="h-full min-h-0 flex">
      <SpecList
        activeID={spec.activeSpecID()}
        specs={spec.store.specs}
        loading={spec.store.loading}
        error={spec.store.error}
        workspace={spec.workspaceDirectory()}
        onSelect={spec.selectSpec}
        onCreate={() => setCreating(true)}
      />

      <main class="flex-1 min-w-0 min-h-0 flex flex-col">
        <Show
          when={active()}
          fallback={
            <div class="h-full overflow-auto p-4">
              <div data-slot="spec-card" class="w-full max-w-md p-5 flex flex-col gap-4">
                <div>
                  <div class="text-15-medium text-v2-text-text-base">
                    {spec.store.error
                      ? "Spec server unavailable"
                      : spec.store.loading
                        ? "Loading specs..."
                        : "No specs in this workspace"}
                  </div>
                  <div class="mt-1 text-12-regular text-v2-text-text-muted">
                    {spec.store.error ??
                      (spec.store.loading
                        ? "Checking the active workspace for spec files."
                        : "Create a spec to plan requirements, design, backlog, and implementation tickets.")}
                  </div>
                  <div class="mt-2 text-11-regular text-v2-text-text-faint break-all">{spec.workspaceDirectory()}</div>
                </div>
                <ButtonV2 size="normal" variant="contrast" icon="plus" class="self-start" onClick={() => setCreating(true)}>
                  New Spec
                </ButtonV2>
              </div>
            </div>
          }
        >
          {(current) => (
            <>
              <div data-slot="spec-panel-header" class="shrink-0 border-b">
                <div class="px-4 pt-3 pb-2 flex items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="text-15-medium text-v2-text-text-base truncate">{current().title}</div>
                    <div class="text-11-regular text-v2-text-text-muted truncate">.opencode/specs/{current().id}</div>
                  </div>
                  <ButtonV2 size="small" variant="ghost-muted" onClick={() => void spec.refresh()}>
                    Refresh
                  </ButtonV2>
                </div>
                <div class="px-3 pb-3 flex gap-1 overflow-x-auto">
                  <For each={stages}>
                    {(stage) => (
                      <button
                        type="button"
                        data-slot="spec-stage-tab"
                        data-active={stage.id === selectedView()}
                        class="px-3 py-1.5 text-12-medium whitespace-nowrap"
                        onClick={() => {
                          setView(stage.id)
                          if (stage.id !== "implement") spec.setActiveStage(stage.id)
                        }}
                      >
                        <span>{stage.label}</span>
                        <span class="ml-2 text-10-regular text-v2-text-text-faint">{stageStatus(current(), stage.id)}</span>
                      </button>
                    )}
                  </For>
                </div>
              </div>

              <div class="flex-1 min-h-0 overflow-hidden">
                <Switch>
                  <Match when={selectedView() === "requirements" || selectedView() === "design" || selectedView() === "backlog"}>
                    <DocumentWorkspace
                      canGenerateDesign={requirementsAccepted()}
                      canGenerateBacklog={designAccepted()}
                      onRunAgentPrompt={props.onRunAgentPrompt}
                      onOpenDocument={props.onOpenDocument}
                    />
                  </Match>
                  <Match when={selectedView() === "implement"}>
                    <ImplementHub
                      runningTicket={runningTicket()}
                      backlogAccepted={backlogAccepted()}
                      onStart={startTicket}
                      onAskDone={askAgentToMarkDone}
                      onSetStatus={(ticket, status) => void spec.updateTicketStatus(ticket, status)}
                    />
                  </Match>
                </Switch>
              </div>
            </>
          )}
        </Show>
      </main>

      <Show when={creating()}>
        <NewSpecDialog
          title={title()}
          source={source()}
          prompt={prompt()}
          prd={prd()}
          saving={spec.store.saving}
          onClose={() => setCreating(false)}
          onCreate={create}
          onTitle={setTitle}
          onSource={setSource}
          onPrompt={setPrompt}
          onPrd={setPrd}
        />
      </Show>

      <Show when={spec.store.error}>
        {(error) => (
          <div
            data-slot="spec-issue"
            data-tone="danger"
            class="absolute bottom-4 right-4 max-w-md px-3 py-2 text-12-regular shadow-[var(--v2-elevation-floating)]"
          >
            {error()}
          </div>
        )}
      </Show>
    </div>
  )
}

function SpecList(props: {
  activeID?: string
  specs: Spec[]
  loading: boolean
  error?: string
  workspace: string
  onSelect: (id: REDACTED => void
  onCreate: () => void
}) {
  return (
    <aside data-slot="spec-sidebar" class="w-48 shrink-0 border-r border-v2-border-border-muted flex flex-col min-h-0">
      <div data-slot="spec-sidebar-header" class="h-12 px-3 flex items-center justify-between border-b">
        <div class="text-13-medium text-v2-text-text-base">Specs</div>
        <ButtonV2 size="small" variant="neutral" icon="plus" onClick={props.onCreate}>
          New Spec
        </ButtonV2>
      </div>
      <div class="flex-1 min-h-0 overflow-auto p-2">
        <Show
          when={props.specs.length > 0}
          fallback={
            <div class="p-3 text-12-regular text-v2-text-text-muted">
              <div>{props.error ? "Server unavailable" : props.loading ? "Loading specs..." : "No specs in this workspace"}</div>
              <div class="mt-2 break-all text-11-regular text-v2-text-text-faint">{props.workspace}</div>
            </div>
          }
        >
          <For each={props.specs}>
            {(item) => (
              <button
                type="button"
                data-slot="spec-list-item"
                data-active={props.activeID === item.id}
                class="w-full text-left px-3 py-2"
                onClick={() => props.onSelect(item.id)}
              >
                <div class="text-13-medium truncate">{item.title}</div>
                <div class="text-11-regular text-v2-text-text-faint truncate">{item.status}</div>
              </button>
            )}
          </For>
        </Show>
      </div>
    </aside>
  )
}

function NewSpecDialog(props: {
  title: string
  source: "prd" | "generated-requirements"
  prompt: string
  prd: string
  saving: boolean
  onClose: () => void
  onCreate: () => void
  onTitle: (value: REDACTED => void
  onSource: (value: "prd" | "generated-requirements") => void
  onPrompt: (value: REDACTED => void
  onPrd: (value: REDACTED => void
}) {
  return (
    <div data-slot="spec-dialog-scrim" class="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div data-slot="spec-dialog" class="w-full max-w-xl max-h-[calc(100dvh-64px)] overflow-auto rounded-[10px]">
        <div class="px-4 py-3 border-b border-v2-border-border-muted flex items-center justify-between gap-3">
          <div>
            <div class="text-14-medium text-v2-text-text-base">New Spec</div>
            <div class="text-12-regular text-v2-text-text-muted">Create a planning workflow for this workspace.</div>
          </div>
          <ButtonV2 size="small" variant="ghost-muted" onClick={props.onClose}>
            Close
          </ButtonV2>
        </div>
        <div class="p-4 flex flex-col gap-4">
          <label class="flex flex-col gap-1">
            <span class="text-12-medium text-v2-text-text-muted">Title</span>
            <input
              data-slot="spec-input"
              class="h-8 rounded-[6px] px-3 text-13-regular"
              value={props.title}
              onInput={(event) => props.onTitle(event.currentTarget.value)}
            />
          </label>
          <div class="inline-flex w-fit gap-1 rounded-[8px] border border-v2-border-border-muted bg-v2-background-bg-layer-01 p-1">
            <button
              type="button"
              data-slot="spec-source-tab"
              data-active={props.source === "generated-requirements"}
              class="h-7 px-3 text-12-medium"
              onClick={() => props.onSource("generated-requirements")}
            >
              Generate requirements
            </button>
            <button
              type="button"
              data-slot="spec-source-tab"
              data-active={props.source === "prd"}
              class="h-7 px-3 text-12-medium"
              onClick={() => props.onSource("prd")}
            >
              Paste PRD
            </button>
          </div>
          <Show
            when={props.source === "prd"}
            fallback={
              <label class="flex flex-col gap-1">
                <span class="text-12-medium text-v2-text-text-muted">Prompt</span>
                <MarkdownEditor value={props.prompt} onChange={props.onPrompt} minHeight="168px" />
              </label>
            }
          >
            <label class="flex flex-col gap-1">
              <span class="text-12-medium text-v2-text-text-muted">PRD</span>
              <MarkdownEditor value={props.prd} onChange={props.onPrd} minHeight="248px" />
            </label>
          </Show>
          <div class="flex justify-end gap-2">
            <ButtonV2 size="normal" variant="ghost-muted" onClick={props.onClose}>
              Cancel
            </ButtonV2>
            <ButtonV2 size="normal" variant="contrast" disabled={props.saving || !props.title.trim()} onClick={props.onCreate}>
              Create
            </ButtonV2>
          </div>
        </div>
      </div>
    </div>
  )
}
