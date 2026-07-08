import { ButtonV2 } from "@opencode-ai/ui/v2/button-v2"
import { createMemo, For, Show } from "solid-js"
import { useSpec } from "@/context/spec"
import type { SpecTicket } from "@/context/spec/types"

export function TicketSidebar(props: {
  runningTicket?: string
  backlogAccepted: boolean
  onStart: (ticket: SpecTicket) => void
}) {
  const spec = useSpec()
  const tickets = createMemo(() => spec.activeSpec()?.tickets ?? [])
  const byID = createMemo(() => new Map(tickets().map((ticket) => [ticket.id, ticket])))
  const dependenciesDone = (ticket: SpecTicket) => ticket.dependsOn.every((dep) => byID().get(dep)?.status === "done")

  return (
    <>
      <div class="text-13-medium text-v2-text-text-base mb-2">Tickets</div>
      <For each={tickets()}>
        {(ticket) => (
          <div data-slot="spec-card" class="p-3 mb-2">
            <div class="text-12-medium text-v2-text-text-base">
              {ticket.id}: {ticket.title}
            </div>
            <div class="text-11-regular text-v2-text-text-muted mt-1">Status: {ticket.status}</div>
            <div class="text-11-regular text-v2-text-text-muted">Depends on: {ticket.dependsOn.length ? ticket.dependsOn.join(", ") : "none"}</div>
            <Show when={!dependenciesDone(ticket)}>
              <div data-slot="spec-tag" data-tone="warning" class="mt-2 px-1.5 py-0.5 text-10-regular">
                Blocked by dependencies
              </div>
            </Show>
            <ButtonV2
              class="mt-3"
              size="small"
              variant="contrast"
              disabled={!props.backlogAccepted || !!props.runningTicket || !dependenciesDone(ticket) || ticket.status === "done" || ticket.status === "in-progress"}
              onClick={() => props.onStart(ticket)}
            >
              {ticketActionLabel(ticket, props.runningTicket === ticket.id)}
            </ButtonV2>
          </div>
        )}
      </For>
    </>
  )
}

