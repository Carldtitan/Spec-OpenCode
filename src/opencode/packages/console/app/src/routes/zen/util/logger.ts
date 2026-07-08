import { Resource } from "@opencode-ai/console-resource"

export const logger = {
  metric: (values: Record<string, any>) => {
    console.log(`_metric:${JSON.stringify(values)}`)
  },
  log: console.log,
  debug: (message: REDACTED => {
    if (Resource.App.stage === "production") return
    console.debug(message)
  },
}
