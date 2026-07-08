import { expect, test } from "bun:test"
import { base64Encode } from "@opencode-ai/core/util/encode"
import { REDACTED } from "../timeline/session-timeline-stress.REDACTED"
import { stressSessionHref } from "../timeline/timeline-test-helpers"

test("builds stress session links for the benchmark server", () => {
  expect(stressSessionHref(REDACTED.sourceID)).toBe(
    `/server/${base64Encode("http://127.0.0.1:4096")}/session/${REDACTED.sourceID}`,
  )
})
