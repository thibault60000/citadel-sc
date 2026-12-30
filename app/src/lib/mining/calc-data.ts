import type { CalcData } from '@/components/mining-calc/types'
import { commodity, mining, miningGear, oreImage } from '../data'
import { intlLocale, t } from '@/i18n/runtime'
import { placeHref } from '../links'

// only what the calculator needs (gear without shops, ores with their best refined price)
export function calcData(): CalcData {
  const gear = miningGear()
  const strip = <T extends { shops: unknown[] }>(x: T): T => ({ ...x, shops: [] })
  const best = (slug: string | null) => {
    const c = slug ? commodity(slug) : undefined
    const top = c?.sell.length ? c.sell.reduce((a, x) => (x.price > a.price ? x : a)) : null
    return top ? { price: top.price, place: top.place } : null
  }
  const m = mining()
  return {
    lasers: gear.lasers.map(strip),
    modules: gear.modules.map(strip),
    gadgets: gear.gadgets.map(strip),
    vehicles: gear.vehicles.filter((v) => v.methods.includes('ship')),
    ores: m.ores
      .filter((o) => o.methods.includes('ship'))
      .map((o) => ({
        slug: o.slug,
        name: t(o.name),
        resistance: Math.round(Math.max(o.resistance, 0) * 100),
        instability: Math.round(o.instability),
        image: oreImage(o.slug) ?? null,
        sell: best(o.tradeRefined),
        refineries: o.refineries,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, intlLocale())),
    refineries: (m.refineries ?? []).map((r) => r.name),
    refineryHrefs: Object.fromEntries((m.refineries ?? []).flatMap((r) => (placeHref(r.name) ? [[r.name, placeHref(r.name)!]] : []))),
  }
}