export function ImplementHub(props: {
  runningTicket?: string
  backlogAccepted: boolean
  onStart: (ticket: SpecTicket) => void
  onAskDone: (ticket: SpecTicket) => void
  onSetStatus: (ticket: SpecTicket, status: SpecTicket["status"]) => void
}) {
  const spec = useSpec()
  const tickets = createMemo(() => spec.activeSpec()?.tickets ?? [])
  const byID = createMemo(() => new Map(tickets().map((ticket) => [ticket.id, ticket])))
  const groups = createMemo(() => {
    const map = new Map<string, SpecTicket[]>()
    for (const ticket of tickets()) {
      const key = ticket.group || "Backlog"
      map.set(key, [...(map.get(key) ?? []), ticket])
    }
    return [...map.entries()].map(([name, items]) => ({ name, items }))
  })
  const dependenciesDone = (ticket: SpecTicket) => ticket.dependsOn.every((dep) => byID().get(dep)?.status === "done")
  const doneCount = createMemo(() => tickets().filter((ticket) => ticket.status === "done").length)

  return (
    <div class="h-full min-h-0 overflow-auto p-4">
      <div class="mb-4 flex items-start justify-between gap-3">
        <div>
          <div class="text-15-medium text-v2-text-text-base">Implementation Hub</div>
          <div class="text-12-regular text-v2-text-text-muted">
            {doneCount()} of {tickets().length} tickets done. Runs are linked to agent diffs and checked against selected ticket scope.
          </div>
        </div>
        <ButtonV2 size="small" variant="ghost-muted" onClick={() => void spec.refreshAgentRuns()}>
          Refresh Runs
        </ButtonV2>
      </div>
      <Show
        when={props.backlogAccepted && tickets().length > 0}
        fallback={<div class="text-13-regular text-v2-text-text-muted">Accept a backlog with tickets before implementation.</div>}
      >
        <div class="mb-4 flex flex-wrap gap-2">
          <For each={tickets()}>
            {(ticket) => (
              <div
                data-slot="spec-tag"
                data-tone={ticketStatusTone(ticket.status)}
                class="px-2 py-1 text-11-regular"
              >
                {ticket.id}
                <Show when={ticket.dependsOn.length > 0}> after {ticket.dependsOn.join(", ")}</Show>
              </div>
            )}
          </For>
        </div>
        <div class="grid gap-4">
          <For each={groups()}>
            {(group) => (
              <section>
                <div class="mb-2 text-13-medium text-v2-text-text-base">{group.name}</div>
                <div class="grid gap-3">
                  <For each={group.items}>
                    {(ticket) => (
                      <section data-slot="spec-card" class="p-4">
                        <div class="flex items-start justify-between gap-3">
                          <div class="min-w-0">
                            <div class="text-13-medium text-v2-text-text-base">
                              {ticket.id}: {ticket.title}
                            </div>
                            <div class="mt-1 text-11-regular text-v2-text-text-muted">
                              Status: {ticket.status} / Depends on: {ticket.dependsOn.length ? ticket.dependsOn.join(", ") : "none"}
                            </div>
                            <Show when={ticket.description}>
                              {(description) => <p class="mt-2 text-12-regular text-v2-text-text-base whitespace-pre-wrap">{description()}</p>}
                            </Show>
                            <TicketRunEvidence ticket={ticket} />
                          </div>
                          <div class="shrink-0 flex flex-wrap justify-end gap-2">
                            <ButtonV2
                              size="small"
                              variant="contrast"
                              disabled={!!props.runningTicket || !dependenciesDone(ticket) || ticket.status === "done" || ticket.status === "in-progress"}
                              onClick={() => props.onStart(ticket)}
                            >
                              {ticketActionLabel(ticket, props.runningTicket === ticket.id)}
                            </ButtonV2>
                            <ButtonV2
                              size="small"
                              variant="ghost-muted"
                              disabled={!!props.runningTicket || ticket.status === "done"}
                              onClick={() => props.onAskDone(ticket)}
                            >
                              Verify
                            </ButtonV2>
                            <ButtonV2
                              size="small"
                              variant="ghost-muted"
                              disabled={!!props.runningTicket || ticket.status === "done"}
                              onClick={() => props.onSetStatus(ticket, "done")}
                            >
                              Mark Done
                            </ButtonV2>
                            <ButtonV2
                              size="small"
                              variant="ghost-muted"
                              disabled={!!props.runningTicket || ticket.status === "blocked" || ticket.status === "done"}
                              onClick={() => props.onSetStatus(ticket, "blocked")}
                            >
                              Block
                            </ButtonV2>
                          </div>
                        </div>
                      </section>
                    )}
                  </For>
                </div>
              </section>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}

function TicketRunEvidence(props: { ticket: SpecTicket }) {
  return (
    <div class="mt-3 grid gap-2">
      <Show when={props.ticket.allowedFiles?.length}>
        <div>
          <div class="text-11-medium text-v2-text-text-muted">Allowed files</div>
          <div class="mt-1 flex flex-wrap gap-1">
            <For each={props.ticket.allowedFiles ?? []}>
              {(file) => (
                <span data-slot="spec-tag" class="px-1.5 py-0.5 text-10-regular">
                  {file}
                </span>
              )}
            </For>
          </div>
        </div>
      </Show>
      <Show when={props.ticket.changedFiles?.length}>
        <div>
          <div class="text-11-medium text-v2-text-text-muted">Changed files</div>
          <div class="mt-1 flex flex-wrap gap-1">
            <For each={props.ticket.changedFiles ?? []}>
              {(file) => (
                <span data-slot="spec-tag" data-tone="success" class="px-1.5 py-0.5 text-10-regular">
                  {file}
                </span>
              )}
            </For>
          </div>
        </div>
      </Show>
      <Show when={props.ticket.scopeViolations?.length}>
        <div data-slot="spec-issue" data-tone="danger" class="px-2 py-1.5 text-11-regular">
          Out-of-scope changes: {props.ticket.scopeViolations?.join(", ")}
        </div>
      </Show>
      <Show when={props.ticket.completion}>
        {(completion) => (
          <div data-slot="spec-issue" class="bg-v2-background-bg-layer-02 px-2 py-1.5 text-11-regular text-v2-text-text-base">
            {completion().detected ? "Auto detection" : "Status note"}: {completion().reason}
          </div>
        )}
      </Show>
    </div>
  )
}

function ticketStatusTone(status: SpecTicket["status"]) {
  if (status === "done") return "success"
  if (status === "in-progress") return "warning"
  if (status === "blocked") return "danger"
  return undefined
}

function ticketActionLabel(ticket: SpecTicket, starting: boolean) {
  if (starting) return "Starting"
  if (ticket.status === "in-progress") return "Running"
  if (ticket.status === "blocked") return "Retry"
  return "Start"
}
