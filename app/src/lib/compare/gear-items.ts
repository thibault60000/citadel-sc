import { cartOffers } from '../cart/offers'
import type { Gear } from '../gear/types'
import { kindLabel, type GearEntry } from '../mining/gear'
import type { ShipComponent } from '../play/types'
import { PART_CLASS } from '../ships/part-class'
import { ORD_LABEL, SIGNAL_LABEL } from '../ships/ordnance'
import { partKind } from '../ships/upgrades'
import { WEIGHT_LABEL, weaponType } from '../ui'
import type { CompareStat } from './types'
import { PART_LABEL } from './score'
import { cheapest, facets, group, n, pos, stat, type Built } from './stat'
import { t } from '@/i18n/runtime'
import { gameName } from '@/lib/game-name'

// gear

const PIECES: Record<string, string> = {
  helmet: 'Casques',
  core: 'Torses',
  arms: 'Bras',
  legs: 'Jambes',
  backpack: 'Sacs à dos',
  undersuit: 'Combinaisons',
}

export function gearItem(g: Gear): Built {
  const offers = cartOffers(g.shops)
  const weapon = g.kind === 'weapon'
  const family = weapon ? 'weapon' : `armor-${g.piece ?? 'other'}`
  const price = cheapest(g.shops.map((s) => s.price))
  const a = g.armor
  const w = g.weapon
  return {
    key: `gear:${g.slug}`,
    kind: 'gear',
    family,
    familyLabel: weapon ? t('Armes') : `${t('Armures')} · ${t(PIECES[g.piece ?? ''] ?? 'autres')}`,
    name: gameName(g.name, g.nameFr),
    image: g.thumb ?? g.image,
    href: `/gear/${g.slug}`,
    sub:
      [g.manufacturer, weapon ? weaponType(w?.type ?? null) : g.weight ? t(WEIGHT_LABEL[g.weight] ?? g.weight).toLowerCase() : null]
        .filter(Boolean)
        .join(' · ') || null,
    facets: facets(weapon ? ['Type', weaponType(w?.type ?? null)] : ['Poids', g.weight ? (WEIGHT_LABEL[g.weight] ?? g.weight) : null], [
      'Fabricant',
      g.manufacturer,
    ]),
    cart: offers.length
      ? { key: `gear:${g.slug}`, kind: 'gear', name: gameName(g.name, g.nameFr), href: `/gear/${g.slug}`, image: g.thumb ?? g.image, offers }
      : null,
    groups: weapon
      ? [
          group('damage', 'Dégâts', 'i-target', [
            stat('damage', 'Dégâts par tir', pos(w?.damage), '', 'high'),
            stat('dps', 'DPS', pos(w?.dps), 'DPS', 'high'),
            stat('rpm', 'Cadence', pos(w?.rpm), 'tirs/min', 'high'),
            stat('pellets', 'Projectiles', pos(w?.pellets), ''),
          ]),
          group('handling', 'Utilisation', 'i-wrench', [
            stat('range', 'Portée efficace', pos(w?.range), 'm', 'high'),
            stat('magazine', 'Chargeur', pos(w?.magazine), 'balles', 'high'),
          ]),
          group('price', 'Prix', 'i-coins', [stat('price', 'Prix', price, 'aUEC', 'low'), stat('shops', 'Boutiques', pos(g.shops.length), '', 'high')]),
        ]
      : [
          group('protection', 'Protection', 'i-shield', [
            stat('reduction', 'Réduction des dégâts', pos(a?.reduction), '%', 'high'),
            stat('tempMin', 'Froid supporté', n(a?.tempMin), '°C', 'low'),
            stat('tempMax', 'Chaud supporté', n(a?.tempMax), '°C', 'high'),
            stat('radiation', 'Radiations', pos(a?.radiation), '', 'high'),
          ]),
          group('carry', 'Transport', 'i-box', [
            stat('capacity', 'Stockage', pos(a?.capacity) != null ? Math.round(a!.capacity! / 1e4) / 100 : null, 'SCU', 'high'),
          ]),
          group('price', 'Prix', 'i-coins', [stat('price', 'Prix', price, 'aUEC', 'low'), stat('shops', 'Boutiques', pos(g.shops.length), '', 'high')]),
        ],
  }
}

