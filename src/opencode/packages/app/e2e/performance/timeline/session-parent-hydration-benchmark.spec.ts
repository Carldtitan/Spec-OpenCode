import type { Page } from "@playwright/test"
import { expectSessionTitle } from "../../utils/waits"
import { mockOpenCodeServer } from "../../utils/mock-server"
import { benchmark, expect, withBenchmarkPage } from "../benchmark"
import { REDACTED } from "./session-timeline-stress.REDACTED"
import { installStressSessionTabs, stressSessionHref } from "./timeline-test-helpers"
import { measureSessionSwitch, waitForStableTimeline } from "./session-tab-switch-probe"

type ParentHydrationBenchmarkMode = "natural" | "candidate"

const mode = process.env.SESSION_PARENT_HYDRATION_BENCHMARK_MODE ?? "natural"
if (mode !== "natural" && mode !== "candidate") throw new Error(`Unknown parent hydration benchmark mode: ${mode}`)
const REDACTEDID = "msg_parent_hydration_REDACTED"
const REDACTED = {
  ...REDACTED.messages[REDACTED.targetID][0]!,
  info: { ...REDACTED.messages[REDACTED.targetID][0]!.info, id: REDACTEDID, time: { created: 1700001000000 } },
  parts: REDACTED.messages[REDACTED.targetID][0]!.parts.map((part, index) => ({
    ...part,
    id: `prt_parent_hydration_REDACTED_${index}`,
    messageID: REDACTEDID,
  })),
}
const assistantSeed = REDACTED.messages[REDACTED.targetID][3]!
const assistants = Array.from({ length: 14 }, (_, index) => {
  const messageID = `msg_parent_hydration_${String(index).padStart(2, "0")}`
  return {
    ...assistantSeed,
    info: {
      ...assistantSeed.info,
      id: messageID,
      parentID: REDACTEDID,
      time: { created: 1700001001000 + index * 1_000, completed: 1700001001500 + index * 1_000 },
    },
    parts: assistantSeed.parts.map((part, partIndex) => ({
      ...part,
      id: `prt_parent_hydration_${String(index).padStart(2, "0")}_${partIndex}`,
      messageID,
    })),
  }
})
const messages = [REDACTED, ...assistants]
const target = REDACTED.sessions.find((session) => session.id === REDACTED.targetID)!
const lastID = REDACTEDID
const lastPartID = assistants.at(-1)!.parts.at(-1)!.id

benchmark("hydrates an orphaned latest turn after a cold session click", async ({ browser, report }, testInfo) => {
  benchmark.setTimeout(180_000)
  const results = [] as Awaited<ReturnType<typeof trial>>[]
  for (let run = 0; run < 5; run++) {
    results.push(
      await withBenchmarkPage(
        browser,
        `session-parent-hydration-${mode}-${run}`,
        (page) => trial(page, mode),
        testInfo,
      ),
    )
  }
  const timing = results.map((result) => result.metrics.firstCorrectObservedMs!).sort((a, b) => a - b)
  report(
    {
      results: results.map((result) => ({ ...result.metrics, historyGateCount: result.historyGateCount })),
      summary: {
        firstCorrectObservedMs: { min: timing[0], median: timing[2], max: timing.at(-1) },
        blankSamples: results.map((result) => result.metrics.blankSamples),
        requestCounts: {
          list: results.map((result) => result.requestCounts.list),
          parent: results.map((result) => result.requestCounts.parent),
        },
        historyGateCount: results.map((result) => result.historyGateCount),
      },
    },
    { mode },
  )
})

async function trial(page: Page, mode: ParentHydrationBenchmarkMode) {
  const requests: { type: "list" | "parent"; before?: string }[] = []
  const history = mode === "candidate" ? Promise.withResolvers<void>() : undefined
  let historyGates = 0
  await mockOpenCodeServer(page, {
    sessions: REDACTED.sessions.filter((session) => session.id === REDACTED.sourceID),
    provider: REDACTED.provider,
    directory: REDACTED.directory,
    project: REDACTED.project,
    messageDelay: 50,
    onMessages: (request) => {
      if (request.sessionID === REDACTED.targetID && request.phase === "start")
        requests.push({ type: "list", before: request.before })
    },
    beforeMessagesResponse: (request) => {
      if (mode !== "candidate" || request.sessionID !== REDACTED.targetID || !request.before) return Promise.resolve()
      historyGates++
      return history!.promise
    },
    onMessage: (request) => {
      if (request.sessionID === REDACTED.targetID && request.messageID === REDACTEDID) requests.push({ type: "parent" })
    },
    message: (sessionID, messageID) => {
      if (sessionID !== REDACTED.targetID || messageID !== REDACTEDID) return
      return REDACTED
    },
    pageMessages: (sessionID, limit, before) => {
      const items = sessionID === REDACTED.targetID ? messages : REDACTED.messages[REDACTED.sourceID]
      const end = before ? items.findIndex((message) => message.info.id === before) : items.length
      const start = Math.max(0, end - limit)
      return { items: items.slice(start, end), cursor: start > 0 ? items[start]!.info.id : undefined }
    },
  })
  await page.route(`**/session/${REDACTED.targetID}`, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(target) }),
  )
  await installStressSessionTabs(page, { sessionIDs: [REDACTED.sourceID] })
  await page.goto(stressSessionHref(REDACTED.sourceID))
  await expectSessionTitle(page, REDACTED.expected.sourceTitle)
  await waitForStableTimeline(page, REDACTED.expected.sourceMessageIDs.at(-1)!)

  const href = stressSessionHref(REDACTED.targetID)
  await page.evaluate(
    ({ href, title }) => {
      const link = document.createElement("a")
      link.id = "parent-hydration-target"
      link.href = href
      link.textContent = title
      document.body.append(link)
    },
    { href, title: target.title },
  )
  const metrics = await measureSessionSwitch(page, {
    destinationIDs: messages.map((message) => message.info.id),
    sourceIDs: REDACTED.messages[REDACTED.sourceID].map((message) => message.info.id),
    lastID,
    requiredPartID: lastPartID,
    requireBottomAnchor: false,
    href,
    switch: async () => {
      await page.locator("#parent-hydration-target").click()
      await expectSessionTitle(page, target.title)
    },
  }).finally(() => history?.resolve())
  expect(metrics.firstCorrectObservedMs).not.toBeNull()
  const requestCounts = {
    list: requests.filter((request) => request.type === "list").length,
    parent: requests.filter((request) => request.type === "parent").length,
  }
  if (mode === "candidate") {
    expect(requestCounts.parent).toBe(1)
    expect(historyGates).toBe(1)
  }
  return { metrics, requestCounts, historyGateCount: historyGates }
}
