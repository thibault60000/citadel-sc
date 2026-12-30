import type { Blueprint, CraftingFile } from '../crafting/types'
import { snapshot } from './snapshot'
import { oreImage } from './mining'
import { commodityPhoto } from './trade'
import { gearSlugOf } from './gear'

export function crafting(): CraftingFile {
  return snapshot<CraftingFile>('crafting.json', { version: '', blueprints: [], materials: [] }, (f) => {
    for (const b of f.blueprints) if (b.manufacturer && /^unknown$|placeholder/i.test(b.manufacturer)) b.manufacturer = null
    for (const m of f.materials) m.image = oreImage(m.oreSlug) ?? (m.commoditySlug ? commodityPhoto(m.commoditySlug) : null)
    return f
  })
}

export function blueprint(slug: string): Blueprint | undefined {
  return crafting().blueprints.find((b) => b.slug === slug)
}

export function blueprintForGear(gearSlug: string): Blueprint | undefined {
  const all = crafting().blueprints
  return all.find((b) => b.gearSlug === gearSlug) ?? all.find((b) => b.gearSlug != null && gearSlugOf(b.gearSlug) === gearSlug)
}
