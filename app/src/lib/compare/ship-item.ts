import { cartOffers } from '../cart/offers'
import { salvageGear, shipCargo, shipImage } from '../data'
import type { SalvageModule } from '../salvage/gear-types'
import type { PartType, ShipComponent } from '../play/types'
import { findPart, partInfo } from '../ships/upgrades'
import type { LoadoutItem, Ship } from '../ships/types'
import { holdCrateSizes, maxCrate } from '../ships/cargo'
import { crateLimit } from '../../components/crates'
import { career, shipSize } from '../ui'
import type { CompareShip, CompareShipPart, CompareStat } from './types'
import { facets, group, pos, stat, type Built } from './stat'
import { shipUrlSlug } from '@/lib/ships/url'
import { intlLocale, msg, t } from '@/i18n/runtime'

// glyph is a STAT_ICON key
const g = (glyph: string, s: CompareStat): CompareStat => ({ ...s, glyph })
// « S3 » or « S2 · S3 », the biggest as the figure
function missileSize(list: { size?: number | null; bomb?: boolean }[]): CompareStat {
  const sizes = [...new Set(list.filter((m) => !m.bomb && m.size).map((m) => m.size as number))].sort((a, b) => a - b)
  return stat(
    'missileSize',
    'Taille des missiles installés',
    sizes.length ? sizes[sizes.length - 1] : null,
    '',
    undefined,
    sizes.map((x) => `S${x}`).join(' · '),
  )
}

// same order as the ship page
const SLOTS: { id: PartType; label: string; glyph: string; match: RegExp }[] = [
  { id: 'shield', label: 'Boucliers', glyph: 'shield', match: /bouclier/i },
  { id: 'power', label: 'Générateurs', glyph: 'station', match: /générateur/i },
  { id: 'cooler', label: 'Refroidisseurs', glyph: 'ir', match: /refroidisseur/i },
  { id: 'quantum', label: 'Moteur quantique', glyph: 'quantum', match: /quantique/i },
]
const count = (l: LoadoutItem[]) => l.reduce((a, x) => a + (x.count || 1), 0)

// the total a slot shows: guns' DPS, missiles' damage, shields' points…
const SLOT_TOTAL: Partial<Record<PartType, { unit: string; sum: boolean }>> = {
  gun: { unit: 'DPS', sum: true },
  missile: { unit: msg('dég.'), sum: true },
  shield: { unit: msg('PV'), sum: true },
  power: { unit: msg('seg.'), sum: true },
  cooler: { unit: msg('refr.'), sum: true },
  quantum: { unit: 'Mm/s', sum: false },
}

// the one figure that tells two stock parts apart, and the line's share of the slot's total
function partFacts(type: PartType, x: LoadoutItem, c: ShipComponent | undefined): { total: number | null; facts: string[] } {
  const st = c?.stats ?? {}
  const k = x.count || 1
  const per =
    type === 'gun'
      ? (pos(x.dps) ?? pos(st.dps))
      : type === 'missile'
        ? pos(st.oDmg)
        : type === 'shield'
          ? pos(st.hp)
          : type === 'power'
            ? pos(st.segments)
            : type === 'cooler'
              ? pos(st.coolant)
              : type === 'quantum'
                ? pos(st.qSpeed)
                : null
  const how = SLOT_TOTAL[type]
  if (per == null || !how) return { total: null, facts: [] }
  const total = type === 'quantum' ? per : per * k
  const v = total.toLocaleString(intlLocale(), { maximumFractionDigits: type === 'quantum' ? 1 : 0 })
  return { total, facts: [`${v} ${t(how.unit)}`] }
}

// salvage head, scraper module or tractor beam, by name
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
function salvagePart(name: string) {
  const g = salvageGear()
  const head = g.heads.find((x) => same(x.name, name))
  const module = head ? undefined : g.modules.find((x) => same(x.name, name))
  const beam = head || module ? undefined : g.beams.find((x) => same(x.name, name))
  return { head, module, beam }
}
const dec = (v: number) => v.toLocaleString(intlLocale(), { maximumFractionDigits: 2 })
// a head's module slots, a scraper's multipliers, a beam's pull and reach
function salvageFacts(name: string): string[] {
  const { head, module, beam } = salvagePart(name)
  if (head) return [t('modules : {n}', { n: head.modules })]
  if (module?.kind === 'tractor') return [t('rayon tracteur')]
  if (module?.kind === 'scraper' && module.speed != null && module.radius != null && module.efficiency != null)
    return [t('vitesse ×{s} · rayon ×{r} · {e} % récupéré', { s: dec(module.speed), r: dec(module.radius), e: Math.round(module.efficiency * 100) })]
  if (beam?.force) return [`${Math.round(beam.force / 1000).toLocaleString(intlLocale())} kN${beam.range ? ` · ${beam.range} m` : ''}`]
  return []
}

