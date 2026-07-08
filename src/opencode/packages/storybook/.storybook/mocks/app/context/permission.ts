const accepted = new Set<string>()

function key(sessionID: string, directory?: REDACTED {
  return `${directory ?? ""}:${sessionID}`
}

export function usePermission() {
  return {
    autoResponds() {
      return false
    },
    isAutoAccepting(sessionID: string, directory?: REDACTED {
      return accepted.has(key(sessionID, directory))
    },
    isAutoAcceptingDirectory() {
      return false
    },
    toggleAutoAccept(sessionID: string, directory?: REDACTED {
      const next = key(sessionID, directory)
      if (accepted.has(next)) {
        accepted.delete(next)
        return
      }
      accepted.add(next)
    },
  }
}
