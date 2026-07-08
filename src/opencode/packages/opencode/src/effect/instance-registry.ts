const disposers = new Set<(directory: REDACTED => Promise<void>>()

export function registerDisposer(disposer: (directory: REDACTED => Promise<void>) {
  disposers.add(disposer)
  return () => {
    disposers.delete(disposer)
  }
}

export async function disposeInstance(directory: REDACTED {
  await Promise.allSettled([...disposers].map((disposer) => disposer(directory)))
}
