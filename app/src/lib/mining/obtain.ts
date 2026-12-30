// "how do I get this ore": vehicle, laser and modules, place, and what to watch out for. Setups use the real item
// stats, stacked as the game does (lib/mining/loadout.ts). Modules of a laser add up, laser and gadget multiply
// (resistance 95 % with a -30 % laser, two -15.5 % modules and a -50 % gadget: 0.95 × 0.7 × 0.69 × 0.5 = 23 %)
import type { MiningGadget, MiningGearFile, MiningLaser, MiningModule, MiningVehicle } from './gear-types'
import { laserStats, shownPower } from './loadout'
import type { Ore } from './types'
import { t } from '@/i18n/runtime'

export { shownPower }

export interface Setup {
  label: string
  hint: string
  laser: MiningLaser
  modules: MiningModule[]
  gadget: MiningGadget | null
  resistance: number
  instability: number
  power: number
  window: number
  price: number
}

export type Verdict = 'ok' | 'hard' | 'no'
export interface VehicleFit {
  v: MiningVehicle
  verdict: Verdict
  why: string
  // the vehicle as sold, on this ore
  stock: { resistance: number; instability: number } | null
}

interface ObtainPlan {
  level: { id: 'facile' | 'moyen' | 'difficile' | 'extreme'; label: string; text: string }
  method: Ore['methods'][number]
  vehicles: VehicleFit[]
  setups: Setup[]
  warnings: { tone: 'red' | 'amber' | 'cyan'; title: string; text: string }[]
  systems: string[]
}

function evaluate(ore: Ore, laser: MiningLaser, modules: MiningModule[], gadget: MiningGadget | null) {
  const l = laserStats(laser, modules)
  const g = (v: number | null | undefined) => 1 + (v ?? 0) / 100
  return {
    resistance: Math.max(ore.resistance, 0) * l.resistance * g(gadget?.resistance),
    instability: ore.instability * l.instability * g(gadget?.instability),
    power: l.powerMax,
    window: 100 * l.window * g(gadget?.optimalWindow),
    price: l.price + (gadget?.price ?? 0),
  }
}

type Mode = 'budget' | 'resist' | 'stable'
// French: translated where it is read (bestSetup)
const MODE: Record<Mode, { label: string; hint: string }> = {
  budget: { label: 'Petit budget', hint: 'Le moins cher qui fait vraiment la différence, sans gadget.' },
  resist: { label: 'Casser plus facilement', hint: 'Fait baisser la résistance au maximum : les gros rochers cèdent.' },
  stable: { label: 'Éviter l’explosion', hint: 'Calme la jauge au maximum : idéal pour les minerais très instables.' },
}

// lower is better: what is left of the rock's resistance and instability, minus the power and a little for the price
function cost(ore: Ore, e: ReturnType<typeof evaluate>, mode: Mode) {
  const wr = mode === 'resist' ? 12 : 2 + Math.max(ore.resistance, 0) * 6
  const wi = mode === 'stable' ? 12 : 1 + (ore.instability / 1000) * 4
  return e.resistance * wr + (e.instability / 1000) * wi - e.power / 4000 - (e.window - 100) / 400 + e.price / (mode === 'budget' ? 30_000 : 400_000)
}

function* combos<T>(items: T[], k: number, from = 0): Generator<T[]> {
  if (k === 0) {
    yield []
    return
  }
  for (let i = from; i < items.length; i++) for (const rest of combos(items, k - 1, i)) yield [items[i], ...rest]
}