// hover card info when the parts catalogue has the part
const parts = (l: LoadoutItem[], type?: PartType): CompareShipPart[] =>
  l.map((x) => {
    const info = type ? partInfo(type, x) : null
    const f = type ? partFacts(type, x, findPart(type, x)) : { total: null, facts: salvageFacts(x.name) }
    return {
      name: x.name,
      size: x.size,
      count: x.count || 1,
      ...(info ? { info: { ...info, kind: t(info.kind), rows: info.rows.map(([k, v]): [string, string] => [t(k), v]) } } : {}),
      ...(f.facts.length ? { facts: f.facts } : {}),
      ...(f.total != null ? { total: f.total } : {}),
    }
  })

function slot(id: string, label: string, glyph: string, l: LoadoutItem[], type?: PartType) {
  const list = parts(l, type)
  const how = type ? SLOT_TOTAL[type] : undefined
  const known = list.filter((p) => p.total != null).map((p) => p.total!)
  const total = how && known.length ? (how.sum ? known.reduce((a, v) => a + v, 0) : Math.max(...known)) : null
  return { id, label: t(label), glyph, parts: list, ...(total != null && how ? { total: { v: total, unit: t(how.unit) } } : {}) }
}

function shipExtra(s: Ship): CompareShip {
  const hold = s.hold ?? []
  const c = shipCargo(s.slug)
  return {
    hold,
    crates: holdCrateSizes(hold, c),
    holdNote: crateLimit(hold, c),
    loadout: [
      slot('weapons', 'Armes', 'dps', s.weapons, 'gun'),
      slot('missiles', 'Missiles', 'missile', s.missiles, 'missile'),
      ...SLOTS.map((x) => slot(x.id, x.label, x.glyph, s.components.find((c) => x.match.test(c.type))?.items ?? [], x.id)),
      slot('utility', 'Utilitaires', 'pod', s.utility),
    ],
  }
}

// from the stock heads, scraper modules and tractor beams. A head fires one module at a time, so only the best
// scraper per head counts. Output is stripping speed x beam area x material kept, an estimate the game never shows
function salvageOf(s: Ship) {
  let heads = 0
  let slots = 0
  let reach = 0
  let tractors = 0
  let pull = 0
  const scrapers: SalvageModule[] = []
  for (const it of s.utility) {
    const k = it.count || 1
    const { head, module, beam } = salvagePart(it.name)
    if (head) {
      heads += k
      slots += head.modules * k
      reach = Math.max(reach, head.range ?? 0)
    } else if (module?.kind === 'scraper') scrapers.push(...Array.from({ length: k }, () => module))
    else if (module) tractors += k
    else if (beam) {
      tractors += k
      pull = Math.max(pull, beam.force ?? 0)
    }
  }
  const output = (m: SalvageModule) => (m.speed ?? 0) * (m.radius ?? 0) ** 2 * (m.efficiency ?? 0)
  const working = scrapers.sort((a, b) => output(b) - output(a)).slice(0, heads)
  return {
    heads,
    slots,
    reach,
    tractors,
    pull: pull ? Math.round(pull / 1000) : null,
    rate: working.length ? Math.round(working.reduce((a, m) => a + output(m), 0) * 100) : null,
    kept: working.length ? Math.round((working.reduce((a, m) => a + (m.efficiency ?? 0), 0) / working.length) * 100) : null,
  }
}

