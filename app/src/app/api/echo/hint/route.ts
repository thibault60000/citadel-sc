import { isHint } from '@/lib/echo/game'
import { isGame, readToken, revealHint, runAnswer, runHints, sign } from '@/lib/echo/server'
import { json, readJson } from '@/lib/api/respond'

// reveals a hint (maker or size); the new token keeps the hints revealed so far

export async function POST(req: Request) {
  const body = await readJson<{ token?: unknown; hint?: unknown }>(req)
  if (!body) return json({ error: 'json' }, 400)
  const run = readToken(body.token)
  if (!isGame(run)) return json({ error: 'token' }, 400)
  if (!isHint(body.hint)) return json({ error: 'hint' }, 400)
  if (!runAnswer(run)) return json({ error: 'empty' }, 503)
  const next = revealHint(run, body.hint)
  return json({ token: sign(next), hints: runHints(next) })
}
