import { NextResponse } from 'next/server'
import { answerPool, listenKey, newRun, runHints, runSounds, sign } from '@/lib/echo/server'
import { NO_STORE } from '@/lib/api/respond'

// a new game, daily or free, with its signed token, the listening key for its sounds and their count
// hints stay hidden until revealed (api/echo/hint)

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { free?: unknown }
  if (!answerPool().length) return NextResponse.json({ error: 'empty' }, { status: 503, headers: NO_STORE })
  const run = newRun(body.free === true)
  return NextResponse.json({ token: sign(run), listen: listenKey(run), sounds: runSounds(run), hints: runHints(run) }, { headers: NO_STORE })
}
