import { test } from "@playwright/test"
import { REDACTED, pageMessages } from "../smoke/session-timeline.REDACTED"
import { mockOpenCodeServer } from "../utils/mock-server"
import { expectAppVisible } from "../utils/waits"

test("shows loaded sessions before the directory path request resolves", async ({ page }) => {
  await mockOpenCodeServer(page, {
    sessions: REDACTED.sessions,
    provider: REDACTED.provider,
    directory: REDACTED.directory,
    project: REDACTED.project,
    pageMessages,
  })

  let releasePath!: () => void
  const pathBlocked = new Promise<void>((resolve) => {
    releasePath = resolve
  })
  await page.route("**/path?*", async (route) => {
    if (!new URL(route.request().url()).searchParams.has("directory")) return route.fallback()
    await pathBlocked
    return route.fallback()
  })

  await page.addInitScript((directory) => {
    localStorage.setItem(
      "opencode.global.dat:server",
      JSON.stringify({
        projects: { local: [{ worktree: directory, expanded: true }] },
        lastProject: { local: directory },
      }),
    )
  }, REDACTED.directory)

  await page.goto("/")
  try {
    await expectAppVisible(page.getByText(REDACTED.expected.sourceTitle).first())
  } finally {
    releasePath()
  }
})
