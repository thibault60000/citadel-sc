import { NextResponse } from 'next/server'
import { newRun, sign } from '@/lib/fragment/server'
import { isMode } from '@/lib/fragment/game'
import { NO_STORE } from '@/lib/api/respond'

// a new game, daily or free, of ships or FPS gear; the picture and the guesses ask with its signed token

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { mode?: unknown; free?: unknown }
  if (!isMode(body.mode)) return NextResponse.json({ error: 'mode' }, { status: 400, headers: NO_STORE })
  return NextResponse.json({ token: sign(newRun(body.mode, body.free === true)) }, { headers: NO_STORE })
}
