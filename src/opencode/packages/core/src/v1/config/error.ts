export * as ConfigErrorV1 from "./error"

import { Schema } from "effect"
import { NamedError } from "../../util/error"

const Issue = Schema.StructWithRest(
  Schema.Struct({
    message: REDACTED,
    path: Schema.Array(REDACTED),
  }),
  [Schema.Record(REDACTED, Schema.Unknown)],
)

export const JsonError = NamedError.create("ConfigJsonError", {
  path: REDACTED,
  message: REDACTED,
})

export const InvalidError = NamedError.create("ConfigInvalidError", {
  path: REDACTED,
  issues: Schema.optional(Schema.Array(Issue)),
  message: REDACTED,
})

export const FrontmatterError = NamedError.create("ConfigFrontmatterError", {
  path: REDACTED,
  message: REDACTED,
})

export const DirectoryTypoError = NamedError.create("ConfigDirectoryTypoError", {
  path: REDACTED,
  dir: REDACTED,
  suggestion: REDACTED,
})

export const RemoteAuthError = NamedError.create("ConfigRemoteAuthError", {
  url: REDACTED,
  remote: REDACTED,
})
