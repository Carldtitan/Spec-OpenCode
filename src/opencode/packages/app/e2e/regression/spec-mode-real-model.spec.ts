import { expect, test } from "@playwright/test"

test.describe("spec mode real model workflow", () => {
  test.skip(
    process.env.OPENCODE_SPEC_MODE_REAL_MODEL_E2E !== "1",
    "Set OPENCODE_SPEC_MODE_REAL_MODEL_E2E=1 with a running/configured OpenCode server and model to spend real model calls.",
  )

  test.setTimeout(900_000)

  test("creates a spec, captures generated docs, accepts them, and executes a ticket", async ({ page }) => {
    await page.goto("/")

    await page.getByRole("button", { name: "Spec" }).click()
    await page.getByRole("button", { name: "New Spec" }).click()
    await page.getByLabel("Title").fill(`Spec Mode E2E ${Date.now()}`)
    await page.locator(".cm-content").first().click()
    await page.keyboard.insertText(
      "Add a tiny visible spec-mode smoke marker to the app. Keep the implementation to one obvious file and include a test or typecheck verification.",
    )
    await page.getByRole("button", { name: "Create" }).click()

    await expect(page.getByText(/Agent is drafting requirements/i)).toBeVisible()
    await expect(page.getByRole("button", { name: "Accept" })).toBeEnabled({ timeout: 240_000 })
    await page.getByRole("button", { name: "Accept" }).click()

    await page.getByRole("button", { name: /Design/i }).click()
    await page.getByRole("button", { name: /Generate Design/i }).click()
    await expect(page.getByText(/Agent is drafting design/i)).toBeVisible()
    await expect(page.getByRole("button", { name: "Accept" })).toBeEnabled({ timeout: 240_000 })
    await page.getByRole("button", { name: "Accept" }).click()

    await page.getByRole("button", { name: /Backlog/i }).click()
    await page.getByRole("button", { name: /Generate Backlog/i }).click()
    await expect(page.getByText(/Agent is drafting backlog/i)).toBeVisible()
    await expect(page.getByRole("button", { name: "Accept" })).toBeEnabled({ timeout: 240_000 })
    await page.getByRole("button", { name: "Accept" }).click()

    await page.getByRole("button", { name: "Implement" }).click()
    await expect(page.getByText("Implementation Hub")).toBeVisible()
    await page.getByRole("button", { name: "Start" }).first().click()
    await expect(page.getByText(/Changed files|Auto detection|Out-of-scope changes/i)).toBeVisible({ timeout: 240_000 })
  })
})
