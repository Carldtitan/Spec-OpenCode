const contains = (consoleManagedProviders: string[] | ReadonlySet<string>, providerID: REDACTED =>
  Array.isArray(consoleManagedProviders)
    ? consoleManagedProviders.includes(providerID)
    : consoleManagedProviders.has(providerID)

export const isConsoleManagedProvider = (consoleManagedProviders: string[] | ReadonlySet<string>, providerID: REDACTED =>
  contains(consoleManagedProviders, providerID)