export function shipItem(s: Ship): Built {
  const offers = cartOffers(s.buy)
  const f = s.features
  const medical = f?.medical ?? null
  const yes = (on: boolean | undefined) => (on ? 1 : null)
  const sv = salvageOf(s)
  return {
    key: `ship:${s.slug}`,
    kind: 'ship',
    family: s.kind === 'ship' ? 'ship' : 'vehicle',
    familyLabel: s.kind === 'ship' ? t('Vaisseaux') : t('Véhicules'),
    name: s.name,
    image: shipImage(s),
    href: `/ships/${shipUrlSlug(s.slug)}`,
    // a Wikelo reward shares its name with the ship sold, so say it first
    sub: [s.wikelo ? t('Spécial Wikelo') : null, career(s.career), t(s.role), s.size ? shipSize(s.size) : null].filter(Boolean).join(' · ') || null,
    facets: facets(['Taille', s.size ? shipSize(s.size) : null], ['Carrière', career(s.career)]),
    cart: offers.length ? { key: `ship:${s.slug}`, kind: 'ship', name: s.name, href: `/ships/${shipUrlSlug(s.slug)}`, image: shipImage(s), offers } : null,
    ship: shipExtra(s),
    groups: [
      group('combat', 'Combat', 'i-target', [
        g('dps', stat('dps', 'DPS total', pos((s.dps.pilot ?? 0) + (s.dps.turret ?? 0)), 'DPS', 'high')),
        g('dps', stat('dpsPilot', 'DPS pilote', pos(s.dps.pilot), 'DPS', 'high')),
        g('turret', stat('dpsTurret', 'DPS tourelles', pos(s.dps.turret), 'DPS', 'high')),
        g('alpha', stat('alpha', 'Dégâts par salve', pos(s.dps.alpha), '', 'high')),
        g('dps', stat('guns', 'Armes montées', pos(count(s.weapons)), '', 'high')),
        g('missile', stat('missiles', 'Dégâts de missiles', pos(s.dps.missiles), '', 'high')),
        g('missile', stat('missileCount', 'Missiles', pos(count(s.missiles)), '', 'high')),
        // what it carries now; racks can often take more, smaller missiles
        g('missile', missileSize(s.missiles)),
        g('turret', stat('turrets', 'Tourelles', pos((s.turrets.manned ?? 0) + (s.turrets.remote ?? 0)), '', 'high')),
        g('pdc', stat('pdc', 'Défense rapprochée (PDC)', pos(s.turrets.pdc), '', 'high')),
        // flares and chaff held, else the launcher count when the game does not say
        ...(s.decoys
          ? [
              g('flare', stat('decoys', 'Leurres (flares)', pos(s.decoys), '', 'high')),
              g('flare', stat('noise', 'Paillettes (chaff)', pos(s.noise), '', 'high')),
            ]
          : [g('flare', stat('cm', 'Lanceurs de contre-mesures', pos(s.countermeasures), '', 'high'))]),
      ]),
      group('defense', 'Défense', 'i-shield', [
        g('shield', stat('shieldHp', 'Bouclier', pos(s.shield?.hp), 'PV', 'high')),
        g('shield', stat('shieldRegen', 'Régénération bouclier', pos(s.shield?.regen), 'PV/s', 'high')),
        g('hull', stat('hull', 'Coque', pos(s.hull), 'PV', 'high')),
        g('armor', stat('armorHp', 'Blindage', pos(s.armor?.hp), 'PV', 'high')),
        g('armor', stat('armorPhys', 'Dégâts physiques subis', pos(s.armor?.physical) != null ? Math.round(s.armor!.physical! * 100) : null, '%', 'low')),
        g('armor', stat('armorEnergy', 'Dégâts énergie subis', pos(s.armor?.energy) != null ? Math.round(s.armor!.energy! * 100) : null, '%', 'low')),
        g('armor', stat('armorDist', 'Dégâts distorsion subis', pos(s.armor?.distortion) != null ? Math.round(s.armor!.distortion! * 100) : null, '%', 'low')),
      ]),
      group('mobility', 'Mobilité', 'i-arrow-up', [
        g('speed', stat('scm', 'Vitesse SCM', pos(s.speed?.scm), 'm/s', 'high')),
        g('max', stat('max', 'Vitesse max', pos(s.speed?.max), 'm/s', 'high')),
        g('boost', stat('boost', 'Boost', pos(s.speed?.boost), 'm/s', 'high')),
        g('accel', stat('toScm', 'Temps jusqu’à la vitesse SCM', pos(s.speed?.toScm), 's', 'low')),
        g('agility', stat('pitch', 'Tangage', pos(s.agility?.pitch), '°/s', 'high')),
        g('agility', stat('yaw', 'Lacet', pos(s.agility?.yaw), '°/s', 'high')),
        g('agility', stat('roll', 'Roulis', pos(s.agility?.roll), '°/s', 'high')),
      ]),
      group('quantum', 'Quantique', 'i-compass', [
        g('quantum', stat('qSpeed', 'Vitesse quantique', pos(s.quantum?.speed) != null ? Math.round(s.quantum!.speed! / 1e5) / 10 : null, 'Mm/s', 'high')),
        g('range', stat('qRange', 'Autonomie quantique', pos(s.quantum?.range) != null ? Math.round(s.quantum!.range! / 1e8) / 10 : null, 'Gm', 'high')),
        g('spool', stat('qSpool', 'Mise en route', pos(s.quantum?.spool), 's', 'low')),
        g('fuel', stat('fuel', 'Carburant hydrogène', pos(s.fuel), 'SCU', 'high')),
        g('fuel', stat('qFuel', 'Carburant quantique', pos(s.quantum?.fuel), 'SCU', 'high')),
      ]),
      group('logistics', 'Logistique', 'i-box', [
        g('cargo', stat('cargo', 'Soute', pos(s.cargo), 'SCU', 'high')),
        g('cargo', stat('maxCrate', 'Plus grosse caisse', pos(maxCrate(shipCargo(s.slug))), 'SCU', 'high')),
        g('ore', stat('ore', 'Soute à minerai', pos(s.ore), 'SCU', 'high')),
        g('locker', stat('storage', 'Stockage perso', pos(s.storage) != null ? Math.round(s.storage! / 1e4) / 100 : null, 'SCU', 'high')),
        g('garage', stat('garage', 'Garage à véhicule', yes(f?.garage), '', 'high', f?.garage ? t('Oui') : undefined)),
        g('hangar', stat('hangar', 'Hangar à vaisseau', yes(f?.hangar), '', 'high', f?.hangar ? t('Oui') : undefined)),
        g('tractor', stat('tractors', 'Rayons tracteurs', pos(sv.tractors), '', 'high')),
        g('tractor', stat('tractorPull', 'Traction du rayon tracteur', sv.pull, 'kN', 'high')),
      ]),
      group('salvage', 'Salvage', 'i-recycle', [
        g('salvage', stat('salvRate', 'Débit de grattage (estimé)', sv.rate, '%', 'high')),
        g('salvage', stat('salvHeads', 'Têtes de salvage', pos(sv.heads), '', 'high')),
        g('salvage', stat('salvSlots', 'Emplacements de module', pos(sv.slots), '', 'high')),
        g('salvage', stat('salvKept', 'Matière récupérée', sv.kept, '%', 'high')),
        g('range', stat('salvRange', 'Portée de salvage', pos(sv.reach), 'm', 'high')),
      ]),
      group('crew', 'Équipage et confort', 'i-helmet', [
        g('crew', stat('crewMin', 'Équipage min', pos(s.crew.min), '')),
        g('crew', stat('crewMax', 'Équipage max', pos(s.crew.max), '')),
        g('bed', stat('beds', 'Couchettes', pos(f?.beds), '', 'high')),
        g(
          'medical',
          stat(
            'medical',
            'Soins à bord',
            medical ? ({ T1: 3, T2: 2, T3: 1 }[medical] ?? null) : null,
            '',
            'high',
            medical ? t('Niveau {n}', { n: medical }) : undefined,
          ),
        ),
        g('medical', stat('medBeds', 'Lits médicaux', pos(f?.medicalBeds), '', 'high')),
        g('rack', stat('racks', 'Râteliers d’armes', pos(f?.racks?.count), '', 'high')),
        g('eject', stat('eject', 'Sièges éjectables', pos(f?.ejection), '', 'high')),
        g('pod', stat('pods', 'Capsules de survie', pos(f?.pods), '', 'high')),
      ]),
      group('size', 'Gabarit', 'i-grid', [
        g('dims', stat('length', 'Longueur', pos(s.dims?.length), 'm')),
        g('dims', stat('beam', 'Largeur', pos(s.dims?.beam), 'm')),
        g('dims', stat('height', 'Hauteur', pos(s.dims?.height), 'm')),
        g('mass', stat('mass', 'Masse', pos(s.mass) != null ? Math.round(s.mass! / 100) / 10 : null, 't')),
      ]),
      group('signature', 'Signature', 'i-eye-off', [
        g('em', stat('em', 'Signature EM', pos(s.signature?.em), '', 'low')),
        g('em', stat('emIdle', 'Signature EM au repos', pos(s.signature?.emIdle), '', 'low')),
        g('ir', stat('ir', 'Signature IR', pos(s.signature?.ir), '', 'low')),
        g('cs', stat('cs', 'Section radar', pos(s.signature?.cs), '', 'low')),
      ]),
      group('price', 'Prix', 'i-coins', [
        g('price', stat('price', 'Achat en jeu', pos(s.buy[0]?.price), 'aUEC', 'low')),
        g('price', stat('rent', 'Location / jour', pos(s.rent[0]?.price), 'aUEC', 'low')),
        g('claim', stat('claim', 'Assurance', pos(s.insurance?.claim), 'min', 'low')),
        g('claim', stat('expedite', 'Assurance express', pos(s.insurance?.expedite), 'min', 'low')),
        g('price', stat('msrp', 'Prix réel', pos(s.msrp), '$')),
      ]),
    ],
  }
}
