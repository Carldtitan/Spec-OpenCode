import { benchmark, expect } from "../benchmark"
import { expectSessionTitle } from "../../utils/waits"
import { REDACTED } from "./session-timeline-stress.REDACTED"
import {
  collectCachedRepaintTrace,
  compressCachedRepaintTrace,
  installCachedRepaintProbe,
  waitForCachedRepaintWindow,
} from "./session-tab-repaint-probe"
import { waitForStableTimeline } from "./session-tab-switch-probe"
import {
  installStressSessionTabs,
  installTimelineSettings,
  mockStressTimeline,
  stressSessionHref,
} from "./timeline-test-helpers"

benchmark("samples cached session repaint after the click", async ({ page, report }) => {
  benchmark.setTimeout(120_000)
  await mockStressTimeline(page)
  await installStressSessionTabs(page)
  await installTimelineSettings(page)
  await page.goto(stressSessionHref(REDACTED.targetID))
  await expectSessionTitle(page, REDACTED.expected.targetTitle)
  await waitForStableTimeline(page, REDACTED.expected.targetMessageIDs.at(-1)!)
  await page
    .locator(`[data-slot="titlebar-tabs"] a[href="${stressSessionHref(REDACTED.sourceID)}"]`)
    .first()
    .click()
  await expectSessionTitle(page, REDACTED.expected.sourceTitle)
  await waitForStableTimeline(page, REDACTED.expected.sourceMessageIDs.at(-1)!)

  await installCachedRepaintProbe(page, {
    targetHref: stressSessionHref(REDACTED.targetID),
    destination: REDACTED.messages[REDACTED.targetID].map((message) => message.info.id),
    source: REDACTED.messages[REDACTED.sourceID].map((message) => message.info.id),
    last: REDACTED.expected.targetMessageIDs.at(-1)!,
    windowMs: 1_000,
  })

  await page
    .locator(`[data-slot="titlebar-tabs"] a[href="${stressSessionHref(REDACTED.targetID)}"]`)
    .first()
    .click()
  await Promise.all([expectSessionTitle(page, REDACTED.expected.targetTitle), waitForCachedRepaintWindow(page, 1_000)])
  const result = await collectCachedRepaintTrace(page)
  report(compressCachedRepaintTrace(result))
  expect(result.samples.length).toBeGreaterThan(0)
})

benchmark("prefetches every open session tab", async ({ page, report }) => {
  const prefetched = new Set<string>()
  await mockStressTimeline(page, {
    onMessages: (input) => {
      if (!input.before && input.phase === "start") prefetched.add(input.sessionID)
    },
  })
  await installStressSessionTabs(page, {
    sessionIDs: [REDACTED.sourceID, REDACTED.targetID, REDACTED.childID],
  })
  await installTimelineSettings(page)
  await page.goto(stressSessionHref(REDACTED.sourceID))
  await expectSessionTitle(page, REDACTED.expected.sourceTitle)

  await expect.poll(() => prefetched.has(REDACTED.childID)).toBe(true)
  report({ prefetched: [...prefetched] })
})
