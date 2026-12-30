// mining equipment catalogue (heads, modules, gadgets, ore pods, hand tools) with plain French stats, the vehicles
// each fits and the ores worth buying it for. Miner armour lives in the armour catalogue; `minerWear` only points at it
import { gear, gearSets, mining, miningGear } from '../data'
import { nb } from '../ui'
import type { Gear } from '../gear/types'
import type { MiningGadget, MiningHandTool, MiningLaser, MiningModule, MiningPod, MiningShop, MiningVehicle } from './gear-types'
import { obtainPlan, shownPower } from './obtain'
import type { Ore } from './types'
import { intlLocale, t } from '@/i18n/runtime'

export type GearEntry =
  | { kind: 'laser'; slug: string; name: string; it: MiningLaser }
  | { kind: 'module'; slug: string; name: string; it: MiningModule }
  | { kind: 'gadget'; slug: string; name: string; it: MiningGadget }
  | { kind: 'pod'; slug: string; name: string; it: MiningPod }
  | { kind: 'tool'; slug: string; name: string; it: MiningHandTool }

let entries: GearEntry[] | null = null

export function gearEntries(): GearEntry[] {
  if (entries) return entries
  const g = miningGear()
  entries = [
    ...g.lasers.map((it) => ({ kind: 'laser' as const, slug: it.slug, name: it.name, it })),
    ...g.modules.map((it) => ({ kind: 'module' as const, slug: it.slug, name: it.name, it })),
    ...g.gadgets.map((it) => ({ kind: 'gadget' as const, slug: it.slug, name: it.name, it })),
    ...g.pods.map((it) => ({ kind: 'pod' as const, slug: it.slug, name: it.name, it })),
    ...g.handTools.map((it) => ({ kind: 'tool' as const, slug: it.slug, name: it.name, it })),
  ]
  return entries
}

export const gearEntry = (slug: string) => gearEntries().find((e) => e.slug === slug)

export function kindLabel(e: GearEntry | WearEntry): string {
  if (e.kind === 'laser') return t('Tête de minage S{size}', { size: e.it.size })
  if (e.kind === 'module') return e.it.kind === 'active' ? t('Module actif') : t('Module passif')
  if (e.kind === 'pod') return t('Cuve à minerai')
  if (e.kind === 'wear') return e.set ? t('Armure de mineur') : t('Sac à dos')
  return e.kind === 'gadget' ? t('Gadget') : t('Outil à main')
}

export const gearIcon = (e: GearEntry | WearEntry) =>
  e.kind === 'gadget' ? 'i-hex' : e.kind === 'tool' ? 'i-target' : e.kind === 'pod' ? 'i-box' : e.kind === 'wear' ? 'i-helmet' : 'i-chip'

// what the size of a head means in game (French: translated where it is shown)
export const SIZE_HINT: Record<number, string> = {
  0: 'Pour les véhicules au sol : ROC et ATLS GEO',
  1: 'Pour le Prospector et le Golem',
  2: 'Pour le MOLE, sur chacune de ses têtes',
}

// ------------------------------------------------------------------- stats --

interface StatLine {
  label: string
  value: string
  tone: 'good' | 'bad' | 'neutral'
  hint: string
}

