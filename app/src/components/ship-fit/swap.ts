import type { useT } from '@/i18n/client'
import { partRef } from '@/lib/compare/score'
import { itemMenu } from '@/lib/item-menu'
import { CLASS_LABEL, type BuildPart } from '@/lib/ships/build'
import type { ShipBuild } from '@/lib/ships/build-store'
import type { PartView } from '@/lib/ships/upgrades'
import { compact, num, plural } from '@/lib/ui'
import type { FitCard } from './types'

type T = ReturnType<typeof useT>
const pips = (n: number) => `${num(n, n % 1 ? 1 : 0)} ${plural(n, 'pip')}`

// the key figures of a part put in place of the stock one, as lib/ships/fit.ts gives the stock cards theirs
function partStats(p: Pick<BuildPart, 'type' | 'stats' | 'pw'>, t: T): FitCard['stats'] {
  const st = p.stats
  const out: FitCard['stats'] = []
  if (p.pw && p.type !== 'power') out.push(['boost', pips(p.pw[1]), t('Énergie consommée à pleine puissance')])
  if (p.type === 'gun' && st.range) out.push(['range', `${num(st.range)} m`, t('Portée')])
  if (p.type === 'missile') {
    if (st.oDmg) out.push(['missile', `${num(st.oDmg)} ${t('dégâts')}`, t('Dégâts')])
    if (st.oSpeed) out.push(['speed', `${num(st.oSpeed)} m/s`, t('Vitesse')])
  }
  if (p.type === 'power' && st.segments) out.push(['boost', `${num(st.segments)} ${t('seg.')}`, t('Énergie produite')])
  if (p.type === 'cooler' && st.coolant) out.push(['cooler', `${num(st.coolant)} ${t('froid')}`, t('Refroidissement')])
  if (p.type === 'shield') {
    if (st.hp) out.push(['shield', `${num(st.hp)} ${t('PV')}`, t('Points de bouclier')])
    if (st.regen) out.push(['agility', `${num(st.regen)}/s`, t('Régénération')])
  }
  if (p.type === 'quantum') {
    if (st.qSpeed) out.push(['quantum', `${num(st.qSpeed, 1)} Mm/s`, t('Vitesse quantique')])
    if (st.qSpool) out.push(['spool', `${num(st.qSpool, 1)} s`, t('Mise en route')])
  }
  if (p.type === 'radar' && st.aimMax) out.push(['range', `${num(st.aimMax)} m`, t('Assistance de visée')])
  if (p.type !== 'gun' && p.type !== 'missile' && st.em) out.push(['em', compact(st.em), t('Signature EM')])
  return out
}

const TYPES = new Set(['gun', 'missile', 'power', 'shield', 'cooler', 'quantum', 'radar'])

// the build's slug on a card's slot when not stock, for the whole slot or one mount of a split one
function pickedOn(c: FitCard, b: ShipBuild, unit?: number): string | undefined {
  if (c.slot == null || !b.d) return undefined
  const pick = b.picks[c.slot]
  const slug = Array.isArray(pick) ? (unit != null ? pick[unit] : undefined) : pick
  return slug && slug !== b.d.slots[c.slot]?.stock ? slug : undefined
}

// a swapped hardpoint's card with the chosen part's name, picture and figures; null for the stock one
export function swapped(c: FitCard, kind: string, b: ShipBuild, t: T, unit?: number): FitCard | null {
  const on = pickedOn(c, b, unit)
  const p: BuildPart | PartView | undefined = (on && b.d ? b.d.parts[on] : undefined) ?? (c.upgrade && unit == null ? b.extra[c.upgrade.id] : undefined)
  if (!p) return null
  const type = ('type' in p ? p.type : TYPES.has(kind) ? kind : null) as BuildPart['type'] | null
  return {
    ...c,
    name: p.name,
    href: ('href' in p && p.href) || `/components/${p.slug}`,
    size: p.size,
    grade: p.grade,
    cls: p.class ? t(CLASS_LABEL[p.class] ?? p.class) : null,
    image: p.image,
    stats: type ? partStats({ type, stats: p.stats, pw: 'pw' in p ? p.pw : undefined }, t) : [],
    dps: type === 'gun' ? p.stats.dps : undefined,
    menu:
      'type' in p
        ? itemMenu({
            compare: partRef(p, p.type),
            cart: p.offers.length
              ? { key: `component:${p.slug}`, kind: 'component', name: p.name, href: `/components/${p.slug}`, image: p.image, offers: p.offers, for: b.d?.name }
              : null,
            plan: p.plan ?? null,
          })
        : itemMenu({ compare: p.compare ?? null, cart: p.cart, plan: p.plan ?? null }),
  }
}
