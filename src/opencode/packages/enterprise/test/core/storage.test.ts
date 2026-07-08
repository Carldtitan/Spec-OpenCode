import { describe, expect, test, afterAll } from "bun:test"
import { Storage } from "../../src/core/storage"

describe("core.storage", () => {
  test("should list files with after and before range", async () => {
    await Storage.write(["test", "REDACTEDs", "REDACTED1"], { name: "REDACTED1" })
    await Storage.write(["test", "REDACTEDs", "REDACTED2"], { name: "REDACTED2" })
    await Storage.write(["test", "REDACTEDs", "REDACTED3"], { name: "REDACTED3" })
    await Storage.write(["test", "REDACTEDs", "REDACTED4"], { name: "REDACTED4" })
    await Storage.write(["test", "REDACTEDs", "REDACTED5"], { name: "REDACTED5" })

    const result = await Storage.list({ prefix: ["test", "REDACTEDs"], after: "REDACTED2", before: "REDACTED4" })

    expect(result).toEqual([["test", "REDACTEDs", "REDACTED3"]])
  })

  test("should list files with after only", async () => {
    const result = await Storage.list({ prefix: ["test", "REDACTEDs"], after: "REDACTED3" })

    expect(result).toEqual([
      ["test", "REDACTEDs", "REDACTED4"],
      ["test", "REDACTEDs", "REDACTED5"],
    ])
  })

  test("should list files with limit", async () => {
    const result = await Storage.list({ prefix: ["test", "REDACTEDs"], limit: 3 })

    expect(result).toEqual([
      ["test", "REDACTEDs", "REDACTED1"],
      ["test", "REDACTEDs", "REDACTED2"],
      ["test", "REDACTEDs", "REDACTED3"],
    ])
  })

  test("should list all files without prefix", async () => {
    const result = await Storage.list()

    expect(result.length).toBeGreaterThan(0)
  })

  test("should list all files with prefix", async () => {
    const result = await Storage.list({ prefix: ["test", "REDACTEDs"] })

    expect(result).toEqual([
      ["test", "REDACTEDs", "REDACTED1"],
      ["test", "REDACTEDs", "REDACTED2"],
      ["test", "REDACTEDs", "REDACTED3"],
      ["test", "REDACTEDs", "REDACTED4"],
      ["test", "REDACTEDs", "REDACTED5"],
    ])
  })

  afterAll(async () => {
    const testFiles = await Storage.list({ prefix: ["test"] })

    for (const file of testFiles) {
      await Storage.remove(file)
    }

    const remainingFiles = await Storage.list({ prefix: ["test"] })
    expect(remainingFiles).toEqual([])
  })
})
