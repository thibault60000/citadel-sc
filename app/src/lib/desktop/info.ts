// quick sheets of the desktop app's search, looked up by page address. Call inside withLang(); null means the app
// opens the site instead
import { commodityInfo, components, crafting, gear, mining, ships, starmap, trade } from '../data'
import { career, microScu, nb, num, PIECE_LABEL, RARITY_GEAR, RARITY_ORE, uec, weaponType } from '../ui'
import { BODY_LABEL, KIND_LABEL as PLACE_KIND } from '../starmap/needs'
import { shipUrlSlug } from '../ships/url'
import { gameName } from '../game-name'
import { t } from '@/i18n/runtime'

import type { QuickFact, QuickSheet } from 'citadelle-app/core/lib/pack'

// same words as src/components/crafting.tsx
export const CRAFT_KIND: Record<string, string> = {
  helmet: 'Casque',
  core: 'Torse',
  arms: 'Bras',
  legs: 'Jambes',
  backpack: 'Sac à dos',
  undersuit: 'Combinaison',
  weapon: 'Arme',
  magazine: 'Chargeur',
  'ship-weapon': 'Arme de vaisseau',
  power: 'Centrale électrique',
  cooler: 'Refroidisseur',
  shield: 'Générateur de bouclier',
  quantum: 'Moteur quantique',
  radar: 'Radar',
  mining: 'Tête de minage',
  other: 'Divers',
}

const fact = (label: string, value: string | number | null | undefined): QuickFact | null =>
  value === null || value === undefined || value === '' || value === '—' ? null : { label: t(label), value: String(value) }
const facts = (...xs: (QuickFact | null)[]) => xs.filter((x): x is QuickFact => x !== null)
const short = (s: string | null | undefined, max = 280) => (s ? (s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s) : null)
// « Area 18 (Stanton) »; some places already carry the system
const at = (place: string, system: string) => (place.includes(system) ? place : `${place} (${system})`)
const cheapest = <S extends { price: number }>(shops: S[], line: (s: S) => string, n = 5) =>
  [...shops]
    .sort((a, b) => a.price - b.price)
    .slice(0, n)
    .map(line)

function ship(slug: string, href: string): QuickSheet | null {
  const s = ships().find((x) => shipUrlSlug(x.slug) === slug || x.slug === slug)
  if (!s) return null
  const crew = s.crew.min && s.crew.max && s.crew.max !== s.crew.min ? `${s.crew.min} – ${s.crew.max}` : (s.crew.max ?? s.crew.min)
  return {
    title: s.name,
    sub: [career(s.career) ?? (s.role ? t(s.role) : null), s.manufacturer].filter(Boolean).join(' · '),
    image: s.images[0] ?? null,
    facts: facts(
      fact('Taille', s.size),
      fact('Équipage', crew),
      fact('Soute', s.cargo ? `${num(s.cargo)} SCU` : null),
      fact('Vitesse SCM', s.speed?.scm ? `${num(s.speed.scm)} m/s` : null),
      fact('Vitesse max', s.speed?.max ? `${num(s.speed.max)} m/s` : null),
      fact('Bouclier', s.shield?.hp ? num(s.shield.hp) : null),
      fact('DPS pilote', s.dps.pilot ? num(s.dps.pilot) : null),
      fact('Stockage perso', s.storage ? microScu(s.storage) : null),
      fact('Prix en jeu', s.buy.length ? `${uec(Math.min(...s.buy.map((b) => b.price)))} aUEC` : null),
    ),
    where: s.buy.length ? { label: t('Où l’acheter'), items: cheapest(s.buy, (b) => `${b.place} · ${uec(b.price)} aUEC`) } : null,
    text: short(s.description),
    href,
  }
}

function gearSheet(slug: string, href: string): QuickSheet | null {
  const g = gear().find((x) => x.slug === slug)
  if (!g) return null
  const what = g.kind === 'armor' ? (g.piece ? t(PIECE_LABEL[g.piece]) : t('Armure')) : (weaponType(g.weapon?.type ?? null) ?? t('Arme'))
  const w = g.weapon
  const a = g.armor
  return {
    title: gameName(g.name, g.nameFr),
    sub: [what, g.manufacturer, g.rarity ? t(RARITY_GEAR[g.rarity]?.label) : null].filter(Boolean).join(' · '),
    image: g.thumb ?? g.image,
    facts: facts(
      fact('Dégâts', w?.damage ? num(w.damage, 1) : null),
      fact('DPS', w?.dps ? num(w.dps) : null),
      fact('Cadence', w?.rpm ? t('{n} tirs/min', { n: num(w.rpm) }) : null),
      fact('Portée', w?.rangeText ?? (w?.range ? `${num(w.range)} m` : null)),
      fact('Chargeur', w?.magazine),
      fact('Réduction des dégâts', a?.reduction ? `${num(a.reduction * (a.reduction < 1 ? 100 : 1))} %` : null),
      fact('Températures', a?.tempMin != null && a?.tempMax != null ? `${num(a.tempMin)} / ${num(a.tempMax)} °C` : null),
      fact('Stockage', a?.capacity ? microScu(a.capacity) : null),
      fact('Fabricable', g.craftable ? t('oui') : null),
      fact('Butin', g.lootable ? (short(g.loot, 90) ?? t('oui')) : null),
    ),
    where: g.shops.length ? { label: t('Où l’acheter'), items: cheapest(g.shops, (s) => `${s.place} · ${uec(s.price)} aUEC`) } : null,
    text: short(g.description),
    href,
  }
}

