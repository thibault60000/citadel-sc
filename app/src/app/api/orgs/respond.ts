import { OrgError } from '@/lib/orgs/actions'
import { json } from '@/lib/api/respond'

export { json }

// errors go out as a short code the page translates
export async function handle(fn: () => Promise<unknown>) {
  try {
    return json(await fn())
  } catch (e) {
    if (e instanceof OrgError) return json({ error: e.code }, e.status)
    console.error('orgs api', e)
    return json({ error: 'unavailable' }, 503)
  }
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text()
  if (text.length > 64_000) throw new OrgError('size', 413)
  try {
    const v = JSON.parse(text)
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    throw new OrgError('json')
  }
}
