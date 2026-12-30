// what the desktop app downloads, in one language; call inside withLang()
import { crafting, gear, missions, shipHolo, shipImage, ships, starmap } from '../data'
import { readData } from '../data-dir'
import { career, faction } from '../ui'
import { shipUrlSlug } from '../ships/url'
import type { Mission } from '../missions/types'
import { currentLang, t } from '@/i18n/runtime'
import { CRAFT_KIND } from './info'
import type { Place } from '../starmap/types'
import {
  PLACE_SERVICES,
  rewardText,
  type BriefLabels,
  type DesktopBundle,
  type DesktopMission,
  type DesktopPlace,
  type DesktopShip,
  type Kind,
} from 'citadelle-app/core/lib/pack'

// on foot or in a ship first, else the activity
function mode(m: Mission): string | null {
  const has = (x: string) => m.tags.includes(x as Mission['tags'][number])
  if (has('fps') && has('space')) return t('FPS + vaisseau')
  if (has('fps')) return 'FPS'
  if (has('space')) return t('Vaisseau')
  if (has('mining')) return t('Minage')
  if (has('salvage')) return t('Recyclage')
  if (has('hauling')) return t('Fret')
  if (has('delivery')) return t('Livraison')
  if (has('investigation')) return t('Enquête')
  if (has('repair')) return t('Réparation')
  if (has('refuel')) return t('Ravitaillement')
  if (has('collection')) return t('Collecte')
  return null
}

// the card's pictogram (pack.ts)
function kindOf(m: Mission): Kind {
  const has = (x: string) => m.tags.includes(x as Mission['tags'][number])
  if (has('fps') && has('space')) return 'both'
  if (has('fps')) return 'fps'
  if (has('space')) return 'ship'
  if (has('mining')) return 'mining'
  if (has('salvage')) return 'salvage'
  if (has('hauling') || has('delivery') || has('collection')) return 'cargo'
  return 'other'
}

function place(m: Mission): string | null {
  const has = (x: string) => m.tags.includes(x as Mission['tags'][number])
  if (has('bunker')) return t('Bunker')
  if (has('cave')) return t('Grotte')
  if (has('outpost')) return t('Avant-poste')
  if (has('derelict')) return t('Épave')
  if (has('station')) return t('Station')
  if (has('asteroid')) return t('Astéroïdes')
  return null
}

const span = (xs: number[]): [number, number] | null => (xs.length ? [Math.min(...xs), Math.max(...xs)] : null)
const lo = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.min(a, b))
const hi = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.max(a, b))

