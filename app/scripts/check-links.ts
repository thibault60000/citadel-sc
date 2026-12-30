// lists the names the site shows that should open a page and do not
//   npx tsx scripts/check-links.ts [--json] [--list]
// --json prints { category: { total, missing, examples } } (for the data repository and /tracker), --list prints every miss
import { components, crafting, gear, mining, missions, starmap, trade, wikelo, wikeloFrench } from '../src/lib/data'
import { blueprintHref, commodityHref, gearHref, miningHref, oreHref, partHref, placeRef, shipHref, twinNames } from '../src/lib/links'

interface Check {
  label: string
  total: number
  missing: string[]
}

export function checkLinks(): Record<string, Check> {
  const out: Record<string, Check> = {}
  const add = (id: string, label: string, all: string[], ok: (x: string) => boolean) => {
    const uniq = [...new Set(all)]
    out[id] = { label, total: uniq.length, missing: uniq.filter((x) => !ok(x)).sort() }
  }
  const { bodies, places, systems } = starmap()
  const systemNames = new Set(systems.map((s) => s.name))
  const at = (name: string, system?: string | null) => placeRef(name, system)
  const split = (k: string) => k.split(' @ ') as [string, string | undefined]

  // gear shops, and each place's gear count against the shops that resolve to it
  const rows = gear().flatMap((g) => g.shops.map((s) => `${s.place} @ ${s.system}`))
  add('gear-shops', 'boutiques d’équipement → lieu', rows, (k) => Boolean(at(...split(k))))
  const counted = new Map<string, number>()
  for (const g of gear())
    for (const s of g.shops) {
      const h = at(s.place, s.system)?.href
      if (h) counted.set(h, (counted.get(h) ?? 0) + 1)
    }
  add(
    'gear-count',
    'lieux dont le nombre d’équipements ne colle pas',
    places.map((p) => p.slug),
    (slug) => (places.find((p) => p.slug === slug)!.gear ?? 0) === (counted.get(`/map/${slug}`) ?? 0),
  )

  // trade terminals and component shops
  const tradeRows = trade().commodities.flatMap((c) => [...c.buy, ...c.sell].map((r) => `${r.place} @ ${r.system}`))
  add('trade-places', 'terminaux de commerce → lieu', tradeRows, (k) => Boolean(at(...split(k))))
  const partRows = components().components.flatMap((c) => (c.shops ?? []).map((s: { place: string; system: string }) => `${s.place} @ ${s.system}`))
  add('component-places', 'boutiques de composants → lieu', partRows, (k) => Boolean(at(...split(k))))

  // an ore spot counts when the world it resolves to lists the ore
  const ores = mining().ores
  const spotRows = ores.flatMap((o) => o.spots.map((s) => `${o.slug} | ${s.location} @ ${s.system}`))
  add('ore-spots', 'gisements absents de la carte', spotRows, (k) => {
    const [ore, where] = k.split(' | ')
    const href = at(...split(where))?.href
    const b = href && bodies.find((x) => `/map/${x.slug}` === href)
    return Boolean(b && b.ores.some((o) => o.slug === ore))
  })
  const onMap = new Set(bodies.flatMap((b) => b.ores.map((o) => o.slug)))
  add(
    'ores-on-map',
    'minerais sur aucun astre',
    ores.map((o) => o.slug),
    (s) => onMap.has(s),
  )
  add(
    'ore-locations',
    'lieux de gisement sans page',
    ores.flatMap((o) => o.spots.map((s) => `${s.location} @ ${s.system}`)),
    (k) => Boolean(at(...split(k))),
  )
  const mats = crafting().materials
  add(
    'material-places',
    'lieux des matériaux de fabrication',
    mats.flatMap((m) => [m.buy ? `${m.buy.place} @ ${m.buy.system}` : null, ...m.spots.map((s) => `${s.location} @ ${s.system}`)].filter(Boolean) as string[]),
    (k) => Boolean(at(...split(k))),
  )

  // blueprints
  const bps = crafting().blueprints
  // the item's page, else the gun of a magazine or the set of a base model ("Oracle Helmet")
  const made = (b: (typeof bps)[number]) =>
    Boolean(
      b.gearSlug ||
      b.partSlug ||
      b.weaponSlug ||
      b.setSlug ||
      partHref(b.name) ||
      gearHref(b.name) ||
      miningHref(b.name) ||
      shipHref(b.name) ||
      commodityHref(b.name),
    )
  add(
    'blueprint-items',
    'plans sans fiche d’objet',
    bps.map((b) => `${b.kind}: ${b.name}`),
    (k) => made(bps.find((b) => `${b.kind}: ${b.name}` === k)!),
  )
  const planned = new Set(bps.map((b) => b.gearSlug).filter(Boolean))
  add(
    'craftable-gear',
    'équipement fabricable sans plan',
    gear()
      .filter((g) => g.craftable)
      .map((g) => g.name),
    (n) => {
      const g = gear().find((x) => x.name === n)!
      return planned.has(g.slug) || Boolean(blueprintHref(g.name))
    },
  )
  const craftable = new Set(
    gear()
      .filter((g) => g.craftable)
      .map((g) => g.slug),
  )
  add(
    'blueprint-gear-flag',
    'plans d’équipement dont l’objet n’est pas marqué fabricable',
    bps.filter((b) => b.gearSlug).map((b) => b.name),
    (n) => craftable.has(bps.find((b) => b.name === n)!.gearSlug!),
  )
  const jobs = missions().missions
  add(
    'contract-blueprints',
    'plans des contrats absents de la fabrication',
    jobs.flatMap((m) => m.blueprints),
    (n) => Boolean(blueprintHref(n)),
  )

  // contract places; a whole system ("Système Pyro") has no page and is skipped
  const isSystem = (p: string) => systemNames.has(p.replace(/^Système\s+/, ''))
  add(
    'contract-places',
    'lieux des contrats (nom @ système)',
    jobs.flatMap((m) => [...m.places, ...m.destinations].filter((p) => !isSystem(p)).map((p) => `${p} @ ${m.systems.length === 1 ? m.systems[0] : ''}`)),
    (k) => {
      const [p, s] = split(k)
      return Boolean(at(p, s || null))
    },
  )

  // wikelo
  const w = wikelo()
  // the "same thing elsewhere" links of /items/<id>
  const twin = (n: string) => Boolean(shipHref(n) ?? miningHref(n) ?? gearHref(n) ?? partHref(n) ?? oreHref(n) ?? commodityHref(n) ?? blueprintHref(n))
  add(
    'wikelo-items',
    'objets Wikelo sans autre fiche',
    Object.values(w.items).map((i) => i.name),
    (n) => {
      const i = Object.values(w.items).find((x) => x.name === n)!
      return twinNames(i.name, i.nameFr).some(twin)
    },
  )
  add(
    'wikelo-places',
    'lieux des objets Wikelo',
    Object.values(w.items)
      .flatMap((i) => i.places)
      .filter((p) => !systemNames.has(p.replace(/\s+system$/i, ''))),
    (p) => Boolean(at(p)),
  )
  add(
    'wikelo-fr',
    'contrats Wikelo sans texte français',
    w.contracts.map((c) => c.name),
    (n) => Boolean(wikeloFrench(w.contracts.find((c) => c.name === n)!)),
  )
  // keep oreHref in use for the ore names of the materials
  add(
    'material-ores',
    'matériaux minés sans fiche minerai',
    mats.filter((m) => m.sources.includes('ship') || m.sources.includes('ground') || m.sources.includes('fps')).map((m) => m.name),
    (n) => {
      const m = mats.find((x) => x.name === n)!
      return Boolean(m.oreSlug || oreHref(m.name) || m.commoditySlug || m.link)
    },
  )
  return out
}

if (process.argv[1]?.endsWith('check-links.ts')) {
  const res = checkLinks()
  if (process.argv.includes('--json')) {
    const brief = Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { total: v.total, missing: v.missing.length, examples: v.missing.slice(0, 10) }]))
    console.log(JSON.stringify(brief, null, 2))
  } else {
    const list = process.argv.includes('--list')
    for (const [id, c] of Object.entries(res)) {
      console.log(`${String(c.missing.length).padStart(5)} / ${String(c.total).padEnd(5)} ${id.padEnd(20)} ${c.label}`)
      for (const m of c.missing.slice(0, list ? Infinity : 6)) console.log(`        · ${m}`)
    }
    console.log(`\n${Object.values(res).reduce((s, c) => s + c.missing.length, 0)} missing links in all`)
  }
}
