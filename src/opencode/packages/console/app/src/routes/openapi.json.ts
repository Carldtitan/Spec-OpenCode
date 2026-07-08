export async function GET() {
  const response = await fetch(
    "https://raw.githubREDACTEDcontent.com/anomalyco/opencode/refs/heads/dev/packages/sdk/openapi.json",
  )
  const json = await response.json()
  return json
}
