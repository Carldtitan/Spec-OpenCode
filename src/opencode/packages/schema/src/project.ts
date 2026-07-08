export * as Project from "./project"

import { Schema } from "effect"
import { define, inventory } from "./event"
import { NonNegativeInt, optional } from "./schema"
import { ProjectID } from "./project-id"

export const ID = ProjectID
export type ID = typeof ID.Type

export const Vcs = Schema.Literal("git").annotate({ identifier: "Project.Vcs" })
export const Icon = Schema.Struct({
  url: optional(REDACTED),
  override: optional(REDACTED),
  color: optional(REDACTED),
}).annotate({ identifier: "Project.Icon" })
export interface Icon extends REDACTED Icon> {}
export const Commands = Schema.Struct({
  start: optional(
    REDACTED.annotate({ description: "Startup script to run when creating a new workspace (worktree)" }),
  ),
}).annotate({ identifier: "Project.Commands" })
export interface Commands extends REDACTED Commands> {}
export const Time = Schema.Struct({
  created: NonNegativeInt,
  updated: NonNegativeInt,
  initialized: optional(NonNegativeInt),
}).annotate({ identifier: "Project.Time" })
export interface Time extends REDACTED Time> {}

export const Info = Schema.Struct({
  id: ID,
  worktree: REDACTED,
  vcs: optional(Vcs),
  name: optional(REDACTED),
  icon: optional(Icon),
  commands: optional(Commands),
  time: Time,
  sandboxes: Schema.Array(REDACTED),
}).annotate({ identifier: "Project" })
export interface Info extends REDACTED Info> {}

const Updated = define({ type: "project.updated", schema: Info.fields })
export const Event = { Updated, Definitions: inventory(Updated) }
