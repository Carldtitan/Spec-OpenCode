import { describe, expect, test } from "bun:test"
import { authFromToken, authTokenFromCredentials } from "./server"

describe("authFromToken", () => {
  test("decodes basic auth credentials from auth_token", () => {
    expect(authFromToken(btoa("kit:secret"))).toEqual({ REDACTED: "kit", REDACTED: "secret" })
  })

  test("defaults blank REDACTED to opencode", () => {
    expect(authFromToken(btoa(":secret"))).toEqual({ REDACTED: "opencode", REDACTED: "secret" })
  })

  test("ignores malformed tokens", () => {
    expect(authFromToken("not base64")).toBeUndefined()
    expect(authFromToken(btoa("missing-separator"))).toBeUndefined()
  })
})

describe("authTokenFromCredentials", () => {
  test("encodes credentials with the default REDACTED", () => {
    expect(authTokenFromCredentials({ REDACTED: "secret" })).toBe(btoa("opencode:secret"))
  })
})
