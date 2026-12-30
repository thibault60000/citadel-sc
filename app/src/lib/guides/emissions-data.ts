import { intlLocale } from '@/i18n/runtime'
import { components, ships } from '@/lib/data'
import { ARMOR, PART_TYPES, type PartAverage, type SigShip } from './emissions'

// server only, the snapshot is on disk

export function sigShips(): SigShip[] {
  const seen = new Set<string>()
  const out: SigShip[] = []
  for (const s of ships()) {
    const g = s.signature
    if (!g?.em || !g.ir || !g.cs || !s.size || s.size > 6) continue
    // variants that share every number read as duplicates in a ranking
    const key = `${g.em}-${g.ir}-${g.cs}-${s.size}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      slug: s.slug,
      name: s.name,
      size: s.size,
      role: s.role ?? '',
      em: g.emIdle ?? g.em,
      emQd: Math.max(g.em, g.emIdle ?? 0),
      ir: g.ir,
      cs: g.cs,
      armor: ARMOR[s.slug] ?? 1,
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, intlLocale()))
}

// mean EM (and IR for coolers) per part type, size and class, sizes 1 and 2 where every class exists
export function partAverages(): PartAverage[] {
  const acc = new Map<string, { em: number[]; ir: number[] }>()
  for (const c of components().components) {
    if (!c.class || !c.stats?.em || c.size > 2 || !PART_TYPES.some((t) => t.id === c.type)) continue
    const k = `${c.type}|${c.size}|${c.class}`
    const a = acc.get(k) ?? { em: [], ir: [] }
    a.em.push(c.stats.em)
    if (c.stats.ir) a.ir.push(c.stats.ir)
    acc.set(k, a)
  }
  const mean = (v: number[]) => Math.round(v.reduce((s, x) => s + x, 0) / v.length)
  return [...acc].map(([k, a]) => {
    const [type, size, cls] = k.split('|')
    return { type, size: Number(size), cls, em: mean(a.em), ir: a.ir.length ? mean(a.ir) : null, n: a.em.length }
  })
}