export function desktopBundle(): DesktopBundle {
  const lang = currentLang()
  const decimal = (1.5).toLocaleString(lang).charAt(1)
  const file = missions()
  // cards sharing a title key or a briefing (the six risk levels of a bounty share both) merge into one, with ranges
  // rather than the highest figure. Briefings merge apart (byText) so a briefing's card does not take the figures of
  // every contract its title stands for
  const byKey = new Map<string, DesktopMission>()
  const byText = new Map<string, DesktopMission>()
  const merge = (into: Map<string, DesktopMission>, key: string, card: DesktopMission) => {
    const prev = into.get(key)
    if (!prev) {
      into.set(key, { ...card, tags: { ...card.tags }, repMax: card.rep })
      return
    }
    prev.texts = [...new Set([...prev.texts, ...card.texts])]
    prev.reward = [lo(prev.reward[0], card.reward[0]), hi(prev.reward[1], card.reward[1])]
    prev.repMax = hi(prev.repMax ?? prev.rep, card.rep)
    prev.rep = lo(prev.rep, card.rep)
    prev.difficulty =
      prev.difficulty && card.difficulty
        ? [Math.min(prev.difficulty[0], card.difficulty[0]), Math.max(prev.difficulty[1], card.difficulty[1])]
        : (prev.difficulty ?? card.difficulty)
    if (prev.enemies && card.enemies)
      prev.enemies = {
        min: Math.min(prev.enemies.min, card.enemies.min),
        max: Math.max(prev.enemies.max, card.enemies.max),
        ships: [...new Set([...prev.enemies.ships, ...card.enemies.ships])].slice(0, 6),
        faction: prev.enemies.faction === card.enemies.faction ? prev.enemies.faction : null,
      }
    prev.blueprints = [...new Set([...prev.blueprints, ...card.blueprints])]
    prev.systems = [...new Set([...prev.systems, ...card.systems])]
    prev.tags.bp = prev.tags.bp || card.tags.bp
    if (prev.tags.mode !== card.tags.mode) prev.tags.mode = prev.tags.mode ?? card.tags.mode
    if (prev.tags.place !== card.tags.place) prev.tags.place = null
  }
  for (const m of file.missions) {
    if (!m.titleKey) continue
    const key = m.titleKey.toLowerCase()
    const card: DesktopMission = {
      id: m.id,
      key,
      title: t(m.title),
      en: m.titleEn,
      type: t(m.typeLabel),
      tags: { mode: mode(m), place: place(m), bp: m.blueprints.length > 0 },
      kind: kindOf(m),
      reward: [m.rewardMin, m.rewardMax],
      rep: m.reputation,
      blueprints: m.blueprints,
      systems: m.systems,
      difficulty: span(m.difficulty),
      enemies: m.enemies
        ? { min: m.enemies.min, max: m.enemies.max, ships: m.enemies.ships.slice(0, 6), faction: m.enemies.faction ? faction(m.enemies.faction) : null }
        : null,
      illegal: m.illegal,
      shareable: m.shareable,
      minutes: m.minutes,
      texts: m.textKey ? [m.textKey.toLowerCase()] : [],
    }
    merge(byKey, key, card)
    if (card.texts.length) merge(byText, card.texts[0], card)
  }
  for (const c of [...byKey.values(), ...byText.values()]) {
    c.tags.reward = rewardText(c.reward[0], c.reward[1], decimal)
    // when contracts sharing a title pay different reputations, the title shows none and the card shows the range
    c.tags.rep = c.rep && c.rep === c.repMax ? t('{n} rép', { n: c.rep }) : null
  }
  const briefs = [...byText.entries()].map(([text, c]) => ({ ...c, texts: [text] }))
  const aliases = readData<Record<string, string[]>>('l10n/blueprints.json', {})
  const blueprints = crafting().blueprints.map((b) => ({
    slug: b.slug,
    name: b.name,
    shown: lang === 'fr' ? (b.nameFr ?? b.name) : b.name,
    aliases: aliases[b.name] ?? [],
    kind: t(CRAFT_KIND[b.kind] ?? 'Divers'),
    image: b.image,
  }))
  return {
    version: file.version,
    lang,
    missions: [...byKey.values()],
    briefs,
    blueprints,
    labels: briefLabels(),
    ships: desktopShips(),
    gear: desktopGear(),
    places: desktopPlaces(),
  }
}

// how many of these places have each service
function tally(list: Place[]): DesktopPlace['services'] {
  const out: DesktopPlace['services'] = {}
  for (const k of PLACE_SERVICES) {
    const n = list.filter((p) => p.services[k]).length
    if (n) out[k] = n
  }
  return out
}

// where the player arrives (the arrival title, arrival.ts), and for the logbook of the versions before 1.0
export function desktopPlaces(m = starmap()): DesktopPlace[] {
  const world = new Map(m.bodies.map((b) => [b.slug, b.name]))
  return [
    ...m.places.map((p) => ({
      slug: p.slug,
      name: p.name,
      system: p.system ?? null,
      kind: p.kind,
      parent: (p.body && world.get(p.body)) ?? null,
      ...(p.aliases?.length ? { aliases: p.aliases } : {}),
      services: tally([p]),
      armistice: p.services.armistice,
    })),
    ...m.bodies.map((b) => {
      const on = m.places.filter((p) => p.body === b.slug)
      return {
        slug: b.slug,
        name: b.name,
        system: b.system ?? null,
        kind: b.kind,
        parent: (b.parent && world.get(b.parent)) ?? null,
        services: tally(on),
        places: on.length,
      }
    }),
    ...m.systems
      .filter((s) => s.live)
      .map((s) => ({
        slug: s.slug,
        name: s.name,
        system: null,
        kind: 'system' as const,
        parent: null,
        places: m.places.filter((p) => p.system === s.name).length,
      })),
  ]
}

