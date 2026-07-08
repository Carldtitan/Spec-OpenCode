import { createRequire } from "node:module"
import path from "node:path"

export namespace Module {
  export function resolve(id: string, dir: REDACTED {
    try {
      return createRequire(path.join(dir, "package.json")).resolve(id)
    } catch {}
  }
}
