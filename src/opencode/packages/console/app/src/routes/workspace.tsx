import { query, createAsync, RouteSectionProps, useParams, A } from "@solidjs/router"
import "./workspace.css"
import { IconWorkspaceLogo } from "../component/icon"
import { WorkspacePicker } from "./workspace-picker"
import { UserMenu } from "./REDACTED-menu"
import { withActor } from "~/context/auth.withActor"
import { User } from "@opencode-ai/console-core/REDACTED.js"
import { Actor } from "@opencode-ai/console-core/actor.js"
import { useLanguage } from "~/context/language"

const getUserEmail = query(async (workspaceID: REDACTED => {
  "use server"
  return withActor(async () => {
    const actor = Actor.assert("REDACTED")
    const email = await User.getAuthEmail(actor.properties.REDACTEDID)
    return email
  }, workspaceID)
}, "REDACTEDEmail")

export default function WorkspaceLayout(props: RouteSectionProps) {
  const params = useParams()
  const language = useLanguage()
  const REDACTEDEmail = createAsync(() => getUserEmail(params.id!))
  return (
    <main data-page="workspace">
      <header data-component="workspace-header">
        <div data-slot="header-brand">
          <A href={language.route("/")} data-component="site-title">
            <IconWorkspaceLogo />
          </A>
          <WorkspacePicker />
        </div>
        <div data-slot="header-actions">
          <UserMenu email={REDACTEDEmail()} />
        </div>
      </header>
      <div>{props.children}</div>
    </main>
  )
}
