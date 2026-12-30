'use client'

import { useMemo, useState } from 'react'
import type { Bays, BuildData, Off, Picks } from '@/lib/ships/build'
import { powerGrid, splitPower, type FlightMode, type PowerColumn } from '@/lib/ships/power'
import { compact, num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import { StatGlyph } from './stat-glyph'
import { POWER_GLYPH, cellUnit } from './power-glyph'
import '@/styles/power-lab.css'

// « Alimentation » on the ship page: pips from the chosen power plants shared out between systems,
// one column per system as on the in-game power screen; a part switched off in the slots leaves its column
// it shows the grid balance, not what a pip does to damage or speed (the game's formulas are not in our data)

const pips = (v: number) => num(v, v % 1 ? 1 : 0)

function Column({
  c,
  value,
  unit,
  cut,
  onSet,
  onToggle,
}: {
  c: PowerColumn
  value: number
  unit: number
  cut: boolean
  onSet: (v: number) => void
  onToggle: () => void
}) {
  const t = useT()
  const label = t(c.label)
  const live = c.state === 'on' && !cut
  const cells = Math.ceil(c.cap / unit - 1e-9)
  const why = c.state === 'mode' ? (c.key === 'Shield' ? t('Coupés en NAV') : t('Coupé en SCM')) : c.state === 'off' ? t('Pièces éteintes') : null
  return (
    <li className={`pw-col${live ? '' : ' is-off'}`}>
      <span className="pw-val">
        {live ? pips(value) : '—'}
        <small>/{pips(c.cap)}</small>
      </span>
      <span className="pw-stack" role="group" aria-label={label}>
        {cells ? (
          Array.from({ length: cells }, (_, i) => {
            const lo = i * unit
            const hi = Math.min(c.cap, (i + 1) * unit)
            const fill = live ? Math.max(0, Math.min(1, (value - lo) / (hi - lo))) : 0
            // below this line the system stops running
            const floor = live && c.min > 0 && c.min < c.cap && Math.abs(c.min - hi) < 0.05
            return (
              <button
                key={i}
                type="button"
                className={`pw-pip${fill >= 0.999 ? ' is-full' : fill > 0 ? ' is-half' : ''}${floor ? ' is-min' : ''}`}
                disabled={!live}
                onClick={() => onSet(Math.abs(value - hi) < 1e-9 ? lo : hi)}
                aria-label={t('{n} pips : {name}', { n: pips(hi), name: label })}
              />
            )
          })
        ) : (
          <i className="pw-pip pw-pip--none" />
        )}
      </span>
      {/* the system's switch, one quiet button under the column */}
      <button
        type="button"
        className="pw-sw"
        disabled={c.state === 'mode'}
        aria-pressed={live}
        title={why ?? (live ? t('Couper : {name}', { name: label }) : t('Rallumer : {name}', { name: label }))}
        aria-label={live ? t('Couper : {name}', { name: label }) : t('Rallumer : {name}', { name: label })}
        onClick={onToggle}
      >
        <StatGlyph name={POWER_GLYPH[c.key] ?? 'boost'} size={15} />
        <span className="pw-name">{label}</span>
      </button>
    </li>
  )
}

export function PowerLab({
  d,
  picks,
  off,
  bays,
  onSwitch,
}: {
  d: BuildData
  picks: Picks
  off: Off
  bays?: Bays
  onSwitch: (units: string[], on: boolean) => void
}) {
  const t = useT()
  const [mode, setMode] = useState<FlightMode>('scm')
  const grid = useMemo(() => powerGrid(d, picks, off, mode, bays), [d, picks, off, mode, bays])
  // pips moved by system, and the systems cut here that have no part to switch off in the list
  const [alloc, setAlloc] = useState<Record<string, number>>({})
  const [cut, setCut] = useState<Record<string, boolean>>({})
  if (!grid) return null

  const { gen, columns } = grid
  const unit = cellUnit(Math.max(0, ...columns.map((c) => c.cap)))
  const live = columns.filter((c) => c.state === 'on' && !cut[c.key])
  const start = splitPower(
    gen,
    live.map((c) => c.cap),
  )
  const value = (c: PowerColumn) => {
    const i = live.indexOf(c)
    return i < 0 ? 0 : Math.min(c.cap, alloc[c.key] ?? start[i])
  }
  const used = Math.round(columns.reduce((a, c) => a + value(c), 0) * 10) / 10
  const free = Math.round((gen - used) * 10) / 10
  const touched = Object.keys(alloc).length > 0 || Object.keys(cut).length > 0
  const reset = () => (setAlloc({}), setCut({}))
  const toggle = (c: PowerColumn) => {
    const on = c.state === 'on' && !cut[c.key]
    // a system made of parts switches them off in the list too; others only lose their pips here
    if (c.units.length && !cut[c.key]) onSwitch(c.units, !on)
    else setCut((x) => (on ? { ...x, [c.key]: true } : Object.fromEntries(Object.entries(x).filter(([k]) => k !== c.key))))
  }

  const m = d.ship.modes?.[mode]
  const secs = (v: number | null | undefined) => (v ? `${num(v, v < 10 ? 2 : 1)} s` : null)
  const facts = (
    [
      [
        t('Vitesse'),
        m?.speed ? `${num(m.speed)} m/s` : null,
        mode === 'scm' ? t('Vitesse de croisière, boucliers levés') : t('Vitesse maximale, boucliers coupés'),
      ],
      [t('Boost'), m?.boost ? `${num(m.boost)} m/s` : null, t('Vitesse en postcombustion')],
      [t('Accélération'), secs(m?.to), mode === 'scm' ? t('de l’arrêt à la vitesse SCM') : t('de l’arrêt à la vitesse max')],
      [t('Freinage'), secs(m?.stop), mode === 'scm' ? t('de la vitesse SCM à l’arrêt') : t('de la vitesse max à l’arrêt')],
      [t('Signature EM'), m?.em ? compact(m.em) : null, mode === 'scm' ? t('électromagnétique, boucliers levés') : t('électromagnétique, quantique prêt')],
    ] as [string, string | null, string][]
  ).filter((f): f is [string, string, string] => Boolean(f[1]))

  return (
    <section className={`panel block pw pw--${mode}`} aria-label={t('Alimentation')}>
      <header className="pw-head">
        <h2>
          <Icon name="i-fuel" size={18} /> {t('Alimentation')}
        </h2>
        <div className="pw-modes" role="group" aria-label={t('Mode de vol')}>
          <button type="button" className={mode === 'scm' ? 'is-on' : ''} aria-pressed={mode === 'scm'} onClick={() => (setMode('scm'), setAlloc({}))}>
            SCM
          </button>
          <button type="button" className={mode === 'nav' ? 'is-on' : ''} aria-pressed={mode === 'nav'} onClick={() => (setMode('nav'), setAlloc({}))}>
            NAV
          </button>
        </div>
      </header>

      {/* what the mode gives the ship, beside what it costs in power */}
      {facts.length ? (
        <dl className="pw-facts">
          {facts.map(([label, value, sub]) => (
            <div key={label} title={sub}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className={`pw-sum${free < -0.05 ? ' is-over' : ''}`}>
        <div>
          <b>{pips(gen)}</b>
          <small>{t('pips produits')}</small>
        </div>
        <div>
          <b>{pips(used)}</b>
          <small>{t('pips répartis')}</small>
        </div>
        <div>
          <b>{free < 0 ? `−${num(-free, 1)}` : pips(free)}</b>
          <small>{free < -0.05 ? t('en surcharge') : t('pips libres')}</small>
        </div>
      </div>
      <div className="pw-grid" aria-hidden="true">
        {Array.from({ length: Math.min(60, Math.max(Math.ceil(gen), Math.ceil(used))) }, (_, i) => (
          <i key={i} className={i < Math.floor(used + 0.001) ? (i >= gen ? 'is-over' : 'is-used') : i < used ? 'is-half' : ''} />
        ))}
      </div>
      {free < -0.05 ? (
        <p className="pw-warn">
          {t('Tu répartis plus de pips que les générateurs n’en produisent : retires-en à un système ou prends un générateur plus puissant.')}
        </p>
      ) : null}

      <ul className="pw-cols">
        {columns.map((c) => (
          <Column
            key={c.key}
            c={c}
            value={value(c)}
            unit={unit}
            cut={Boolean(cut[c.key])}
            onSet={(v) => setAlloc((a) => ({ ...a, [c.key]: Math.max(0, Math.min(c.cap, Math.round(v * 10) / 10)) }))}
            onToggle={() => toggle(c)}
          />
        ))}
      </ul>
      {unit > 1 ? <p className="pw-scale muted">{t('Une case = {n} pips', { n: unit })}</p> : null}
      {columns.some((c) => c.state === 'mode') ? (
        <p className="pw-mode">
          {mode === 'nav'
            ? t('En NAV, les boucliers sont coupés et le moteur quantique prend du courant.')
            : t('En SCM, le moteur quantique est coupé : passe en NAV pour voir ce qu’il prend.')}
        </p>
      ) : null}
      <p className="pw-foot muted">
        {t(
          'Une colonne par système, comme sur l’écran d’énergie du jeu : clique un pip pour répartir, le nom du système pour le couper. Le cran orange marque le minimum pour qu’il reste allumé. L’effet des pips sur les dégâts, la vitesse et les boucliers n’est pas simulé.',
        )}
        {touched ? (
          <>
            {' '}
            <button type="button" className="pw-reset" onClick={reset}>
              {t('Revenir à la répartition de départ')}
            </button>
          </>
        ) : null}
      </p>
    </section>
  )
}