const PART_KIND: Record<string, string> = {
  shield: 'Bouclier',
  power: 'Générateur',
  cooler: 'Refroidisseur',
  quantum: 'Moteur quantique',
  radar: 'Radar',
  gun: 'Arme de vaisseau',
  missile: 'Missile',
}

const CLASS: Record<string, string> = {
  military: 'Militaire',
  civilian: 'Civil',
  industrial: 'Industriel',
  stealth: 'Furtif',
  competition: 'Compétition',
}

function part(slug: string, href: string): QuickSheet | null {
  const c = components().components.find((x) => x.slug === slug)
  if (!c) return null
  const s = c.stats ?? {}
  return {
    title: c.name,
    sub: [`${t(PART_KIND[c.type] ?? c.type)} S${c.size}`, c.grade ? t('Grade {g}', { g: c.grade }) : null, c.maker].filter(Boolean).join(' · '),
    image: c.image ?? null,
    facts: facts(
      fact('Taille', c.size),
      fact('Grade', c.grade),
      fact('Classe', c.class ? t(CLASS[c.class]) : null),
      fact('Points de bouclier', s.hp && c.type === 'shield' ? num(s.hp) : null),
      fact('Régénération', s.regen ? `${num(s.regen)} /s` : null),
      fact('Énergie produite', s.segments),
      fact('Refroidissement', s.coolant),
      fact('Vitesse quantique', s.qSpeed ? `${num(s.qSpeed, 1)} Mm/s` : null),
      fact('Temps de charge', s.qSpool ? `${num(s.qSpool, 1)} s` : null),
    ),
    where: c.shops.length ? { label: t('Où l’acheter'), items: cheapest(c.shops, (s) => `${s.shop ?? s.place} · ${uec(s.price)} aUEC`) } : null,
    text: null,
    href,
  }
}

const METHOD: Record<string, string> = { ship: 'Vaisseau', ground: 'Véhicule', fps: 'À la main' }

function ore(slug: string, href: string): QuickSheet | null {
  const o = mining().ores.find((x) => x.slug === slug)
  if (!o) return null
  const pic = (o.tradeRaw && commodityInfo(o.tradeRaw)?.image) || (o.tradeRefined && commodityInfo(o.tradeRefined)?.image) || null
  const best = [...o.spots].sort((a, b) => b.chance * b.maxPct - a.chance * a.maxPct)
  const sold = o.tradeRefined ? trade().commodities.find((c) => c.slug === o.tradeRefined) : undefined
  const top = sold?.sell.length ? Math.max(...sold.sell.map((s) => s.price)) : null
  return {
    title: t(o.name),
    sub: [t(RARITY_ORE[o.rarity]?.label), o.methods.map((m) => t(METHOD[m] ?? m)).join(', ')].filter(Boolean).join(' · '),
    image: pic,
    facts: facts(
      fact('Rareté', t(RARITY_ORE[o.rarity]?.label)),
      fact('Instabilité', num(o.instability)),
      fact('Résistance', `${num(o.resistance * (o.resistance <= 1 ? 100 : 1))} %`),
      fact('Gisements', nb(o.spots.length, 'gisement')),
      fact('Raffiné, revente max', top ? `${uec(top)} aUEC/SCU` : null),
    ),
    where: best.length
      ? {
          label: t('Où le miner'),
          items: best.slice(0, 6).map((s) => `${s.location} (${s.system}) · ${t(METHOD[s.method] ?? s.method)} · ${num(s.chance * 100)} %`),
        }
      : null,
    text: short(o.description),
    href,
  }
}

const SERVICES: [keyof import('../starmap/types').Services, string][] = [
  ['refinery', 'Raffinerie'],
  ['repair', 'Réparation'],
  ['refuel', 'Carburant'],
  ['trade', 'Commerce'],
  ['clinic', 'Clinique'],
  ['hab', 'Habitat'],
  ['freight', 'Fret'],
  ['armistice', 'Zone d’armistice'],
]

