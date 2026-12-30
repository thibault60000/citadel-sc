import { answerOf, canGuess, newRun, readToken, shipBySlug, sign } from '@/lib/citadle/server'
import { compare, dayKey, twins } from '@/lib/citadle/game'
import { json, readJson } from '@/lib/api/respond'

// the token signs the guesses so far; the answer is named once found or given up

export async function POST(req: Request) {
  const body = await readJson<{ token?: unknown; slug?: unknown; giveUp?: unknown }>(req)
  if (!body) return json({ error: 'json' }, 400)
  const today = dayKey()
  const known = body.token ? readToken(body.token) : null
  if (body.token && !known) return json({ error: 'token' }, 400)
  // a game from another day makes the browser start today's
  if (known && known.d !== today) return json({ error: 'day', day: today }, 409)
  const run = known ?? newRun(today)
  const answer = answerOf(today)
  if (body.giveUp === true) {
    if (run.w) return json({ error: 'over' }, 409)
    const over = { ...run, u: 1 as const }
    return json({ token: sign(over), answer: answer.slug, tries: run.g.length })
  }
  const guess = shipBySlug(body.slug)
  if (!guess) return json({ error: 'ship' }, 400)
  if (!canGuess(run)) return json({ error: 'over' }, 409)
  if (run.g.includes(guess.slug)) return json({ error: 'again' }, 409)
  const won = twins(guess, answer)
  const next = { ...run, g: [...run.g, guess.slug], ...(won ? { w: 1 as const } : {}) }
  return json({
    token: sign(next),
    cells: compare(guess, answer),
    tries: next.g.length,
    ...(won ? { answer: answer.slug } : {}),
  })
}
