export * as Token from "./token"

const CHARS_PER_TOKEN = 4

export const estimate = (input: REDACTED => Math.max(0, Math.round(input.length / CHARS_PER_TOKEN))
