// the "lines" view of the armour and weapon lists: columns and one row per set, model or piece
import { inWikelo, type GearSet } from '@/lib/data'
import type { Gear } from '@/lib/gear/types'
import type { TableCell, TableColumn, TableRow, Tone } from '@/lib/table/types'
import { PIECE_LABEL, RARITY_GEAR, RARITY_ORDER, WEIGHT_LABEL, microScu, num, weaponClass, weaponType } from '@/lib/ui'
import { refFor } from '@/lib/compare/build'
import { t } from '@/i18n/runtime'
import { gameName } from '@/lib/game-name'

const SOURCES_HINT = 'Loot, boutique, plan de fabrication (contrat), Wikelo, événement'
export const ARMOR_SET_COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Set' },
  { key: 'weight', label: 'Classe' },
  { key: 'rarity', label: 'Rareté' },
  { key: 'pieces', label: 'Pièces', numeric: true },
  { key: 'colors', label: 'Coloris', numeric: true, minor: true },
  { key: 'reduction', label: 'Réduction', numeric: true, hint: 'Réduction des dégâts du torse' },
  { key: 'maker', label: 'Fabricant', minor: true, wrap: true },
  {
    key: 'price',
    label: 'Prix du set',
    numeric: true,
    hint: 'aUEC, la version la moins chère de chaque pièce (pièces vendues / pièces du set si incomplet)',
  },
  { key: 'sources', label: 'Obtention', minor: true, wrap: true, hint: SOURCES_HINT },
]
export const ARMOR_COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Pièce' },
  { key: 'piece', label: 'Type' },
  { key: 'set', label: 'Set', minor: true },
  { key: 'weight', label: 'Classe' },
  { key: 'rarity', label: 'Rareté' },
  { key: 'reduction', label: 'Réduction', numeric: true, hint: 'Réduction des dégâts' },
  { key: 'temp', label: 'Température', numeric: true, minor: true, hint: 'Plage supportée en °C, triée par amplitude' },
  { key: 'capacity', label: 'Stockage', numeric: true, minor: true },
  { key: 'price', label: 'Prix', numeric: true, hint: 'aUEC, boutique la moins chère' },
  { key: 'sources', label: 'Obtention', minor: true, wrap: true, hint: SOURCES_HINT },
]
const WEAPON_COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Arme' },
  { key: 'type', label: 'Type' },
  { key: 'size', label: 'Taille', minor: true },
  { key: 'class', label: 'Munition', minor: true },
  { key: 'dps', label: 'DPS', numeric: true, hint: 'Dégâts par seconde (rien pour les lanceurs et les tirs chargés)' },
  { key: 'damage', label: 'Dégâts', numeric: true, hint: 'Par tir (tous les plombs ensemble pour les fusils à pompe)' },
  { key: 'rpm', label: 'Cadence', numeric: true, hint: 'Coups par minute' },
  { key: 'range', label: 'Portée', numeric: true, minor: true, hint: 'Portée efficace, telle que l’affiche le jeu' },
  { key: 'magazine', label: 'Chargeur', numeric: true },
  { key: 'price', label: 'Prix', numeric: true, hint: 'aUEC, boutique la moins chère' },
  { key: 'sources', label: 'Obtention', minor: true, wrap: true, hint: SOURCES_HINT },
]
// models list how many versions they come in; the full list shows each version's rarity
export const WEAPON_SET_COLUMNS: TableColumn[] = [
  ...WEAPON_COLUMNS.slice(0, -1),
  { key: 'versions', label: 'Versions', numeric: true, minor: true },
  WEAPON_COLUMNS.at(-1)!,
]
export const WEAPON_ITEM_COLUMNS: TableColumn[] = [...WEAPON_COLUMNS.slice(0, 2), { key: 'rarity', label: 'Rareté', minor: true }, ...WEAPON_COLUMNS.slice(2)]

const RARITY_TONE: Record<string, Tone> = { Legendary: 'amber', Epic: 'violet', Rare: 'cyan', Uncommon: 'green', Common: 'muted' }
const WEIGHT_RANK: Record<string, number> = { light: 1, medium: 2, heavy: 3 }
export const WEAPON_SIZE: Record<string, [number, string]> = {
  Small: [1, 'Petite'],
  Medium: [2, 'Moyenne'],
  Large: [3, 'Grande'],
  Knife: [0, 'Couteau'],
  Grenade: [0, 'Grenade'],
  Gadget: [0, 'Gadget'],
}
const AMMO: Record<string, string> = { Rocket: 'Roquette', Melee: 'Mêlée', 'Foam Dart': 'Fléchette' }
// "Energy (Laser)" reads Laser
const ammo = (c: string | null | undefined) => {
  const energy = c?.match(/^Energy \((\w+)\)$/)
  return energy ? weaponClass(energy[1]) : (t(AMMO[c ?? '']) ?? weaponClass(c ?? null))
}

const rarityCell = (r: string | null): TableCell =>
  r && RARITY_GEAR[r] ? { v: RARITY_ORDER.indexOf(r), t: t(RARITY_GEAR[r].label), tone: RARITY_TONE[r] } : { v: null }
