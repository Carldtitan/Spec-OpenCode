import { ButtonV2 } from "@opencode-ai/ui/v2/button-v2"
import { createMemo, createSignal, For, Show } from "solid-js"
import { useFile } from "@/context/file"
import { useSpec } from "@/context/spec"
import type { SpecValidationIssue } from "@/context/spec/types"
import { showToast } from "@/utils/toast"
import type { RunAgentPrompt } from "./panel-types"
import { applyClarifyingAnswers, extractOpenQuestions, validateSpecMarkdown } from "./spec-actions"

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "Request failed"
}

export function DocumentWorkspace(props: {
  canGenerateDesign: boolean
  canGenerateBacklog: boolean
  onRunAgentPrompt: RunAgentPrompt
  onOpenDocument?: (path: REDACTED => void
}) {
  const spec = useSpec()
  const file = useFile()
  const [answers, setAnswers] = createSignal<Record<string, string>>({})
  const stage = createMemo(() => spec.activeStage())
  const doc = spec.activeDocument
  const active = spec.activeSpec
  const docStatus = createMemo(() => doc()?.status ?? "not-started")
  const documentText = createMemo(() => {
    const path = doc()?.path
    const specText = spec.content()
    if (!path) return specText
    const state = file.get(path)
    const buffer = file.buffer(path)
    if (state?.loaded || file.dirty(path) || buffer.trim()) return buffer
    return specText
  })
  const validation = createMemo(() => {
    const current = active()
    if (!current || !doc()) return []
    return validateSpecMarkdown({ stage: stage(), source: current.source, markdown: documentText() })
  })
  const errors = createMemo(() => validation().filter((issue) => issue.level === "error"))
  const warnings = createMemo(() => validation().filter((issue) => issue.level === "warning"))
  const questions = createMemo(() => extractOpenQuestions(documentText()))
  const canOpenDocument = createMemo(() => !!doc()?.path && !!props.onOpenDocument)
  const openDocument = () => {
    const path = doc()?.path
    if (!path || !props.onOpenDocument) return
    props.onOpenDocument(path)
  }

  const runRequirements = async () => {
    try {
      const prompt = await spec.generateRequirements()
      if (!prompt) return
      const result = await props.onRunAgentPrompt(prompt)
      await spec.attachGenerationRun({ stage: "requirements", result })
    } catch (error) {
      showToast({ variant: "error", title: "Failed to run requirements agent", description: errorMessage(error) })
    }
  }

  const runDesign = async () => {
    try {
      const prompt = await spec.generateDesign()
      if (!prompt) return
      const result = await props.onRunAgentPrompt(prompt)
      await spec.attachGenerationRun({ stage: "design", result })
    } catch (error) {
      showToast({ variant: "error", title: "Failed to run design agent", description: errorMessage(error) })
    }
  }

  const runBacklog = async () => {
    try {
      const prompt = await spec.generateBacklog()
      if (!prompt) return
      const result = await props.onRunAgentPrompt(prompt)
      await spec.attachGenerationRun({ stage: "backlog", result })
    } catch (error) {
      showToast({ variant: "error", title: "Failed to run backlog agent", description: errorMessage(error) })
    }
  }

  const applyAnswers = () => {
    const current = documentText()
    const next = applyClarifyingAnswers(current, answers())
    if (next === current) return
    setAnswers({})
    const path = doc()?.path
    if (path) file.setBuffer(path, next)
    spec.setContent(next)
  }

  return (
    <div class="h-full min-h-0 overflow-auto p-3 flex flex-col gap-3">
      <div data-slot="spec-section-header" class="shrink-0 rounded-[8px] border p-3 flex flex-col gap-3">
        <div class="min-w-0">
          <div class="text-13-medium text-v2-text-text-base capitalize">{stage()}</div>
          <div class="mt-1 text-11-regular text-v2-text-text-muted break-all">
            {doc()?.path ?? "No document yet"} / {docStatus()}
            <Show when={doc()?.statusMessage}> / {doc()?.statusMessage}</Show>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <ButtonV2 size="small" variant="neutral" disabled={!canOpenDocument()} onClick={openDocument}>
            Open in editor
          </ButtonV2>
          <ButtonV2 size="small" variant="ghost-muted" disabled={!doc()} onClick={() => void spec.reloadActiveDocument()}>
            Reload
          </ButtonV2>
          <Show when={stage() === "requirements" && active()?.source === "generated-requirements"}>
            <ButtonV2 size="small" variant="contrast" disabled={!doc() || docStatus() === "drafting"} onClick={() => void runRequirements()}>
              {docStatus() === "not-started" ? "Generate Requirements" : "Regenerate"}
            </ButtonV2>
          </Show>
          <Show when={stage() === "design"}>
            <ButtonV2 size="small" variant="contrast" disabled={!props.canGenerateDesign || docStatus() === "drafting"} onClick={() => void runDesign()}>
              {doc() ? "Regenerate Design" : "Generate Design"}
            </ButtonV2>
          </Show>
          <Show when={stage() === "backlog"}>
            <ButtonV2 size="small" variant="contrast" disabled={!props.canGenerateBacklog || docStatus() === "drafting"} onClick={() => void runBacklog()}>
              {doc() ? "Regenerate Backlog" : "Generate Backlog"}
            </ButtonV2>
          </Show>
          <ButtonV2 size="small" variant="ghost-muted" disabled={!doc() || docStatus() === "drafting" || spec.store.saving} onClick={() => void spec.saveDocument()}>
            Save
          </ButtonV2>
          <ButtonV2
            size="small"
            variant="contrast"
            disabled={!doc() || docStatus() === "drafting" || spec.store.saving || errors().length > 0}
            onClick={() => void spec.acceptDocument()}
          >
            Accept
          </ButtonV2>
        </div>
        <Show when={!props.onOpenDocument && doc()?.path}>
          <div class="text-11-regular text-v2-text-text-muted">
            This draft screen can create specs. Open the promoted session to edit spec files in the center editor.
          </div>
        </Show>
      </div>
      <Show
        when={doc()}
        fallback={
          <div data-slot="spec-card" class="p-3 text-12-regular text-v2-text-text-muted">
            {stage() === "design" ? "Accept requirements or PRD before generating design." : "Accept design before generating backlog."}
          </div>
        }
      >
        {(currentDoc) => (
          <Show
            when={docStatus() !== "drafting"}
            fallback={
              <div data-slot="spec-card" class="flex flex-col gap-3 p-3">
                <div class="text-14-medium text-v2-text-text-base">Agent is drafting {stage()}</div>
                <div class="text-12-regular text-v2-text-text-muted max-w-md">{currentDoc().statusMessage ?? "Queued with the agent"}</div>
                <Show when={currentDoc().streamPreview}>
                  {(preview) => (
                    <pre
                      data-slot="spec-card"
                      class="w-full max-w-3xl max-h-64 overflow-auto text-left p-3 text-11-regular whitespace-pre-wrap font-mono"
                    >
                      {preview()}
                    </pre>
                  )}
                </Show>
                <ButtonV2 size="small" variant="ghost-muted" onClick={() => void spec.refreshAgentRuns()}>
                  Check now
                </ButtonV2>
              </div>
            }
          >
            <div class="flex flex-col gap-3">
              <ValidationPanel errors={errors()} warnings={warnings()} />
              <Show when={questions().length > 0}>
                <div data-slot="spec-card" class="p-3">
                  <div class="text-13-medium text-v2-text-text-base">Open Questions</div>
                  <div class="mt-2 flex flex-col gap-3">
                    <For each={questions()}>
                      {(question) => (
                        <label class="flex flex-col gap-1">
                          <span class="text-11-regular text-v2-text-text-base">{question}</span>
                          <textarea
                            data-slot="spec-textarea"
                            class="min-h-20 resize-y rounded-[6px] px-2 py-1.5 text-12-regular"
                            value={answers()[question] ?? ""}
                            onInput={(event) => {
                              setAnswers((current) => ({ ...current, [question]: event.currentTarget.value }))
                            }}
                          />
                        </label>
                      )}
                    </For>
                    <ButtonV2 size="small" variant="ghost-muted" onClick={applyAnswers}>
                      Apply Answers
                    </ButtonV2>
                  </div>
                </div>
              </Show>
              <div data-slot="spec-card" class="p-3">
                <div class="text-13-medium text-v2-text-text-base">Document</div>
                <div class="mt-1 text-12-regular text-v2-text-text-muted">
                  Edit this markdown in the center editor. Use Save here after file edits are saved to refresh validation and metadata.
                </div>
              </div>
            </div>
          </Show>
        )}
      </Show>
    </div>
  )
}

function ValidationPanel(props: { errors: SpecValidationIssue[]; warnings: SpecValidationIssue[] }) {
  return (
    <div data-slot="spec-card" class="p-3">
      <div class="text-13-medium text-v2-text-text-base">Validation</div>
      <Show
        when={props.errors.length || props.warnings.length}
        fallback={<div class="mt-2 text-12-regular text-v2-text-text-muted">No validation issues.</div>}
      >
        <div class="mt-2 flex flex-col gap-2">
          <For each={props.errors}>
            {(issue) => <IssueLine tone="error" label={issue.section} message={issue.message} />}
          </For>
          <For each={props.warnings}>
            {(issue) => <IssueLine tone="warning" label={issue.section} message={issue.message} />}
          </For>
        </div>
      </Show>
    </div>
  )
}

function IssueLine(props: { tone: "error" | "warning"; label?: string; message: string }) {
  return (
    <div
      data-slot="spec-issue"
      data-tone={props.tone === "error" ? "danger" : "warning"}
      class="px-2 py-1.5 text-11-regular"
    >
      <Show when={props.label}>
        {(label) => <span class="font-medium">{label()}: </span>}
      </Show>
      {props.message}
    </div>
  )
}
