import { NextResponse } from 'next/server'
import { isSyncCookie, isSyncKey } from '@/lib/backup'
import { cleanDoc, EMPTY_DOC, MAX_DOC } from '@/lib/account/doc'
import { accountsConfigured } from '@/lib/account/config'
import { auth, db, ensureReady } from '@/lib/account/server'
import { json } from '@/lib/api/respond'

// GET reads the player's document, PUT writes it with the version read; only the signed-in player's own row

async function userId(req: Request): Promise<string | null> {
  const s = await auth().api.getSession({ headers: req.headers })
  return s?.user.id ?? null
}

async function get(req: Request) {
  if (!accountsConfigured()) return json({ error: 'closed' }, 404)
  const id = await userId(req)
  if (!id) return json({ error: 'signin' }, 401)
  await ensureReady()
  const { rows } = await db().query('select doc, version from user_data where user_id = $1', [id])
  const row = rows[0]
  return json({ doc: row ? cleanDoc(row.doc, isSyncKey, isSyncCookie) : EMPTY_DOC, version: row?.version ?? 0 })
}

async function put(req: Request) {
  if (!accountsConfigured()) return json({ error: 'closed' }, 404)
  const id = await userId(req)
  if (!id) return json({ error: 'signin' }, 401)
  const text = await req.text()
  if (text.length > MAX_DOC * 2) return json({ error: 'size' }, 413)
  let body: { doc?: unknown; version?: unknown }
  try {
    body = JSON.parse(text)
  } catch {
    return json({ error: 'json' }, 400)
  }
  const doc = cleanDoc(body.doc, isSyncKey, isSyncCookie)
  const stored = JSON.stringify(doc)
  if (stored.length > MAX_DOC) return json({ error: 'size' }, 413)
  const seen = Number(body.version) || 0
  await ensureReady()
  // the first write creates the row; the next ones only if nobody wrote since this device read
  const res = seen
    ? await db().query('update user_data set doc = $2, version = version + 1, updated_at = now() where user_id = $1 and version = $3 returning version', [
        id,
        stored,
        seen,
      ])
    : await db().query('insert into user_data (user_id, doc) values ($1, $2) on conflict do nothing returning version', [id, stored])
  if (!res.rowCount) return json({ error: 'conflict' }, 409)
  return json({ version: res.rows[0].version })
}

// a database that does not answer is a plain 503 for the sync (it retries later), never an error page
const safe = (fn: (req: Request) => Promise<NextResponse>) => async (req: Request) => {
  try {
    return await fn(req)
  } catch {
    return json({ error: 'unavailable' }, 503)
  }
}
export const GET = safe(get)
export const PUT = safe(put)
