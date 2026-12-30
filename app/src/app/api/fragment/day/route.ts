import { NextResponse } from 'next/server'
import { answerOf } from '@/lib/fragment/server'
import { fragmentNumber } from '@/lib/fragment/game'
import { dayKey, shiftDay, untilNext } from '@/lib/citadle/game'
import { NO_STORE } from '@/lib/api/respond'

// the day in play, its number, the time left and yesterday's answers, no longer secret
export const dynamic = 'force-dynamic'

export function GET() {
  const day = dayKey()
  const before = shiftDay(day, -1)
  return NextResponse.json(
    {
      day,
      number: fragmentNumber(day),
      next: untilNext(),
      yesterday: { ships: answerOf('ships', before).slug, gear: answerOf('gear', before).slug, places: answerOf('places', before).slug },
    },
    { headers: NO_STORE },
  )
}
