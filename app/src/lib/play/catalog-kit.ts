import { gear, gearSets, miningGear, ore } from '../data'
import { gearHref, splitShop } from '../links'
import { obtainPlan } from '../mining/obtain'
import type { KitSpec } from './activities'
import type { KitItem, Spot } from './types'
import { spot } from './catalog-spots'
import { t } from '@/i18n/runtime'
import { gameName } from '@/lib/game-name'

// sold in every system beats a better piece only found in Pyro
const systemsOf = (shops: { system: string }[]) => new Set(shops.map((s) => s.system)).size

function fpsKit(weight: 'heavy' | 'medium'): KitItem[] {
  const out: KitItem[] = []
  // a full set sold in shops, the cheapest of the weight
  const sets = gearSets('armor')
    .filter((s) => s.weight === weight)
    .map((s) => {
      const pieces = (['helmet', 'core', 'arms', 'legs'] as const).map(
        (p) => s.items.filter((i) => i.piece === p && i.shops.length).sort((a, b) => a.shops[0].price - b.shops[0].price)[0],
      )
      return { s, pieces }
    })
    .filter((x) => x.pieces.every(Boolean) && x.pieces[1]!.shops.length >= 4)
    .map((x) => ({ ...x, reach: systemsOf(x.pieces[1]!.shops), price: x.pieces.reduce((sum, i) => sum + Math.min(...i!.shops.map((sh) => sh.price)), 0) }))
    .sort((a, b) => b.reach - a.reach || a.price - b.price)
  const set = sets[0]
  if (set) {
    const core = set.pieces[1]!
    out.push({
      name: t('Armure {set}', { set: set.s.family }),
      what: weight === 'heavy' ? t('Set lourd complet (casque, torse, bras, jambes)') : t('Set moyen complet (casque, torse, bras, jambes)'),
      href: gearHref(set.s.family),
      price: set.price,
      shops: core.shops.map((sh) => spot(sh.place, sh.system, set.price)),
    })
  }
  const type = weight === 'heavy' ? 'Assault Rifle' : 'SMG'
  const gun = gear()
    .filter((g) => g.kind === 'weapon' && g.weapon?.type === type && g.shops.length >= 4 && !g.variant)
    .sort((a, b) => systemsOf(b.shops) - systemsOf(a.shops) || (b.weapon?.dps ?? 0) - (a.weapon?.dps ?? 0))[0]
  if (gun)
    out.push({
      name: gameName(gun.name, gun.nameFr),
      what: weight === 'heavy' ? t('Fusil d’assaut, pour les couloirs comme à distance') : t('Pistolet-mitrailleur, léger et rapide en intérieur'),
      href: gearHref(gun.name),
      price: Math.min(...gun.shops.map((s) => s.price)),
      shops: gun.shops.map((s) => spot(s.place, s.system, s.price)),
    })
  return out
}

function miningShops(shops: { name: string; system: string | null; price: number }[]): Spot[] {
  return shops.flatMap((s) => {
    if (!s.system) return []
    const { location } = splitShop(s.name)
    return [{ ...spot(location, s.system, s.price), shop: s.name }]
  })
}

export function kitFor(spec: KitSpec | undefined): KitItem[] {
  if (!spec) return []
  if (spec === 'fps-heavy') return fpsKit('heavy')
  if (spec === 'fps-medium') return fpsKit('medium')
  const mg = miningGear()
  if (spec === 'mining-hand')
    return mg.handTools.map((h) => ({
      name: h.name,
      what: /attachment/i.test(h.name) ? t('Accessoire de minage du multi-outil') : t('Le multi-outil de base'),
      href: `/mining/gear/${h.slug}`,
      price: h.price,
      shops: miningShops(h.shops),
    }))
  // ship mining: the setup computed for a common mid value ore, on a size 1 head (Prospector)
  const reference = ore('laranite-raw') ?? ore('taranite-raw')
  if (!reference) return []
  const setup = obtainPlan(reference, mg).setups.find((s) => s.laser.size === 1)
  if (!setup) return []
  return [setup.laser, ...setup.modules].map((x) => ({
    name: x.name,
    what: 'moduleSlots' in x ? t('Tête de minage taille 1 (Prospector, Golem)') : t('Module de la tête'),
    href: `/mining/gear/${x.slug}`,
    price: x.price,
    shops: miningShops(x.shops),
  }))
}
