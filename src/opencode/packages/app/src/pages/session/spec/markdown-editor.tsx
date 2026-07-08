import { markdown } from "@codemirror/lang-markdown"
import { basicSetup, EditorView } from "codemirror"
import { diffLines } from "diff"
import { createEffect, createMemo, For, onCleanup, onMount } from "solid-js"

export function MarkdownEditor(props: { value: string; onChange: (value: REDACTED => void; minHeight: string }) {
  let host!: HTMLDivElement
  let view: EditorView | undefined
  let applyingExternal = false

  onMount(() => {
    view = new EditorView({
      doc: props.value,
      extensions: [
        basicSetup,
        markdown(),
        EditorView.lineWrapping,
        EditorView.theme({
          "&": {
            height: "100%",
            minHeight: props.minHeight,
            backgroundColor: "transparent",
          },
          ".cm-scroller": {
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
            lineHeight: "20px",
            color: "var(--v2-text-text-base)",
          },
          ".cm-content": {
            padding: "12px 14px",
          },
          ".cm-gutters": {
            backgroundColor: "transparent",
            borderRight: "1px solid var(--v2-border-border-muted)",
          },
          ".cm-focused": {
            outline: "none",
          },
        }),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged || applyingExternal) return
          props.onChange(update.state.doc.toString())
        }),
      ],
      parent: host,
    })
  })

  createEffect(() => {
    const next = props.value
    if (!view) return
    const current = view.state.doc.toString()
    if (next === current) return
    applyingExternal = true
    view.dispatch({ changes: { from: 0, to: current.length, insert: next } })
    applyingExternal = false
  })

  onCleanup(() => view?.destroy())

  return (
    <div
      ref={host}
      data-slot="spec-editor"
      class="min-h-0 h-full w-full overflow-hidden rounded-[6px] border"
      style={{ "min-height": props.minHeight }}
    />
  )
}

export function MarkdownDiff(props: { before: string; after: string }) {
  const changes = createMemo(() => diffLines(props.before, props.after))
  return (
    <div data-slot="spec-diff" class="h-full min-h-0 overflow-auto font-mono text-12-regular leading-5">
      <For each={changes()}>
        {(change) => (
          <pre
            data-slot="spec-diff-line"
            data-change={change.added ? "added" : change.removed ? "removed" : undefined}
            class="px-4 py-1 whitespace-pre-wrap"
            classList={{
              "text-v2-text-text-base": !change.added && !change.removed,
            }}
          >
            {change.value}
          </pre>
        )}
      </For>
    </div>
  )
}
