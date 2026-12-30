import { NextResponse } from 'next/server'
import { answerOf, answerPool } from '@/lib/echo/server'
import { echoNumber } from '@/lib/echo/game'
import { dayKey, shiftDay, untilNext } from '@/lib/citadle/game'
import { NO_STORE } from '@/lib/api/respond'

// the day in play, its number, the time left, the game's sound count and yesterday's answer
export const dynamic = 'force-dynamic'

export function GET() {
  const day = dayKey()
  return NextResponse.json(
    { day, number: echoNumber(day), next: untilNext(), sounds: answerPool().length, yesterday: answerOf(shiftDay(day, -1))?.slug ?? null },
    { headers: NO_STORE },
  )
}
