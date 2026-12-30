import { CRATE, CRATE_SIZES, crateCounts, maxCrate, type ShipCargo } from '@/lib/ships/cargo'
import type { HoldGrid } from '@/lib/ships/types'
import { num } from '@/lib/ui'
import { intlLocale, t } from '@/i18n/runtime'

// every crate size of the game, whether this hold takes it, and how many fit when the grids are known
export function CrateTable({ c, compact }: { c: ShipCargo; compact?: boolean }) {
  return (
    <div className={`crates${compact ? ' crates--compact' : ''}`}>
      <ul>
        {CRATE_SIZES.map((size) => {
          const ok = c.sizes.includes(size)
          const n = c.counts?.[size]
          return (
            <li
              key={size}
              className={ok ? 'is-ok' : 'is-no'}
              title={ok ? t('Caisses de {size} SCU acceptées', { size }) : t('Pas de caisse de {size} SCU', { size })}
            >
              {/* drawn to scale, its height is the size step */}
              <span className="crate-box" style={{ '--s': CRATE_SIZES.indexOf(size) }} aria-hidden="true" />
              <b>{size}</b>
              <small>SCU</small>
              <em>{ok ? (n ? `× ${n.toLocaleString(intlLocale())}` : t('oui')) : t('non')}</em>
            </li>
          )
        })}
      </ul>
      {!compact && !c.counts ? <p className="muted">{t('Tailles acceptées ; le nombre de caisses n’est pas connu pour ce vaisseau.')}</p> : null}
    </div>
  )
}

// SCU cubes to metres, as the game shows them
const m = (cubes: number) => num(cubes * 1.25, 2)

// why the next crate size up stays on the dock: the game's own limit, a hold too small for it, or simply not taken
export function crateLimit(grids: HoldGrid[], c: ShipCargo | undefined): string | null {
  const top = maxCrate(c)
  if (!grids.length || !top) return null
  if (top === 32) return t('Les plus grosses caisses du jeu (32 SCU) passent dans cette soute.')
  const next = CRATE_SIZES.find((x) => x > top)!
  const [a, h, b] = CRATE[next]
  const box = t('{a} × {b} m au sol et {h} m de haut', { a: m(a), b: m(b), h: m(h) })
  // room for it in these grids, game limit aside
  const room = (list: HoldGrid[]) =>
    crateCounts(
      list.map((g) => [g.w, g.h, g.l]),
      [next],
    )[next] ?? 0
  const capped = grids.filter((g) => g.box != null && g.box < next)
  const cap = Math.max(0, ...capped.map((g) => g.box!))
  if (capped.length && !room(grids.filter((g) => !capped.includes(g)))) {
    if (room(capped))
      return t('Une caisse de {next} SCU ({box}) aurait la place, mais le jeu limite cette soute à des caisses de {cap} SCU au plus.', { next, box, cap })
    if (capped.length === grids.length)
      return t('Le jeu limite cette soute à des caisses de {cap} SCU au plus, et une caisse de {next} SCU ({box}) n’y tiendrait pas de toute façon.', {
        cap,
        next,
        box,
      })
  }
  if (!room(grids)) {
    const tallest = Math.max(...grids.map((g) => g.h))
    return tallest < h
      ? t('Pas de caisse de {next} SCU : elle fait {h} m de haut, la soute seulement {tallest} m.', { next, h: m(h), tallest: m(tallest) })
      : t('Pas de caisse de {next} SCU : elle fait {a} × {b} m au sol, aucune grille n’est assez grande pour la poser.', { next, a: m(a), b: m(b) })
  }
  return t('Les grilles auraient la place pour une caisse de {next} SCU, mais elle n’est pas acceptée à bord.', { next })
}
