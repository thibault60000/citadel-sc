import type { MiningFile, Ore } from '../mining/types'
import { harvestName } from '../mining/harvest'
import type { MiningGearFile } from '../mining/gear-types'
import type { SalvageGearFile } from '../salvage/gear-types'
import type { OreImageCredit } from '../mining/image-types'
import { imageOrigin } from '../images/registry'
import { fill, snapshot } from './snapshot'
import { commodityInfo } from './trade'

export function mining(): MiningFile {
  return snapshot<MiningFile>('mining.json', { version: '', ores: [], harvestables: [] })
}

export function ore(slug: string): Ore | undefined {
  return mining().ores.find((o) => o.slug === slug)
}

// The "-ore" / "-raw" suffix may be missing or differ ("quantainium" for "quantainium-raw", "jaclium-ore" for "jaclium")
const oreBase = (slug: string) => slug.replace(/-(ore|raw)$/, '')
export function oreImage(slug: string | null | undefined): string | undefined {
  if (!slug) return undefined
  const all = snapshot<Record<string, string>>('ore-images.json', {})
  if (all[slug]) return all[slug]
  const o = mining().ores.find((x) => oreBase(x.slug) === oreBase(slug))
  return o ? all[o.slug] : undefined
}

// set when the picture is not a game capture
export function oreImageCredit(slug: string): OreImageCredit | undefined {
  return snapshot<Record<string, OreImageCredit>>('ore-image-credits.json', {})[slug]
}

// the commodity's white in-game glyph, not the logo its whole family shares
const FAMILY_LOGO = /\/(Metal|Mineral)_256\.svg|\/(Vice|Food|Medical|Scrap|Consumer)\.svg|\/Waste_icon\.svg|\/Inv_Icon_Gas\.svg/i
export function oreIcon(o: Ore): string | undefined {
  for (const s of [o.tradeRaw, o.tradeRefined]) {
    const icon = s ? commodityInfo(s)?.icon : null
    if (icon && !FAMILY_LOGO.test(imageOrigin(icon))) return icon
  }
  return undefined
}

export function oreForCommodity(slug: string): Ore | undefined {
  return mining().ores.find((o) => o.tradeRefined === slug || o.tradeRaw === slug || o.slug === slug)
}

export function harvestFor(slug: string) {
  return mining().harvestables.filter((h) => {
    const key = harvestName(h.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
    return slug.startsWith(key) || key.startsWith(slug)
  })
}

export function salvageGear(): SalvageGearFile {
  return snapshot<SalvageGearFile>('salvage-gear.json', { version: '', heads: [], beams: [], modules: [] }, (f) => f)
}

export function miningGear(): MiningGearFile {
  const empty: MiningGearFile = { version: '', lasers: [], modules: [], gadgets: [], vehicles: [], handTools: [], pods: [], wear: [] }
  return snapshot<MiningGearFile>('mining-gear.json', empty, (f) => {
    // older snapshots have no pods or wear
    f.pods ??= []
    f.wear ??= []
    for (const x of [...f.lasers, ...f.modules, ...f.gadgets, ...f.handTools, ...f.pods]) if (!x.image) x.image = fill('mining', x.slug)
    return f
  })
}
