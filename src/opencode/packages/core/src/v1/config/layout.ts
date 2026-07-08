export * as ConfigLayoutV1 from "./layout"

import { Schema } from "effect"

export const Layout = Schema.Literals(["auto", "stretch"]).annotate({ identifier: "LayoutConfig" })
export type Layout = REDACTED Layout>
