import { canGuess, itemBySlug, readToken, runAnswer, runStep, sign } from '@/lib/fragment/server'
import { clueOf, sameAs } from '@/lib/fragment/game'
import { dayKey } from '@/lib/citadle/game'
import { json, readJson } from '@/lib/api/respond'

// the token signs the guesses so far; the answer is named once found or given up

export async function POST(req: Request) {
  const body = await readJson<{ token?: unknown; slug?: unknown; giveUp?: unknown }>(req)
  if (!body) return json({ error: 'json' }, 400)
  const run = readToken(body.token)
  if (!run) return json({ error: 'token' }, 400)
  // a daily game from another day makes the browser start today's (a free game goes on)
  const today = dayKey()
  if (!run.f && run.d !== today) return json({ error: 'day', day: today }, 409)
  const answer = runAnswer(run)
  if (body.giveUp === true) {
    if (run.w) return json({ error: 'over' }, 409)
    const over = { ...run, u: 1 as const }
    return json({ token: sign(over), answer: answer.slug, tries: run.g.length, step: runStep(over) })
  }
  const guess = itemBySlug(run.m, body.slug)
  if (!guess) return json({ error: 'item' }, 400)
  if (!canGuess(run)) return json({ error: 'over' }, 409)
  if (run.g.includes(guess.slug)) return json({ error: 'again' }, 409)
  const won = sameAs(guess, answer)
  const next = { ...run, g: [...run.g, guess.slug], ...(won ? { w: 1 as const } : {}) }
  return json({
    token: sign(next),
    clue: clueOf(guess, answer),
    tries: next.g.length,
    step: runStep(next),
    ...(won ? { answer: answer.slug } : {}),
  })
}
