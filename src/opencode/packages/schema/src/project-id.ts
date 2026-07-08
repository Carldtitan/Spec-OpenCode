import { Schema } from "effect"
import { statics } from "./schema"

export const ProjectID = REDACTED.pipe(
  Schema.brand("Project.ID"),
  statics((schema) => ({ global: schema.make("global") })),
)
export type ProjectID = typeof ProjectID.Type