const signed = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} %`
const n = (v: number) => v.toLocaleString(intlLocale(), { maximumFractionDigits: v < 10 ? 2 : 0 })

// every signed modifier, which way is better and its effect on the rock or the laser (labels translated where read)
const MODS: { key: string; label: string; better: 'lower' | 'higher'; say: (v: number, a: string) => string }[] = [
  {
    key: 'power',
    label: 'Puissance du laser',
    better: 'higher',
    say: (v, a) =>
      v > 0
        ? t('Le laser chauffe {a} plus fort : il vient à bout de rochers plus gros.', { a })
        : t('Le laser chauffe {a} moins fort : plus doux, mais casse moins.', { a }),
  },
  {
    key: 'extractPower',
    label: 'Puissance d’extraction',
    better: 'higher',
    say: (v, a) =>
      v > 0 ? t('Le rayon d’extraction aspire le minerai {a} plus vite.', { a }) : t('Le rayon d’extraction aspire le minerai {a} moins vite.', { a }),
  },
  {
    key: 'resistance',
    label: 'Résistance du rocher',
    better: 'lower',
    say: (v, a) =>
      v < 0
        ? t('Le rocher résiste {a} de moins : il se fracture plus facilement.', { a })
        : t('Le rocher résiste {a} de plus : il est plus dur à casser.', { a }),
  },
  {
    key: 'instability',
    label: 'Instabilité',
    better: 'lower',
    say: (v, a) =>
      v < 0
        ? t('La jauge de charge s’agite {a} de moins : plus facile de rester dans la zone verte.', { a })
        : t('La jauge s’agite {a} de plus : elle file plus vite vers le rouge.', { a }),
  },
  {
    key: 'optimalWindow',
    label: 'Zone verte',
    better: 'higher',
    say: (v, a) =>
      v > 0
        ? t('La zone verte de la jauge est {a} plus large : plus facile de viser juste.', { a })
        : t('La zone verte de la jauge est {a} plus étroite : il faut être plus précis.', { a }),
  },
  {
    key: 'optimalRate',
    label: 'Vitesse de charge',
    better: 'higher',
    say: (v, a) =>
      v > 0
        ? t('Une fois dans la zone verte, la charge monte {a} plus vite.', { a })
        : t('Une fois dans la zone verte, la charge monte {a} moins vite.', { a }),
  },
  {
    key: 'shatter',
    label: 'Dégâts de fracture',
    better: 'lower',
    say: (v, a) =>
      v < 0
        ? t('Quand le rocher éclate, le vaisseau tout proche encaisse {a} de dégâts en moins.', { a })
        : t('Quand le rocher éclate, le vaisseau tout proche encaisse {a} de dégâts en plus.', { a }),
  },
  {
    key: 'inert',
    label: 'Matière inerte',
    better: 'lower',
    say: (v, a) =>
      v < 0
        ? t('{a} de matière sans valeur en moins dans la soute : plus de place pour le minerai.', { a })
        : t('{a} de matière sans valeur en plus dans la soute.', { a }),
  },
  {
    key: 'overcharge',
    label: 'Surcharge',
    better: 'lower',
    say: (v, a) =>
      v < 0
        ? t('La zone rouge se remplit {a} moins vite : plus de marge avant l’explosion.', { a })
        : t('La zone rouge se remplit {a} plus vite : moins de marge avant l’explosion.', { a }),
  },
  {
    key: 'cluster',
    label: 'Regroupement des fragments',
    better: 'higher',
    say: (v, a) =>
      v > 0
        ? t('Après la fracture, les morceaux sont {a} plus groupés : moins de trajet pour tout récupérer.', { a })
        : t('Après la fracture, les morceaux sont {a} plus dispersés.', { a }),
  },
]

// a pod holds SCU; the ATLS GEO one a tenth of it, read in cSCU
export const scuText = (v: number) => (v < 1 ? `${n(v * 100)} cSCU` : `${n(v)} SCU`)

// heads carry their power as raw numbers, not as a change: `skip` leaves those out
function modifierLines(it: object, skip: string[] = []): StatLine[] {
  const rec = it as Record<string, number | null | undefined>
  return MODS.flatMap((m) => {
    const v = skip.includes(m.key) ? null : rec[m.key]
    if (v == null || v === 0) return []
    const good = m.better === 'lower' ? v < 0 : v > 0
    return [
      {
        label: t(m.label),
        value: signed(v),
        tone: good ? ('good' as const) : ('bad' as const),
        hint: m.say(v, `${Math.abs(v).toLocaleString(intlLocale())} %`),
      },
    ]
  })
}

// the head's numbers, then what it does to the rock
export function statLines(e: GearEntry): StatLine[] {
  if (e.kind === 'laser') {
    const l = e.it
    const ratio = l.powerMax ? shownPower(l) / l.powerMax : 1
    const out: StatLine[] = []
    if (l.powerMax != null)
      out.push({
        label: t('Puissance de minage'),
        value: l.powerMin != null ? t('{min} à {max}', { min: n(l.powerMin * ratio), max: n(shownPower(l)) }) : n(shownPower(l)),
        tone: 'neutral',
        hint:
          l.size === 0
            ? t('La force du laser des véhicules au sol, sur sa propre échelle : elle ne se compare pas aux têtes S1 et S2 des vaisseaux.')
            : t(
                'La force du laser, des gaz au minimum jusqu’à plein gaz, telle que l’affiche le jeu. Plus elle est haute, plus le laser casse de gros rochers.',
              ),
      })
    if (l.extractPower != null)
      out.push(
        l.size === 0
          ? {
              label: t('Débit d’extraction'),
              value: `${n(l.extractPower)} cSCU/s`,
              tone: 'neutral',
              hint: t('La vitesse à laquelle le véhicule aspire les gemmes une fois le gisement cassé.'),
            }
          : {
              label: t('Puissance d’extraction'),
              value: n(l.extractPower),
              tone: 'neutral',
              hint: t('La force du rayon qui aspire les fragments dans la soute : plus elle est haute, plus on remplit vite.'),
            },
      )
    if (l.optimalRange != null)
      out.push({
        label: t('Portée idéale'),
        value: `${n(l.optimalRange)} m${l.maxRange ? ` (${t('max {n} m', { n: n(l.maxRange) })})` : ''}`,
        tone: 'neutral',
        hint: t('La distance au rocher où le laser donne toute sa puissance. Au-delà, il faiblit jusqu’à la portée maximale.'),
      })
    out.push({
      label: t('Emplacements de module'),
      value: String(l.moduleSlots),
      tone: 'neutral',
      hint: l.moduleSlots
        ? t('On peut y ajouter {modules} pour changer son comportement.', { modules: nb(l.moduleSlots, 'module') })
        : t('Aucun module : la tête s’utilise telle quelle.'),
    })
    return [...out, ...modifierLines(l, ['power', 'extractPower'])]
  }
  if (e.kind === 'module') {
    const m = e.it
    const out = modifierLines(m)
    if (m.kind === 'active')
      out.push({
        label: t('Charges'),
        value: `${m.uses ?? '?'} × ${m.duration ?? '?'} s`,
        tone: 'neutral',
        hint: t('Se déclenche à la main pendant le minage : {uses} utilisations de {seconds} secondes, puis le module est vide.', {
          uses: m.uses ?? '?',
          seconds: m.duration ?? '?',
        }),
      })
    else out.push({ label: t('Fonctionnement'), value: t('Permanent'), tone: 'neutral', hint: t('Toujours actif dès qu’il est monté sur la tête.') })
    return out
  }
  if (e.kind === 'pod') {
    const p = e.it
    const out: StatLine[] = [
      {
        label: t('Capacité'),
        value: scuText(p.capacity),
        tone: 'neutral',
        hint:
          p.capacity < 1
            ? t('Les gemmes et le minerai qu’elle garde : une poignée, à part de l’inventaire du pilote.')
            : t('Le minerai qu’elle peut contenir. La soute à minerai du véhicule, c’est la somme de ses cuves.'),
      },
    ]
    const vs = miningGear().vehicles
    for (const v of p.vehicles) {
      const veh = vs.find((x) => x.slug === v.slug)
      // a paint or reward copy (Alliance) reads like its hull
      if (!veh || v.count < 1 || vs.some((o) => o !== veh && veh.slug.startsWith(`${o.slug}-`))) continue
      const total = p.capacity * v.count
      const more = total > (veh.cargo ?? 0)
      out.push({
        label: t('Sur {vehicle}', { vehicle: veh.name }),
        value: `${v.count} × ${n(p.capacity)} = ${scuText(total)}`,
        tone: v.stock ? 'neutral' : more ? 'good' : 'bad',
        hint: v.stock
          ? v.count > 1
            ? t('Livrée d’origine : chacun de ses {n} emplacements de cuve en porte une.', { n: v.count })
            : t('Livrée d’origine : son emplacement de cuve la porte.')
          : more
            ? t('À la place des cuves d’origine ({n} SCU en tout) : plus de place pour le minerai.', { n: n(veh.cargo ?? 0) })
            : t('À la place des cuves d’origine ({n} SCU en tout) : moins de place qu’à l’origine.', { n: n(veh.cargo ?? 0) }),
      })
    }
    if (p.health != null)
      out.push({
        label: t('Solidité'),
        value: t('{n} PV', { n: n(p.health) }),
        tone: 'neutral',
        hint: t('Les dégâts que la cuve encaisse avant de céder, avec son minerai.'),
      })
    if (p.mass != null) out.push({ label: t('Masse à vide'), value: `${n(p.mass)} kg`, tone: 'neutral', hint: t('Le poids de la cuve seule, sans minerai.') })
    return out
  }
  if (e.kind === 'gadget')
    return [
      ...modifierLines(e.it),
      {
        label: t('Utilisation'),
        value: t('Sur le rocher'),
        tone: 'neutral',
        hint: t('Se pose à la main sur le rocher : il agit pour tous les lasers qui le visent, puis se perd à la fracture.'),
      },
    ]
  return []
}

// a mining vehicle by its hull: "Argo MOLE" -> "MOLE", "MISC Prospector Alliance" -> "Prospector"
export const shortVehicle = (name: string) => name.replace(/^(Argo|ARGO|MISC|Drake|Greycat)\s+/, '').replace(/\s+Alliance$/i, '')

// ------------------------------------------------------------- what for --

export function fitsOn(e: GearEntry): { v: MiningVehicle; stock: boolean }[] {
  const vs = miningGear().vehicles
  if (e.kind === 'laser') return vs.filter((v) => v.heads.some((h) => h.size === e.it.size)).map((v) => ({ v, stock: v.heads.some((h) => h.stock === e.slug) }))
  if (e.kind === 'module') return vs.filter((v) => v.heads.some((h) => h.size > 0)).map((v) => ({ v, stock: false }))
  if (e.kind === 'gadget') return vs.filter((v) => v.methods.includes('ship')).map((v) => ({ v, stock: false }))
  if (e.kind === 'pod')
    return e.it.vehicles.flatMap((x) => {
      const v = vs.find((o) => o.slug === x.slug)
      return v ? [{ v, stock: x.stock }] : []
    })
  return []
}

export const takesModules = () => miningGear().lasers.filter((l) => l.moduleSlots > 0)

let usage: Map<string, Ore[]> | null = null

// ores whose computed setups use this item (heads, modules, gadgets), ground heads and hand tools for what they mine
export function recommendedFor(slug: string): Ore[] {
  if (!usage) {
    const g = miningGear()
    const by = new Map<string, Set<Ore>>()
    const mark = (s: string, o: Ore) => by.set(s, (by.get(s) ?? new Set()).add(o))
    for (const o of mining().ores) {
      const plan = obtainPlan(o, g)
      for (const s of plan.setups) {
        mark(s.laser.slug, o)
        for (const m of s.modules) mark(m.slug, o)
        if (s.gadget) mark(s.gadget.slug, o)
      }
      if (plan.method === 'ground') for (const l of g.lasers.filter((x) => x.size === 0)) mark(l.slug, o)
      if (plan.method === 'fps') for (const t of g.handTools) mark(t.slug, o)
    }
    usage = new Map([...by].map(([k, v]) => [k, [...v].sort((a, b) => b.resistance - a.resistance || a.name.localeCompare(b.name))]))
  }
  return usage.get(slug) ?? []
}

export const byPrice = (shops: MiningShop[]) => shops.slice().sort((a, b) => a.price - b.price)

// the ore pods a ship carries and the ones its slots take as well (a paint or reward copy reads its hull's)
export function shipPods(slug: string): { stock: MiningPod | null; count: number; others: MiningPod[] } {
  const g = miningGear()
  const on = (s: string) => g.pods.filter((p) => p.vehicles.some((v) => v.slug === s))
  const base = on(slug).length ? slug : (g.vehicles.find((v) => slug.startsWith(`${v.slug}-`))?.slug ?? slug)
  const list = on(base)
  const stock = list.find((p) => p.vehicles.some((v) => v.slug === base && v.stock)) ?? null
  const count = stock?.vehicles.find((v) => v.slug === base)?.count ?? 0
  return { stock, count, others: list.filter((p) => p !== stock) }
}

// ------------------------------------------------------------- miner wear --

// armour or backpack the game says was made for miners; it stays in the armour catalogue, this only points at it
export interface WearEntry {
  kind: 'wear'
  slug: string
  name: string
  href: string
  // a whole armour set, or a backpack alone
  set: boolean
  it: { manufacturer: string | null; image: string | null; price: number | null; shops: { name: string }[] }
  // % of damage taken off, °C, storage in µSCU (core, legs and backpack together for a set; `pack` the backpack alone)
  protection: number | null
  tempMin: number | null
  tempMax: number | null
  storage: number | null
  pack: number | null
}

const cheapestOf = (gs: Gear[]) => {
  const prices = gs.flatMap((g) => g.shops.map((s) => s.price))
  return prices.length ? Math.min(...prices) : null
}

let wearCache: WearEntry[] | null = null

export function minerWear(): WearEntry[] {
  if (wearCache) return wearCache
  const sets = gearSets('armor')
  const all = gear()
  wearCache = miningGear().wear.flatMap((w): WearEntry[] => {
    const fam = all.filter((g) => g.kind === 'armor' && g.family === w.family)
    // the description on a helmet or a core speaks for the whole set, on a backpack for the backpack only
    const whole = w.pieces.some((p) => p === 'core' || p === 'helmet')
    const pieces = whole ? fam.filter((g) => g.piece !== 'undersuit') : fam.filter((g) => w.pieces.includes(g.piece ?? ''))
    if (!pieces.length) return []
    const of = (p: string) => pieces.filter((g) => g.piece === p)
    const cap = (p: string) => Math.max(0, ...of(p).map((g) => g.armor?.capacity ?? 0))
    const core = of('core')[0] ?? pieces[0]
    // a set takes every piece at its cheapest colour, a backpack its cheapest colour
    const each = [...new Set(pieces.map((g) => g.piece ?? ''))].map((k) => cheapestOf(of(k)))
    const price = each.every((x): x is number => x != null) ? each.reduce((a, b) => a + b, 0) : null
    const shops = [...new Set(pieces.flatMap((g) => g.shops.map((s) => `${s.place} · ${s.system}`)))].map((name) => ({ name }))
    const set = whole ? sets.find((s) => s.family === w.family) : undefined
    const sold = pieces.filter((g) => g.shops.length)
    const lead = sold.find((g) => !g.variant) ?? sold.sort((a, b) => (cheapestOf([a]) ?? 0) - (cheapestOf([b]) ?? 0))[0] ?? pieces[0]
    const name = whole ? w.family : pieces.every((g) => g.name === lead.name) ? lead.name : `${w.family} Backpack`
    const pic = pieces.find((g) => g.piece === (whole ? 'core' : 'backpack') && !g.variant && (g.thumb || g.image)) ?? pieces.find((g) => g.thumb || g.image)
    return [
      {
        kind: 'wear',
        slug: set?.slug ?? lead.slug,
        name,
        href: set ? `/gear/set/${set.slug}` : `/gear/${lead.slug}`,
        set: whole,
        it: { manufacturer: core.manufacturer, image: set?.image ?? pic?.thumb ?? pic?.image ?? null, price, shops },
        protection: whole ? (core.armor?.reduction ?? null) : null,
        tempMin: whole ? (core.armor?.tempMin ?? null) : null,
        tempMax: whole ? (core.armor?.tempMax ?? null) : null,
        storage: (whole ? cap('core') + cap('legs') + cap('backpack') : cap('backpack')) || null,
        pack: cap('backpack') || null,
      },
    ]
  })
  return wearCache
}
