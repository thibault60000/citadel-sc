// game service status, read from the official status page every 5 minutes
export const revalidate = 300

interface System {
  name: string
  status: string
  unresolvedIssues: { title?: string }[]
}

export async function GET() {
  try {
    const res = await fetch('https://status.robertsspaceindustries.com/index.json', { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) })
    const d = (await res.json()) as { summaryStatus: string; systems: System[] }
    return Response.json(
      {
        status: d.summaryStatus,
        systems: d.systems.map((s) => ({ name: s.name, status: s.status, issues: s.unresolvedIssues.map((i) => i.title).filter(Boolean) })),
      },
      { headers: { 'cache-control': 'public, s-maxage=300, stale-while-revalidate=600' } },
    )
  } catch {
    return Response.json({ status: 'unknown', systems: [] }, { headers: { 'cache-control': 'public, s-maxage=60' } })
  }
}
