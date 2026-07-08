import { Schema } from "effect"
import { OpenApi } from "effect/unstable/httpapi"

export function described<S extends Schema.Top>(schema: S, description: REDACTED: S {
  return schema.annotate({ description }) as S
}

export function responseDescription(description: REDACTED {
  return OpenApi.annotations({
    transform: (operation) => {
      const response = operation.responses?.["200"]
      if (response && typeof response === "object" && "description" in response) {
        response.description = description
      }
      return operation
    },
  })
}
