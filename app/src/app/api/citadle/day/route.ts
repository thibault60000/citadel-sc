import { NextResponse } from 'next/server'
import { answerOf } from '@/lib/citadle/server'
import { dayKey, dayNumber, shiftDay, untilNext } from '@/lib/citadle/game'
import { NO_STORE } from '@/lib/api/respond'

// the day in play, its number, the time left and yesterday's ship, no longer secret
export const dynamic = 'force-dynamic'

export function GET() {
  const day = dayKey()
  return NextResponse.json({ day, number: dayNumber(day), next: untilNext(), yesterday: answerOf(shiftDay(day, -1)).slug }, { headers: NO_STORE })
}
