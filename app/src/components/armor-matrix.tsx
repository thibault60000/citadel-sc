'use client'

import { useMemo, useState } from 'react'
import { FAMILY, KIND, SIZE_NAME, type DamageKind, type LabGun, type SizeTier } from '@/lib/guides/armor'
import { num, nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import '@/styles/armor-matrix.css'

// guns by size down, ships by size across; each cell is the share of that gun size that beats the threshold of
// the class's middle ship at full armour, and a click lists those guns

type Filter = DamageKind | 'all'
const FILTERS: [Filter, string][] = [
  ['all', 'Toutes'],
  ['energy', 'Énergie'],
  ['physical', 'Balistique'],
]

const tone = (share: number) => (share >= 0.75 ? 'is-high' : share >= 0.4 ? 'is-mid' : share > 0 ? 'is-low' : 'is-none')

export function PierceMatrix({ guns, tiers }: { guns: LabGun[]; tiers: SizeTier[] }) {
  const t = useT()
  const [kind, setKind] = useState<Filter>('all')
  const [sold, setSold] = useState(true)
  const [cell, setCell] = useState<{ gun: number; ship: number }>({ gun: 3, ship: 3 })

  const pool = useMemo(() => guns.filter((g) => g.size <= 7 && (!sold || g.sold) && (kind === 'all' || g.kind === kind)), [guns, kind, sold])
  const sizes = [...new Set(pool.map((g) => g.size))].sort((a, b) => a - b)
  const wall = (tr: SizeTier, k: DamageKind) => tr[k].mid
  const pierces = (g: LabGun, tr: SizeTier) => g.hit >= wall(tr, g.kind)

  const tier = tiers.find((tr) => tr.size === cell.ship) ?? tiers[0]
  const list = pool
    .filter((g) => g.size === cell.gun)
    .map((g) => ({ g, ok: pierces(g, tier) }))
    .sort((a, b) => Number(b.ok) - Number(a.ok) || b.g.hit - a.g.hit)

  return (
    <div className="panel arm-matrix">
      <div className="arm-matrix-bar">
        <div className="bld-seg arm-matrix-seg" role="group" aria-label={t('Type de dégâts')}>
          {FILTERS.map(([k, label]) => (
            <button key={k} type="button" className={kind === k ? 'is-on' : ''} aria-pressed={kind === k} onClick={() => setKind(k)}>
              {t(label)}
            </button>
          ))}
        </div>
        <label className="arm-matrix-sold">
          <input type="checkbox" checked={sold} onChange={(e) => setSold(e.target.checked)} />
          {t('Seulement les armes vendues en jeu')}
        </label>
      </div>

      <div className="arm-matrix-scroll">
        <table className="arm-grid-table">
          <thead>
            <tr>
              <th scope="col" className="arm-corner">
                {t('Arme')} <Icon name="i-chevron" size={12} /> {t('Vaisseau')}
              </th>
              {tiers.map((tr) => (
                <th key={tr.size} scope="col">
                  <b>{t(SIZE_NAME[tr.size])}</b>
                  <small>
                    {t('seuil')} {kind === 'all' ? `${tr.physical.mid} / ${tr.energy.mid}` : tr[kind].mid}
                  </small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sizes.map((size) => {
              const row = pool.filter((g) => g.size === size)
              return (
                <tr key={size}>
                  <th scope="row">
                    <b>S{size}</b>
                    <small>{nb(row.length, 'arme')}</small>
                  </th>
                  {tiers.map((tr) => {
                    const n = row.filter((g) => pierces(g, tr)).length
                    const share = row.length ? n / row.length : 0
                    const on = cell.gun === size && cell.ship === tr.size
                    return (
                      <td key={tr.size}>
                        <button
                          type="button"
                          className={`arm-cell ${tone(share)}${on ? ' is-on' : ''}`}
                          aria-pressed={on}
                          aria-label={t('Armes S{size} contre vaisseaux {cat} : {n} sur {total} percent', {
                            size,
                            cat: t(SIZE_NAME[tr.size]).toLowerCase(),
                            n,
                            total: row.length,
                          })}
                          onClick={() => setCell({ gun: size, ship: tr.size })}
                        >
                          <b>{Math.round(share * 100)} %</b>
                          <small>
                            {n}/{row.length}
                          </small>
                        </button>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="arm-matrix-detail">
        <h4>
          {t('Armes S{size} contre un vaisseau {cat}', { size: cell.gun, cat: t(SIZE_NAME[tier.size]).toLowerCase() })}{' '}
          <small>({tier.examples.slice(0, 2).join(', ')}…)</small>
        </h4>
        {list.length ? (
          <ul className="arm-matrix-list">
            {list.map(({ g, ok }) => (
              <li key={g.slug} className={ok ? 'is-ok' : 'is-no'}>
                <span className="arm-matrix-mark" aria-hidden="true">
                  {ok ? '✓' : '⊘'}
                </span>
                <span className="arm-matrix-name">
                  <b>{g.name}</b>
                  <small>
                    {t(FAMILY[g.family].label)}
                    {g.pellets > 1 ? ` · ${t('{n} plombs', { n: g.pellets })}` : ''}
                  </small>
                </span>
                <span className="arm-matrix-hit" style={{ '--k': KIND[g.kind].color }}>
                  {num(g.hit, 1)}
                  <small>
                    {' '}
                    / {wall(tier, g.kind)} {t(KIND[g.kind].short)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('Aucune arme de cette taille avec ces filtres.')}</p>
        )}
      </div>
      <p className="arm-legend">
        {t(
          'Une arme perce si le dégât d’un projectile atteint le seuil du vaisseau du milieu de la catégorie, blindage intact. Chaque arme est comparée au seuil de son type de dégâts. Clique sur une case pour voir les armes.',
        )}
      </p>
    </div>
  )
}
