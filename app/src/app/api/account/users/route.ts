import { access, isOwnerEmail } from '@/lib/account/admin'
import { db } from '@/lib/account/server'
import { json } from '@/lib/api/respond'

// grants or removes the « admin » role, owner only (src/lib/account/admin.ts); the owner's row stays out
export async function POST(req: Request) {
  // same answer as an address that does not exist
  if (!(await access(req.headers)).owner) return json({ error: 'absent' }, 404)
  const body = (await req.json().catch(() => null)) as { id?: unknown; admin?: unknown } | null
  if (typeof body?.id !== 'string' || typeof body.admin !== 'boolean') return json({ error: 'requête' }, 400)
  const { rows } = await db().query<{ email: string }>('select email from "user" where id = $1', [body.id])
  if (!rows[0]) return json({ error: 'compte' }, 404)
  if (isOwnerEmail(rows[0].email)) return json({ error: 'propriétaire' }, 409)
  await db().query('update "user" set role = $2 where id = $1', [body.id, body.admin ? 'admin' : null])
  return json({ admin: body.admin })
}
