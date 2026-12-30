import type { CommodityInfo } from '../commodities/types'
import type { Ore } from '../mining/types'
import type { TradeFile } from '../trade/types'
import { isCrate, snapshot } from './snapshot'
import { mining, oreForCommodity, oreImage } from './mining'

export function trade(): TradeFile {
  return snapshot<TradeFile>('trade.json', { commodities: [], routes: [] })
}

export function commodity(slug: string) {
  return trade().commodities.find((c) => c.slug === slug)
}

export function commodityInfo(slug: string): CommodityInfo | undefined {
  return snapshot<Record<string, CommodityInfo>>('commodities.json', {}, (all) => {
    // older snapshots may still have crates
    for (const info of Object.values(all)) if (isCrate(info.image)) info.image = null
    return all
  })[slug]
}

// own picture, else the ore's
export function commodityPhoto(slug: string): string | null {
  const own = commodityInfo(slug)?.image
  if (own) return own
  const o = oreForCommodity(slug)
  return (o && oreImage(o.slug)) ?? null
}

// a wikelo ingredient as an ore or a commodity
export function obtainFor(name: string): { ore?: Ore; commodity?: ReturnType<typeof commodity> } {
  const en = name.toLowerCase()
  const o = mining().ores.find((x) => x.nameEn.toLowerCase() === en || x.nameEn.toLowerCase().replace(/\s*\(.*\)$/, '') === en)
  const c = trade().commodities.find((x) => x.nameEn.toLowerCase() === en)
  return { ore: o ?? (c ? oreForCommodity(c.slug) : undefined), commodity: c }
}