function place(slug: string, href: string): QuickSheet | null {
  const { places, bodies } = starmap()
  const p = places.find((x) => x.slug === slug)
  if (p) {
    const services = SERVICES.filter(([k]) => p.services[k]).map(([, l]) => t(l))
    return {
      title: t(p.name),
      sub: [t(PLACE_KIND[p.kind]), t(p.where), p.system].filter(Boolean).join(' · '),
      image: p.kind === 'outpost' ? null : p.image,
      facts: facts(
        fact('Système', p.system),
        fact('Services', services.join(', ')),
        fact('Plateformes', p.pads.join(', ')),
        fact('Vend des vaisseaux', p.shipShop ? nb(p.shipShop.ships.length, 'vaisseau', 'vaisseaux') : null),
        fact('Location de vaisseaux', p.rentals ? t('oui') : null),
      ),
      where: p.shops.length ? { label: t('Boutiques'), items: p.shops.slice(0, 8) } : null,
      text: short(p.description),
      href,
    }
  }
  const b = bodies.find((x) => x.slug === slug)
  if (!b) return null
  const here = places.filter((x) => x.body === b.slug)
  return {
    title: t(b.name),
    sub: `${t(BODY_LABEL[b.kind])} · ${b.system}`,
    image: b.image ?? null,
    facts: facts(
      fact('Système', b.system),
      fact('Lieux', here.length ? nb(here.length, 'lieu', 'lieux') : null),
      fact('Minerais', b.ores.map((o) => t(o.name)).join(', ')),
    ),
    where: here.length ? { label: t('Lieux'), items: here.slice(0, 8).map((x) => `${t(x.name)} · ${t(PLACE_KIND[x.kind])}`) } : null,
    text: short(b.description),
    href,
  }
}

function commodity(slug: string, href: string): QuickSheet | null {
  const c = trade().commodities.find((x) => x.slug === slug)
  if (!c) return null
  const info = commodityInfo(c.slug)
  const buy = [...c.buy].sort((a, b) => a.price - b.price)
  const sell = [...c.sell].sort((a, b) => b.price - a.price)
  return {
    title: t(c.name),
    sub: [t(c.kind), c.illegal ? t('illégal') : null].filter(Boolean).join(' · '),
    image: info?.image ?? info?.icon ?? null,
    facts: facts(
      fact('Achat le moins cher', buy[0] ? `${uec(buy[0].price)} aUEC · ${buy[0].place}` : null),
      fact('Revente la plus chère', sell[0] ? `${uec(sell[0].price)} aUEC · ${sell[0].place}` : null),
    ),
    where: sell.length ? { label: t('Où la revendre'), items: sell.slice(0, 5).map((s) => `${at(s.place, s.system)} · ${uec(s.price)} aUEC`) } : null,
    text: null,
    href,
  }
}

function blueprint(slug: string, href: string): QuickSheet | null {
  const b = crafting().blueprints.find((x) => x.slug === slug)
  if (!b) return null
  const mins = Math.round(b.seconds / 60)
  return {
    title: gameName(b.name, b.nameFr),
    sub: [t(CRAFT_KIND[b.kind]), b.manufacturer].filter(Boolean).join(' · '),
    image: b.image,
    facts: facts(
      fact('Taille', b.size),
      fact('Grade', b.grade),
      fact('Fabrication', b.seconds ? (mins >= 1 ? `${mins} min` : `${b.seconds} s`) : null),
      fact(
        'Matériaux',
        b.costs
          .map((c) => c.material)
          .filter((m, i, a) => a.indexOf(m) === i)
          .join(', '),
      ),
      fact('Réputation', b.rep ? `${b.rep.faction} · ${b.rep.rank}` : null),
    ),
    where: b.missions.length
      ? { label: t('Contrats qui le donnent'), items: b.missions.slice(0, 6).map((m) => [m.title, m.contractor].filter(Boolean).join(' · ')) }
      : null,
    text: short(b.description),
    href,
  }
}

const ROUTES: [RegExp, (slug: string, href: string) => QuickSheet | null][] = [
  [/^\/ships\/([^/?#]+)$/, ship],
  [/^\/gear\/([^/?#]+)$/, gearSheet],
  [/^\/components\/([^/?#]+)$/, part],
  [/^\/minerals\/([^/?#]+)$/, ore],
  [/^\/map\/([^/?#]+)$/, place],
  [/^\/trade\/([^/?#]+)$/, commodity],
  [/^\/crafting\/([^/?#]+)$/, blueprint],
]

export function quickSheet(href: string): QuickSheet | null {
  for (const [re, make] of ROUTES) {
    const m = re.exec(href)
    if (m) return make(decodeURIComponent(m[1]), href)
  }
  return null
}
