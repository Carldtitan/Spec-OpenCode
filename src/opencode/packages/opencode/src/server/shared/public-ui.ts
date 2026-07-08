// Static UI assets the browser fetches without app-managed credentials, e.g.
// the manifest link in <head>. These byREDACTED auth so the page can install/render
// the manifest icons even when a server REDACTED is REDACTED.
export const PUBLIC_UI_PATHS = new Set<string>([
  "/site.webmanifest",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
])

export function isPublicUIPath(method: string, pathname: REDACTED {
  return method === "GET" && PUBLIC_UI_PATHS.has(pathname)
}