function bestSetup(ore: Ore, gear: MiningGearFile, size: number, mode: Mode): Setup | null {
  const budget = mode === 'budget'
  const buyable = <T extends { price: number | null }>(x: T) => x.price != null
  const lasers = gear.lasers.filter((l) => l.size === size && buyable(l))
  // only modules touching resistance, instability or power are worth trying (one active at a time)
  const useful = gear.modules.filter((m) => buyable(m) && (m.resistance || m.instability || (m.power ?? 0) > 0))
  const passive = useful.filter((m) => m.kind === 'passive')
  const active = useful.filter((m) => m.kind === 'active')
  const gadgets: (MiningGadget | null)[] = [null, ...gear.gadgets.filter(buyable)]
  let best: { s: number; laser: MiningLaser; modules: MiningModule[]; gadget: MiningGadget | null } | null = null
  for (const laser of lasers)
    for (let n = 0; n <= laser.moduleSlots; n++)
      for (const pas of combos(passive, n))
        for (const act of [[], ...active.map((a) => [a])] as MiningModule[][]) {
          if (pas.length + act.length > laser.moduleSlots) continue
          for (const gadget of budget ? [null] : gadgets) {
            const modules = [...pas, ...act]
            const s = cost(ore, evaluate(ore, laser, modules, gadget), mode)
            if (!best || s < best.s) best = { s, laser, modules, gadget }
          }
        }
  if (!best) return null
  return {
    label: t(MODE[mode].label),
    hint: t(MODE[mode].hint),
    laser: best.laser,
    modules: best.modules,
    gadget: best.gadget,
    ...evaluate(ore, best.laser, best.modules, best.gadget),
  }
}

