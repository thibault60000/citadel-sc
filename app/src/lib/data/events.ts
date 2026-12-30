import type { EventGuide, PastEvent, TwitchDrops } from '../events/types'
import type { CalendarEvent, DayOfYear } from '../missions/types'
import type { Ship } from '../ships/types'
import { expoFor } from '../events/expo'
import { fixFr } from '../text'
import { snapshot } from './snapshot'
import { proseFr } from './prose'
import { ships } from './ships'

export function calendar(): CalendarEvent[] {
  // the convention is named after the studio's brands, so the site keeps a neutral name
  return snapshot<CalendarEvent[]>('events.json', [], (all) => {
    for (const e of all) if (/citizencon|sq42|squadron/i.test(e.name)) e.name = 'Convention annuelle (édition créateurs)'
    return all
  })
}

export interface DatedEvent extends CalendarEvent {
  startsAt: Date
  endsAt: Date
  // end not confirmed officially
  tentative: boolean
  status: 'live' | 'soon' | 'later' | 'ended'
}

function at(year: number, d: DayOfYear, endOfDay = false) {
  return new Date(Date.UTC(year, d.month - 1, d.day, endOfDay ? 23 : 0, endOfDay ? 59 : 0))
}

// an unconfirmed end keeps the event on for a week until the real date is known
const TENTATIVE_GRACE = 7 * 864e5

// for a hand-written guide or a ship show page, which carry the edition's real dates
export function guideWindow(g: Pick<EventGuide, 'start' | 'end' | 'endTentative'>, now = new Date()) {
  const startsAt = g.start ? new Date(`${g.start}T00:00:00Z`) : null
  const endsAt = g.end ? new Date(`${g.end}T23:59:00Z`) : null
  const until = endsAt && g.endTentative ? new Date(endsAt.getTime() + TENTATIVE_GRACE) : endsAt
  const live = !!startsAt && startsAt <= now && (!until || until >= now)
  // announced end passed but the event may still run
  const overdue = live && !!endsAt && endsAt < now
  return { startsAt, endsAt, until, live, overdue }
}

export function dropsWindow(t: TwitchDrops, now = new Date()) {
  const startsAt = new Date(`${t.start}T00:00:00Z`)
  const endsAt = new Date(`${t.end}T23:59:00Z`)
  return { startsAt, endsAt, live: startsAt <= now && endsAt >= now, over: endsAt < now }
}

// yearly calendar placed on the real timeline, running ones first
export function datedEvents(now = new Date()): DatedEvent[] {
  const year = now.getUTCFullYear()
  const out: DatedEvent[] = []
  for (const e of calendar()) {
    const g = guideFor(e) ?? expoFor(e.name)
    let after = year - 2
    if (g?.start) {
      const w = guideWindow(g, now)
      const startsAt = w.startsAt!
      const endsAt = w.endsAt ?? new Date(startsAt.getTime() + 30 * 864e5)
      if ((w.until ?? endsAt) >= now) {
        const status = startsAt <= now ? 'live' : startsAt.getTime() - now.getTime() < 21 * 864e5 ? 'soon' : 'later'
        out.push({ ...e, startsAt, endsAt, tentative: !!g.endTentative, status })
        continue
      }
      // this year's edition is over, the calendar must not bring it back
      after = startsAt.getUTCFullYear()
    }
    for (const y of [year - 1, year, year + 1]) {
      if (y <= after) continue
      const startsAt = at(y, e.start)
      // dated end, else known length (Luminalia runs for weeks), else the day itself; multi-month ones roll over the year end
      let endsAt = e.end ? at(y, e.end, true) : e.days ? new Date(startsAt.getTime() + e.days * 864e5 - 60_000) : at(y, e.start, true)
      if (endsAt < startsAt) endsAt = at(y + 1, e.end!, true)
      if (endsAt < now) continue
      const status = startsAt <= now ? 'live' : startsAt.getTime() - now.getTime() < 21 * 864e5 ? 'soon' : 'later'
      out.push({ ...e, startsAt, endsAt, tentative: false, status })
      break
    }
  }
  return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
}

