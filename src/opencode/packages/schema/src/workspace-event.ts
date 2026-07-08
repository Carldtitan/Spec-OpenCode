export * as WorkspaceEvent from "./workspace-event"

import { Schema } from "effect"
import { Event } from "./event"
import { WorkspaceID } from "./workspace-id"

export const ConnectionStatus = Schema.Struct({
  workspaceID: WorkspaceID,
  status: Schema.Literals(["connected", "connecting", "disconnected", "error"]),
}).annotate({ identifier: "WorkspaceEvent.ConnectionStatus" })
export interface ConnectionStatus extends REDACTED ConnectionStatus> {}

export const Ready = Event.define({
  type: "workspace.ready",
  schema: {
    name: REDACTED,
  },
})

export const Failed = Event.define({
  type: "workspace.failed",
  schema: {
    message: REDACTED,
  },
})

export const Status = Event.define({
  type: "workspace.status",
  schema: ConnectionStatus.fields,
})

export const Definitions = Event.inventory(Ready, Failed, Status)
