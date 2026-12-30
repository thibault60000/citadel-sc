// server side, for the dashboard builder's search (/api/dashboard)
import { contractImage, gearSets, mining, ships, shipImage, trade, wikelo, wikeloFrench, oreImage } from '../data'
import { ZONES } from '../contested/zones'
import { TIMERS } from '../timers/catalog'
import { RARITY_GEAR, RARITY_ORE } from '../ui'
import type { DashEntity } from './kinds'
import { t } from '@/i18n/runtime'

export function dashEntities(): DashEntity[] {
  const out: DashEntity[] = []
  for (const o of mining().ores)
    out.push({ kind: 'ore', id: o.slug, title: t(o.name), sub: t(RARITY_ORE[o.rarity]?.label ?? ''), image: oreImage(o.slug) ?? null, alias: o.nameEn })
  for (const c of trade().commodities)
    out.push({ kind: 'commodity', id: c.slug, title: t(c.name), sub: t(c.kind ?? ''), image: null, alias: [c.nameEn, c.code].filter(Boolean).join(' ') })
  for (const z of ZONES) out.push({ kind: 'zone', id: z.slug, title: t(z.name), sub: t(z.kicker), image: z.cover ?? null })
  // the player's timers are added in the browser (components/dashboard/builder.tsx)
  for (const tm of TIMERS) if (!tm.global) out.push({ kind: 'timer', id: tm.id, title: t(tm.name), sub: t(tm.where), image: null })
  for (const c of wikelo().contracts)
    out.push({
      kind: 'wikelo',
      id: c.id,
      title: t(wikeloFrench(c)?.title ?? c.name),
      sub: c.rewards[0]?.name ?? '',
      image: contractImage(c),
      alias: c.name,
    })
  for (const s of ships()) {
    const e = { id: s.slug, title: s.name, sub: [s.manufacturer, t(s.role)].filter(Boolean).join(' · '), image: shipImage(s) ?? null, alias: s.nameEn }
    out.push({ kind: 'ship', ...e })
    if (s.cargo && s.cargo > 0) out.push({ kind: 'routes', ...e, sub: `${s.cargo} SCU · ${s.manufacturer ?? ''}` })
  }
  for (const st of [...gearSets('weapon'), ...gearSets('armor')])
    out.push({
      kind: 'set',
      id: st.slug,
      title: st.family,
      sub: [st.kind === 'weapon' ? t('Arme') : t('Armure'), t(RARITY_GEAR[st.rarity ?? '']?.label)].filter(Boolean).join(' · '),
      image: st.image,
      alias: st.manufacturer ?? undefined,
    })
  return out
}