const weightCell = (w: string | null): TableCell => (w && WEIGHT_LABEL[w] ? { v: WEIGHT_RANK[w], t: t(WEIGHT_LABEL[w]) } : { v: null })
const cheapest = (items: Gear[]) => Math.min(...items.flatMap((i) => i.shops.map((s) => s.price)))
const priceCell = (p: number): TableCell => (Number.isFinite(p) ? { v: p, t: `${num(p)} aUEC`, tone: 'amber' } : { v: null, t: t('Non vendu'), tone: 'muted' })

function sourcesCell(items: Gear[]): TableCell {
  const s = [
    items.some((i) => i.loot || i.lootable) && t('Loot'),
    items.some((i) => i.shops.length) && t('Boutique'),
    items.some((i) => i.blueprintFrom.length) && t('Plan'),
    items.some((i) => inWikelo(i)) && 'Wikelo',
    items.some((i) => i.event.length) && t('Événement'),
  ]
    .filter(Boolean)
    .join(' · ')
  return { v: s || null, t: s || '—' }
}

function weaponCells(g: Gear): Record<string, TableCell> {
  const w = g.weapon
  const size = WEAPON_SIZE[g.weight ?? '']
  // shotguns count the whole blast, every pellet together
  const pellets = w?.pellets && w.pellets > 1 ? w.pellets : 1
  return {
    type: { v: weaponType(w?.type ?? null) },
    size: size ? { v: size[0], t: t(size[1]) } : { v: null },
    class: { v: ammo(w?.class) },
    dps: { v: w?.dps || null, t: w?.dps ? num(w.dps) : '—' },
    damage: { v: w?.damage || null, t: w?.damage ? `${num(w.damage, 1)}${pellets > 1 ? ` (${t('{n} plombs', { n: pellets })})` : ''}` : '—' },
    rpm: { v: w?.rpm || null, t: w?.rpm ? num(w.rpm) : '—' },
    range: { v: w?.range || null, t: w?.range ? (w.rangeText ?? `${num(w.range)} m`) : '—' },
    magazine: { v: w?.magazine || null, t: w?.magazine ? num(w.magazine) : '—' },
  }
}

export function setRow(s: GearSet): TableRow {
  const base = { key: s.slug, href: `/gear/set/${s.slug}`, image: s.image }
  if (s.kind === 'weapon') {
    const w = s.items.find((i) => !i.variant) ?? s.items[0]
    return {
      ...base,
      cells: {
        name: { v: s.family },
        ...weaponCells(w),
        price: priceCell(cheapest(s.items)),
        versions: { v: s.items.length },
        sources: sourcesCell(s.items),
      },
    }
  }
  const core = s.items.find((i) => i.piece === 'core' && !i.variant) ?? s.items.find((i) => i.piece === 'core')
  const red = core?.armor?.reduction ?? null
  // a full set costs the cheapest version of each piece
  const per = s.pieces.map((p) => cheapest(s.items.filter((i) => i.piece === p)))
  const sold = per.filter(Number.isFinite)
  const total = sold.reduce((a, b) => a + b, 0)
  return {
    ...base,
    cells: {
      name: { v: s.family },
      weight: weightCell(s.weight),
      rarity: rarityCell(s.rarity),
      pieces: { v: s.pieces.length },
      colors: { v: s.variants.length },
      reduction: { v: red, t: red != null ? `${red} %` : '—' },
      maker: { v: s.manufacturer },
      price: !sold.length
        ? { v: null, t: t('Non vendu'), tone: 'muted' }
        : sold.length === per.length
          ? { v: total, t: `${num(total)} aUEC`, tone: 'amber' }
          : { v: total, t: `${num(total)} (${sold.length}/${per.length})`, tone: 'muted' },
      sources: sourcesCell(s.items),
    },
  }
}

export function itemRow(g: Gear, sets: Map<string, string>): TableRow {
  const base = { key: g.slug, href: `/gear/${g.slug}`, image: g.thumb, compare: refFor('gear', g.slug) }
  if (g.kind === 'weapon')
    return {
      ...base,
      cells: {
        name: { v: gameName(g.name, g.nameFr) },
        rarity: rarityCell(g.rarity),
        ...weaponCells(g),
        price: priceCell(cheapest([g])),
        sources: sourcesCell([g]),
      },
    }
  const a = g.armor
  return {
    ...base,
    cells: {
      name: { v: gameName(g.name, g.nameFr) },
      piece: { v: g.piece ? Object.keys(PIECE_LABEL).indexOf(g.piece) : null, t: t(PIECE_LABEL[g.piece ?? '']) ?? '—' },
      set: { v: g.family, href: sets.has(g.family) ? `/gear/set/${sets.get(g.family)}` : undefined },
      weight: weightCell(g.weight),
      rarity: rarityCell(g.rarity),
      reduction: { v: a?.reduction ?? null, t: a?.reduction != null ? `${a.reduction} %` : '—' },
      temp: a?.tempMin != null && a.tempMax != null ? { v: a.tempMax - a.tempMin, t: `${a.tempMin} / ${a.tempMax} °C` } : { v: null },
      capacity: a?.capacity ? { v: a.capacity, t: microScu(a.capacity) } : { v: null },
      price: priceCell(cheapest([g])),
      sources: sourcesCell([g]),
    },
  }
}
