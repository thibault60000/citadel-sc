import { readData } from '@/lib/data-dir'

// translated blueprint names, for the log import of the crafting pages; built at deploy time
export const dynamic = 'force-static'
export const revalidate = false

export function GET() {
  return Response.json(readData<Record<string, string[]>>('l10n/blueprints.json', {}), {
    headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
  })
}