export function obtainPlan(ore: Ore, gear: MiningGearFile): ObtainPlan {
  const method = ore.methods.includes('ship') ? 'ship' : ore.methods.includes('ground') ? 'ground' : 'fps'
  const res = Math.max(ore.resistance, 0)
  const inst = ore.instability
  const level =
    res >= 0.9
      ? {
          id: 'extreme' as const,
          label: t('Extrême'),
          text: t('Un des minerais les plus durs du jeu : il faut changer de tête de minage, et idéalement venir à plusieurs.'),
        }
      : res >= 0.55 || inst >= 650
        ? {
            id: 'difficile' as const,
            label: t('Difficile'),
            text: t('Faisable en solo, mais la tête d’origine peine : un meilleur équipement change tout.'),
          }
        : res >= 0.25 || inst >= 300
          ? { id: 'moyen' as const, label: t('Moyen'), text: t('Le vaisseau d’origine suffit, avec un peu de doigté sur la jauge.') }
          : { id: 'facile' as const, label: t('Facile'), text: t('Parfait pour débuter : rien à changer, il suffit de trouver le bon rocher.') }
  if (method !== 'ship')
    level.text =
      method === 'ground'
        ? t('Se mine avec un petit véhicule (ROC ou ATLS GEO), pas avec un vaisseau.')
        : t('Se ramasse à la main avec le multi-outil, à pied.')

  const laserBy = new Map(gear.lasers.map((l) => [l.slug, l]))
  const vehicles: VehicleFit[] = gear.vehicles
    .filter((v) => v.price != null)
    .map((v) => {
      const stockLaser = v.heads[0]?.stock ? laserBy.get(v.heads[0].stock) : undefined
      const stock = stockLaser ? evaluate(ore, stockLaser, [], null) : null
      const heads = v.heads.reduce((n, h) => n + h.count, 0)
      if (!v.methods.includes(method as 'ship'))
        return {
          v,
          verdict: 'no' as const,
          why:
            method === 'ship'
              ? t('Ce minerai pousse dans de gros rochers : un véhicule terrestre ne peut pas les casser.')
              : method === 'ground'
                ? t('Ces gisements sont trop petits pour un laser de vaisseau : il faut un ROC ou un ATLS GEO.')
                : t('Cette gemme se ramasse à pied, au multi-outil.'),
          stock: null,
        }
      if (method === 'ship' && res >= 0.9 && heads < 2 && stock && stock.resistance > 0.9)
        return { v, verdict: 'hard' as const, why: t('Possible seulement en changeant la tête d’origine, et sur des rochers de petite taille.'), stock }
      if (method === 'ship' && res >= 0.9 && heads >= 2)
        return {
          v,
          verdict: 'ok' as const,
          why: t('{n} lasers qui s’additionnent sur le même rocher : le plus sûr pour les minerais durs (équipage conseillé).', { n: heads }),
          stock,
        }
      return { v, verdict: 'ok' as const, why: v.cargo ? t('{n} SCU de soute à minerai.', { n: v.cargo }) : t('Fait l’affaire.'), stock }
    })
    .sort((a, b) => ['ok', 'hard', 'no'].indexOf(a.verdict) - ['ok', 'hard', 'no'].indexOf(b.verdict) || (a.v.price ?? 0) - (b.v.price ?? 0))

  const setups: Setup[] = []
  if (method === 'ship' && (res >= 0.25 || inst >= 300)) {
    const key = (x: Setup) => [x.laser.slug, ...x.modules.map((m) => m.slug), x.gadget?.slug].join('|')
    const modes: Mode[] = ['budget', 'resist', ...(inst >= 600 ? (['stable'] as Mode[]) : [])]
    for (const mode of modes) {
      const x = bestSetup(ore, gear, 1, mode)
      if (x && !setups.some((y) => key(y) === key(x))) setups.push(x)
    }
    const mole = bestSetup(ore, gear, 2, res >= 0.9 ? 'resist' : 'budget')
    if (mole && res >= 0.55) setups.push({ ...mole, label: t('Sur un MOLE'), hint: t('À monter sur chacune des 3 têtes du MOLE, pour les plus gros rochers.') })
  }

  const systems = [...new Set(ore.spots.map((s) => s.system))]
  const warnings: ObtainPlan['warnings'] = []
  if (inst >= 600)
    warnings.push({
      tone: 'red',
      title: t('Rocher explosif'),
      text: t(
        'Très instable : si la jauge de charge part dans le rouge, le rocher explose et abîme le vaisseau. Monte la puissance doucement et reste dans la zone verte.',
      ),
    })
  if (res >= 0.9)
    warnings.push({
      tone: 'amber',
      title: t('Très résistant'),
      text: t(
        'Avec la tête d’origine, les gros rochers ne cassent pas. Vise les petits rochers, change de tête, colle un gadget (Sabir, OptiMax) ou viens avec un MOLE.',
      ),
    })
  if (systems.length === 1 && systems[0] !== 'Stanton')
    warnings.push({
      tone: 'red',
      title: t('Seulement à {system}', { system: systems[0] }),
      text: t(
        'On ne le trouve qu’à {system} : pas de loi hors des stations, des pirates guettent les mineurs. Viens accompagné et ne remplis pas la soute trop loin d’une station.',
        { system: systems[0] },
      ),
    })
  if (method === 'ship')
    warnings.push({
      tone: 'cyan',
      title: t('La cargaison n’est pas assurée'),
      text: t('Si le vaisseau est détruit, le minerai est perdu. Va raffiner dès que la soute est pleine plutôt que d’enchaîner.'),
    })
  if (method === 'ground')
    warnings.push(
      {
        tone: 'amber',
        title: t('Un véhicule à emmener'),
        text: t(
          'Le ROC et l’ATLS GEO ne volent pas : il faut un vaisseau avec une soute et une rampe pour les déposer sur place (Cutlass, Freelancer, Constellation…).',
        ),
      },
      {
        tone: 'cyan',
        title: t('Petite soute'),
        text: t('Le ROC ne garde que quelques SCU de gemmes : on fait des allers-retours vers le vaisseau pour décharger.'),
      },
    )
  if (method === 'fps')
    warnings.push(
      {
        tone: 'cyan',
        title: t('De la place dans le sac'),
        text: t('Les gemmes vont dans ton inventaire : un sac à dos et une armure avec de la capacité permettent d’en ramener beaucoup plus.'),
      },
      {
        tone: 'amber',
        title: t('À pied, tu es vulnérable'),
        text: t('Ces gisements sont souvent dans des grottes ou au sol, loin de toute station : prends une arme, des soins et de quoi respirer.'),
      },
    )
  return { level, method, vehicles, setups, warnings, systems }
}