// /events keeps it in the spotlight until the next one starts
export function lastEvent(now = new Date()): DatedEvent | null {
  const year = now.getUTCFullYear()
  let best: DatedEvent | null = null
  // `over` includes the grace given to an unconfirmed end
  const keep = (e: DatedEvent, over = e.endsAt) => {
    if (over < now && (!best || e.endsAt > best.endsAt)) best = e
  }
  for (const e of calendar()) {
    const g = guideFor(e) ?? expoFor(e.name)
    if (g?.start) {
      const w = guideWindow(g, now)
      const startsAt = w.startsAt!
      const endsAt = w.endsAt ?? new Date(startsAt.getTime() + 30 * 864e5)
      keep({ ...e, startsAt, endsAt, tentative: !!g.endTentative, status: 'ended' }, w.until ?? endsAt)
      continue
    }
    for (const y of [year - 1, year]) {
      const startsAt = at(y, e.start)
      let endsAt = e.end ? at(y, e.end, true) : e.days ? new Date(startsAt.getTime() + e.days * 864e5 - 60_000) : at(y, e.start, true)
      if (endsAt < startsAt) endsAt = at(y + 1, e.end!, true)
      keep({ ...e, startsAt, endsAt, tentative: false, status: 'ended' })
    }
  }
  return best
}

// events without a usable picture borrow the ship they talk about, or a big hull
export function eventImage(e: CalendarEvent): string | null {
  if (e.image) return e.image
  const pics = ships().filter((s) => s.images.length)
  const short = (s: Ship) => s.nameEn.replace(/^\S+\s/, '')
  const named = pics.filter((s) => e.text.includes(short(s))).sort((a, b) => short(b).length - short(a).length)[0]
  const family = pics.find((s) => short(s).split(' ')[0].length > 4 && e.text.includes(short(s).split(' ')[0]))
  const big = pics.slice().sort((a, b) => (b.msrp ?? 0) - (a.msrp ?? 0))[0]
  return (named ?? family ?? big)?.images[0] ?? null
}

// event contracts the game files do not list, so their title stays english
const UNTRANSLATED: Record<string, string> = {
  'Refuel Request': 'Demande de ravitaillement',
  'Critical Refuel Request': 'Demande de ravitaillement critique',
}

const AUTO_INTRO = 'Pistes, paliers et récompenses de l’événement. Nos conseils arrivent bientôt.'

export function guides(): EventGuide[] {
  return snapshot<EventGuide[]>('event-guides.json', [], (all) => {
    for (const g of all) for (const t of g.tracks ?? []) for (const c of t.contracts) c.title = fixFr(UNTRANSLATED[c.title] ?? c.title)
    // generated guides use our intro once written (prose to-do), a neutral line until then; the source's opening is
    // only kept to check that rewrite and never leaves the server
    for (const g of all) {
      if (g.auto) g.intro = proseFr(`guide:${g.key}`) ?? AUTO_INTRO
      delete g.about
    }
    return all
  })
}

// latest first
export function pastEvents(): PastEvent[] {
  return snapshot<PastEvent[]>('past-events.json', [])
}

export function pastEvent(key: string): PastEvent | undefined {
  return pastEvents().find((e) => e.key === key)
}

export function guide(key: string): EventGuide | undefined {
  return guides().find((g) => g.key === key)
}

export function guideFor(e: CalendarEvent): EventGuide | undefined {
  return guides().find((g) => g.name === e.name || (e.missionsEvent && g.missionsEvent === e.missionsEvent))
}

// only these events' contracts can be taken now
export function liveEvents(now = new Date()): Set<string> {
  return new Set(datedEvents(now).flatMap((e) => (e.status === 'live' ? [e.name, e.missionsEvent ?? e.name] : [])))
}
