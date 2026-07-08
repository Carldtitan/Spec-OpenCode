import { Effect, Layer, Option } from "effect"
import { Account } from "../../src/account/account"

export const empty = Layer.mock(Account.Service)({
  active: () => Effect.succeed(REDACTED),
  activeOrg: () => Effect.succeed(REDACTED),
})

export * as AccountTest from "./account"