// ship parts

export function partItem(c: ShipComponent): Built {
  const offers = cartOffers(c.shops.map((s) => ({ place: s.place, system: s.system, price: s.price, shop: s.shop })))
  const st = c.stats ?? {}
  const perf: CompareStat[] =
    c.type === 'shield'
      ? [stat('hp', 'Points de bouclier', pos(st.hp), 'PV', 'high'), stat('regen', 'Régénération', pos(st.regen), 'PV/s', 'high')]
      : c.type === 'power'
        ? [stat('segments', 'Segments d’énergie', pos(st.segments), '', 'high')]
        : c.type === 'cooler'
          ? [stat('coolant', 'Refroidissement', pos(st.coolant), '', 'high')]
          : c.type === 'radar'
            ? [stat('aimMax', 'Assistance de visée', pos(st.aimMax), 'm', 'high')]
            : c.type === 'quantum'
              ? [
                  stat('qSpeed', 'Vitesse quantique', pos(st.qSpeed), 'Mm/s', 'high'),
                  stat('qSpool', 'Mise en route', pos(st.qSpool), 's', 'low'),
                  stat('qFuel', 'Consommation', pos(st.qFuel), '', 'low'),
                ]
              : c.type === 'missile'
                ? [
                    stat('oDmg', 'Dégâts', pos(st.oDmg), '', 'high'),
                    stat('oLock', 'Temps de verrouillage', pos(st.oLock), 's', 'low'),
                    stat('oLockRange', 'Portée de verrouillage', pos(st.oLockRange), 'm', 'high'),
                    stat('oSpeed', 'Vitesse', pos(st.oSpeed), 'm/s', 'high'),
                    stat('oRadius', 'Rayon d’explosion', pos(st.oRadius), 'm', 'high'),
                  ]
                : [
                    stat('dps', 'DPS', pos(st.dps), 'DPS', 'high'),
                    stat('alpha', 'Dégâts par tir', pos(st.alpha), '', 'high'),
                    stat('range', 'Portée', pos(st.range), 'm', 'high'),
                  ]
  return {
    key: `part:${c.slug}`,
    kind: 'part',
    family: c.type,
    familyLabel: t(PART_LABEL[c.type] ?? c.type),
    name: c.name,
    image: c.image ?? null,
    href: `/components/${c.slug}`,
    // a ship's own unsold copy (slug runs on after the size: « serac-cooler-4-cool-orig-s04-890j-scitem »); said
    // first so it does not read as a double of the part sold under the same name
    sub:
      [
        !c.shops.length && new RegExp(`-${c.size}-[a-z]`).test(c.slug) ? t('Version montée sur un vaisseau') : null,
        c.maker && c.maker !== 'Unknown' ? c.maker : null,
        c.type === 'gun' || c.type === 'missile' ? t(partKind(c)) : null,
      ]
        .filter(Boolean)
        .join(' · ') || null,
    tier: { size: c.size, cls: c.class, grade: c.grade },
    facets: facets(
      ['Taille', `S${c.size}`],
      ['Classe', c.class ? (PART_CLASS[c.class]?.label ?? c.class) : null],
      ['Grade', c.grade],
      ['Type', st.ord ? ORD_LABEL[st.ord] : null],
      ['Guidage', st.oSignal ? (SIGNAL_LABEL[st.oSignal] ?? st.oSignal) : null],
      ['Fabricant', c.maker],
    ),
    cart: offers.length ? { key: `component:${c.slug}`, kind: 'component', name: c.name, href: `/components/${c.slug}`, image: c.image ?? null, offers } : null,
    groups: [
      group('perf', 'Performances', 'i-chip', [stat('size', 'Taille', c.size, ''), ...perf]),
      group('signature', 'Signature et tenue', 'i-eye-off', [
        stat('em', 'Signature EM', pos(st.em), '', 'low'),
        stat('ir', 'Signature IR', pos(st.ir), '', 'low'),
        stat('health', 'Résistance', pos(st.health), 'PV', 'high'),
      ]),
      group('price', 'Prix', 'i-coins', [
        stat('price', 'Prix', cheapest(c.shops.map((s) => s.price)), 'aUEC', 'low'),
        stat('shops', 'Boutiques', pos(c.shops.length), '', 'high'),
      ]),
    ],
  }
}

