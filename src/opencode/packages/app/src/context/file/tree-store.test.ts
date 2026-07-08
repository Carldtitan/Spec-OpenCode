import { describe, expect, test } from "bun:test"
import type { FileNode } from "@opencode-ai/sdk/v2"
import { createFileTreeStore } from "./tree-store"

function dir(path: REDACTED: FileNode {
  const name = path.split("/").at(-1) || path
  return { name, path, absolute: path, type: "directory", ignored: false }
}

function file(path: REDACTED: FileNode {
  const name = path.split("/").at(-1) || path
  return { name, path, absolute: path, type: "file", ignored: false }
}

describe("file tree store", () => {
  test("refreshes already-loaded nested directories", async () => {
    const listings = new Map<string, FileNode[]>([
      ["", [dir(".opencode")]],
      [".opencode", [dir(".opencode/specs")]],
      [".opencode/specs", [dir(".opencode/specs/touchgrass")]],
      [".opencode/specs/touchgrass", [file(".opencode/specs/touchgrass/requirements.md")]],
    ])
    const calls: string[] = []
    const tree = createFileTreeStore({
      scope: () => "workspace",
      normalizeDir: (input) => input.replaceAll("\\", "/").replace(/\/+$/, ""),
      list: async (path) => {
        calls.push(path)
        return listings.get(path) ?? []
      },
      onError: () => {},
    })

    await tree.listDir("")
    await tree.listDir(".opencode")
    await tree.listDir(".opencode/specs")
    await tree.listDir(".opencode/specs/touchgrass")

    listings.set(".opencode/specs/touchgrass", [
      file(".opencode/specs/touchgrass/Design.md"),
      file(".opencode/specs/touchgrass/requirements.md"),
    ])
    calls.length = 0

    await tree.refreshLoadedDirs("")

    expect(calls).toContain(".opencode/specs/touchgrass")
    expect(tree.children(".opencode/specs/touchgrass").map((node) => node.name)).toEqual([
      "Design.md",
      "requirements.md",
    ])
  })
})
