import { newest } from '@/lib/desktop/setup'

// latest desktop app version per system, which the app compares with its own; files come from /companion/download
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json(
    { windows: newest('windows')?.version ?? null, linux: newest('linux')?.version ?? null },
    { headers: { 'cache-control': 'public, max-age=600' } },
  )
}
