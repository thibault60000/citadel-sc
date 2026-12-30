// detour each shop adds to the run (the other items' stops, or the start when the cart is empty),
// so a page can say "buy it there, you pass by anyway"
import { useMemo } from 'react'
import { t } from '@/i18n/runtime'
import { hop } from '../trade/plan'
import type { Pos } from '../play/types'
import { planRun } from './optimize'
import { useCart, usePrefs } from './store'
import type { CartOffer } from './types'

export interface RouteAnchor {
  name: string
  pos: Pos
}

export interface RouteContext {
  // the start and the other items' stops
  anchors: RouteAnchor[]
  // for the wording
  from: 'run' | 'start'
  startLabel: string | null
}

// "Stanton/hurston" -> planet position, for prefs saved before the position was stored
const posOfStart = (id: string | undefined): Pos | null => {
  const [system, planet] = (id ?? '').split('/')
  return system && planet ? { system, planet } : null
}

// the run without this item; null with no reference (empty cart, no start chosen yet)
export function useRouteContext(exclude: string): RouteContext | null {
  const lines = useCart()
  const prefs = usePrefs()
  return useMemo(() => {
    const start = prefs.startPos ?? posOfStart(prefs.start)
    const others = lines.filter((l) => l.key !== exclude)
    // "MicroTech · New Babbage" -> "ton départ (MicroTech)", since the start is a planet, not a station
    const startName = prefs.startLabel ? t('ton départ ({place})', { place: prefs.startLabel.split(' · ')[0] }) : t('ton départ')
    const startAnchor = start ? [{ name: startName, pos: start }] : []
    if (!others.length) return start ? { anchors: startAnchor, from: 'start', startLabel: prefs.startLabel ?? null } : null
    const from = start ?? others[0].offers[0]?.pos
    if (!from) return null
    const plan = planRun(others, from, prefs.mode ?? 'balanced')
    return { anchors: [...startAnchor, ...plan.stops.map((s) => ({ name: s.name, pos: s.pos }))], from: 'run', startLabel: prefs.startLabel ?? null }
  }, [lines, prefs, exclude])
}

// minutes of flight from the closest place the run already visits
export function detour(ctx: RouteContext, pos: Pos): { minutes: number; near: RouteAnchor | null } {
  let best: { minutes: number; near: RouteAnchor | null } = { minutes: Infinity, near: null }
  for (const a of ctx.anchors) {
    const m = hop(a.pos, pos)
    if (m < best.minutes) best = { minutes: m, near: a }
  }
  return best
}

// smallest detour, then cheapest
export function advise(ctx: RouteContext, offers: CartOffer[]) {
  let best: { offer: CartOffer; minutes: number; near: RouteAnchor | null } | null = null
  for (const o of offers) {
    const d = detour(ctx, o.pos)
    if (!best || d.minutes < best.minutes || (d.minutes === best.minutes && o.price < best.offer.price)) best = { offer: o, ...d }
  }
  return best
}

export function detourLabel(minutes: number, near: RouteAnchor | null): string {
  if (minutes === 0) return near ? t('sur ta route ({place})', { place: near.name }) : t('sur ta route')
  if (minutes <= 4) return near ? t('à côté de {place}', { place: near.name }) : t('juste à côté')
  if (minutes <= 7) return near ? t('même planète que {place}', { place: near.name }) : t('même planète')
  if (minutes <= 12) return t('+{minutes} min · autre planète', { minutes })
  return t('+{minutes} min · autre système', { minutes })
}
