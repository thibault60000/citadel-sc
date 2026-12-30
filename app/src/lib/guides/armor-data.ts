import { intlLocale } from '@/i18n/runtime'
import { components, ships } from '@/lib/data'
import type { DamageKind, GunFamily, LabGun, LabShip, ShieldClass, SizeTier } from './armor'

// server only, the snapshots are on disk

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const familyOf = (damage: string | undefined): GunFamily =>
  /scatter/i.test(damage ?? '') ? 'scatter' : /repeater|gatling/i.test(damage ?? '') ? 'rapid' : /cannon|mass driver/i.test(damage ?? '') ? 'cannon' : 'other'
const kindOf = (damage: string | undefined): DamageKind | null => (/physical/i.test(damage ?? '') ? 'physical' : /energy/i.test(damage ?? '') ? 'energy' : null)

export function labShips(): LabShip[] {
  const seen = new Set<string>()
  const out: LabShip[] = []
  for (const s of ships()) {
    const a = s.armor
    if (s.kind !== 'ship' || !s.size || s.size > 6 || !a?.deflect?.physical || !a.deflect.energy) continue
    // variants that share every number read as duplicates
    const key = `${s.nameEn}-${a.deflect.physical}-${a.deflect.energy}-${a.hp}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      slug: s.slug,
      name: s.name,
      size: s.size,
      deflect: { physical: a.deflect.physical, energy: a.deflect.energy },
      through: { physical: a.physical ?? 1, energy: a.energy ?? 1 },
      wear: { physical: a.resist?.physical ?? 1, energy: a.resist?.energy ?? 1 },
      armorHp: a.hp,
      shieldHp: s.shield?.hp ?? null,
    })
  }
  return out.sort((x, y) => x.name.localeCompare(y.name, intlLocale()))
}

export function labGuns(): LabGun[] {
  const out: LabGun[] = []
  const seen = new Set<string>()
  for (const c of components().components) {
    const st = c.stats
    const kind = kindOf(st?.damage)
    if (c.type !== 'gun' || !st?.hit || !kind || c.size > 10 || seen.has(c.name)) continue
    seen.add(c.name)
    out.push({
      slug: c.slug,
      name: c.name,
      size: c.size,
      kind,
      family: familyOf(st.damage),
      hit: st.hit,
      pellets: st.pellets ?? 1,
      dps: st.dps ?? null,
      pen: st.pen ?? null,
      sold: c.shops.length > 0,
    })
  }
  return out.sort((a, b) => a.size - b.size || a.name.localeCompare(b.name, intlLocale()))
}

export function sizeTiers(list = labShips()): SizeTier[] {
  const out: SizeTier[] = []
  for (let size = 1; size <= 6; size++) {
    const xs = list.filter((s) => s.size === size)
    if (!xs.length) continue
    const spread = (k: DamageKind) => {
      const v = xs.map((s) => s.deflect[k])
      return { min: Math.min(...v), mid: Math.round(median(v)), max: Math.max(...v) }
    }
    const hp = xs.map((s) => s.armorHp).filter((x): x is number => !!x)
    // up to three examples near the median, one per name family
    const mid = median(xs.map((s) => s.deflect.physical))
    const family = (n: string) => n.split(' ').slice(0, 2).join(' ')
    const examples: string[] = []
    for (const s of [...xs].sort((a, b) => Math.abs(a.deflect.physical - mid) - Math.abs(b.deflect.physical - mid)))
      if (examples.length < 3 && !examples.some((e) => family(e) === family(s.name))) examples.push(s.name)
    out.push({ size, n: xs.length, physical: spread('physical'), energy: spread('energy'), armorHp: hp.length ? Math.round(median(hp)) : null, examples })
  }
  return out
}

// pool and regeneration against same-size generators (100 = the middle one), and the delays after a hit and
// after collapsing
export function shieldClasses(): ShieldClass[] {
  const list = components().components.filter((c) => c.type === 'shield' && c.class && c.stats?.hp && c.stats.regen && c.stats.delay && c.stats.down)
  const mid = (size: number, k: 'hp' | 'regen') => median(list.filter((c) => c.size === size).map((c) => c.stats![k]!))
  const acc = new Map<string, { hp: number[]; regen: number[]; delay: number[]; down: number[] }>()
  for (const c of list) {
    const st = c.stats!
    const a = acc.get(c.class!) ?? { hp: [], regen: [], delay: [], down: [] }
    a.hp.push(st.hp! / mid(c.size, 'hp'))
    a.regen.push(st.regen! / mid(c.size, 'regen'))
    a.delay.push(st.delay!)
    a.down.push(st.down!)
    acc.set(c.class!, a)
  }
  const order = ['stealth', 'competition', 'civilian', 'industrial', 'military']
  return [...acc]
    .map(([cls, a]) => ({
      cls,
      n: a.delay.length,
      hp: Math.round(median(a.hp) * 100),
      regen: Math.round(median(a.regen) * 100),
      delay: Math.round(median(a.delay) * 10) / 10,
      down: Math.round(median(a.down) * 10) / 10,
    }))
    .sort((x, y) => order.indexOf(x.cls) - order.indexOf(y.cls))
}