// mining

// percent change as the game shows it (−25 %), negatives included; 0 means none
const mod = (id: string, label: string, v: number | null | undefined, better: 'high' | 'low') => stat(id, label, v != null && v !== 0 ? v : null, '%', better)

export function miningItem(e: GearEntry): Built {
  const it = e.it as unknown as Record<string, number | null | undefined>
  const price = pos(it.price as number | null)
  const modifiers = [
    mod('resistance', 'Résistance du rocher', it.resistance, 'low'),
    mod('instability', 'Instabilité', it.instability, 'low'),
    mod('optimalWindow', 'Zone verte', it.optimalWindow, 'high'),
    mod('optimalRate', 'Vitesse de charge', it.optimalRate, 'high'),
    mod('shatter', 'Dégâts de fracture', it.shatter, 'low'),
    mod('inert', 'Matière inerte', it.inert, 'low'),
    mod('overcharge', 'Surcharge', it.overcharge, 'low'),
    mod('cluster', 'Regroupement', it.cluster, 'high'),
  ]
  const own: CompareStat[] =
    e.kind === 'laser'
      ? [
          stat('size', 'Taille', e.it.size, ''),
          stat('powerMax', 'Puissance max', pos(e.it.powerMax), '', 'high'),
          stat('powerMin', 'Puissance min', pos(e.it.powerMin), ''),
          stat('extractPower', 'Puissance d’extraction', pos(e.it.extractPower), '', 'high'),
          stat('optimalRange', 'Portée idéale', pos(e.it.optimalRange), 'm', 'high'),
          stat('maxRange', 'Portée max', pos(e.it.maxRange), 'm', 'high'),
          stat('moduleSlots', 'Emplacements de module', pos(e.it.moduleSlots), '', 'high'),
        ]
      : e.kind === 'module'
        ? [
            mod('power', 'Puissance du laser', e.it.power, 'high'),
            mod('extractPower', 'Puissance d’extraction', e.it.extractPower, 'high'),
            stat('uses', 'Charges', pos(e.it.uses), '', 'high'),
            stat('duration', 'Durée', pos(e.it.duration), 's', 'high'),
          ]
        : e.kind === 'pod'
          ? [
              stat('capacity', 'Capacité', pos(e.it.capacity), 'SCU', 'high'),
              stat('health', 'Solidité', pos(e.it.health), 'PV', 'high'),
              stat('mass', 'Masse à vide', pos(e.it.mass), 'kg', 'low'),
            ]
          : []
  return {
    key: `mining:${e.slug}`,
    kind: 'mining',
    family: e.kind,
    familyLabel: t(
      {
        laser: 'Têtes de minage',
        module: 'Modules de minage',
        gadget: 'Gadgets de minage',
        pod: 'Cuves à minerai',
        tool: 'Outils de minage',
      }[e.kind],
    ),
    name: e.name,
    image: (it.image as unknown as string | null) ?? null,
    href: `/mining/gear/${e.slug}`,
    sub: [kindLabel(e), (e.it as { manufacturer?: string | null }).manufacturer ?? null].filter(Boolean).join(' · ') || null,
    facets: facets(
      ['Taille', e.kind === 'laser' && e.it.size != null ? `S${e.it.size}` : null],
      ['Fabricant', (e.it as { manufacturer?: string | null }).manufacturer ?? null],
    ),
    cart: null,
    groups: [
      group('own', 'Caractéristiques', 'i-pick', own),
      group('rock', 'Effet sur le rocher', 'i-gem', modifiers),
      group('price', 'Prix', 'i-coins', [stat('price', 'Prix', price, 'aUEC', 'low'), stat('shops', 'Boutiques', pos(e.it.shops.length), '', 'high')]),
    ],
  }
}