// what Game.log calls each weapon and piece of armour, and its name
function desktopGear(): Record<string, string> {
  const names = new Map(gear().map((g) => [g.uuid, g.name]))
  const out: Record<string, string> = {}
  for (const [cls, uuid] of Object.entries(readData<Record<string, string>>('gear-classes.json', {}))) {
    const name = names.get(uuid)
    if (name) out[cls] = name
  }
  return out
}

// by class name, which is how Game.log names ships, AI ones included
function desktopShips(): DesktopShip[] {
  return ships()
    .filter((s) => s.className)
    .map((s) => ({
      cls: s.className!,
      slug: shipUrlSlug(s.slug),
      name: s.name,
      image: shipImage(s),
      role: career(s.career) ?? (s.role ? t(s.role) : null),
      size: s.size ?? null,
      cargo: s.cargo || null,
      scm: s.speed?.scm || null,
      nav: s.speed?.max || null,
      holo: shipHolo(s),
    }))
}

// one ship's sheet, as the app has it (the site's showcase of the cockpit: the demo's ship)
export const desktopShip = (cls: string): DesktopShip | null => desktopShips().find((s) => s.cls === cls) ?? null

// words of the briefing card the app writes in the game (pack.ts briefing)
function briefLabels(): BriefLabels {
  const place = t('Lieu')
  const cargo = t('Fret')
  const target = t('Cible')
  return {
    reward: t('Récompense'),
    difficulty: t('Difficulté'),
    enemies: t('Ennemis'),
    blueprints: t('Plans'),
    illegal: t('Illégal'),
    shareable: t('Partageable'),
    range: t('{min} à {max}'),
    other: t('Infos'),
    terrain: t('Terrain'),
    onFoot: t('à pied'),
    inShip: t('en vaisseau'),
    space: t('Espace'),
    reputation: t('Réputation'),
    system: t('Système'),
    lore: t('Briefing'),
    kinds: {
      cargo: t('Livraison'),
      salvage: t('Recyclage'),
      mining: t('Minage'),
      combat: t('Combat'),
      search: t('Enquête'),
      recovery: t('Récupération'),
      contract: t('Contrat'),
    },
    grounds: {
      bunker: t('Bunker'),
      cave: t('Grotte'),
      outpost: t('Avant-poste'),
      station: t('Station'),
      derelict: t('Épave'),
      asteroid: t('Astéroïdes'),
    },
    // blanks of the game's briefings, most frequent first
    vars: {
      Location: place,
      Location1: place,
      Location2: place,
      DefendLocationWrapperLocation: place,
      Destination: t('Destination'),
      destination: t('Destination'),
      TargetName: target,
      AmbushTarget: target,
      ScripAmount: t('Scrip'),
      MissionMaxSCUSize: t('Taille max (SCU)'),
      Contractor: t("Donneur d'ordre"),
      ApprovalCode: t("Code d'accès"),
      System: t('Système'),
      Objects: t('Objets'),
      Item: t('Objets'),
      Ship: t('Vaisseau'),
      Resources: t('Ressources'),
      MineableType: t('Ressources'),
      Rarity: t('Rareté'),
      Hint_Tool: t('Outil'),
      Hint_Location: t('Indice'),
      FuelType: t('Carburant'),
      RefuelRequest: t('Carburant'),
      MultiToSingleToken: cargo,
      SingleToMultiToken: cargo,
      CargoGradeToken: cargo,
      MissingPersonList: t('Disparus'),
      Creature: t('Créature'),
      Danger: t('Danger'),
    },
  }
}
