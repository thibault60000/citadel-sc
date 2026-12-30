'use client'

import { useState } from 'react'
import { useT } from '@/i18n/client'
import { isProxied, sized } from '@/lib/images/key'
import { configure, FIGURE_LABEL, FIGURE_UNIT, KIND_LABEL, KIND_TONE, shownFigures, type Figure, type Figures, type ModularShip } from '@/lib/ships/modules'
import { modularShip, SWAP_DEFAULT } from '@/lib/ships/modular-ships'
import { nb, num } from '@/lib/ui'
import { ModuleTable, type ModuleRow } from './module-table'
import { BayDiagram, type BayPick } from './ship-module-art'
import '@/styles/ship-modules.css'

// modular ship bays, hands on: a view from above with lit bays, configurations, a picker per bay, a module table
// used on /ships/modules and on modular ship sheets (compact drops the title); nothing is kept
// `plan` is a top render the bays sit on, `photo` any other picture; with neither the hull is drawn

// px
const PLAN_HEIGHT = 340

// e.g. "+38 SCU", "4 torpilles"
function brings(f: Figures): string {
  const out = (Object.keys(FIGURE_LABEL) as Figure[]).filter((k) => f[k]).map((k) => (k === 'scu' ? `+${num(f.scu)} SCU` : nb(f[k]!, ...FIGURE_UNIT[k])))
  return out.length ? out.join(' · ') : '—'
}

export function ModuleBay({ id, compact = false, plan, photo }: { id: ModularShip['id']; compact?: boolean; plan?: string | null; photo?: string | null }) {
  const ship = modularShip(id)!
  const t = useT()
  const start = ship.presets.find((p) => p.id === ship.start) ?? ship.presets[0]
  const [pick, setPick] = useState<Record<string, string>>(start.pick)
  const [broken, setBroken] = useState(false)
  const totals = configure(ship, pick)
  const figures = shownFigures(ship, totals).filter((f) => f.value > 0 || (f.figure === 'scu' && ship.base.scu))
  const byId = new Map(ship.modules.map((m) => [m.id, m]))
  const fitted = new Set(Object.values(pick))
  const soon = ship.status !== 'ingame'
  const active = ship.presets.find((p) => ship.slots.every((s) => p.pick[s.id] === pick[s.id]))?.id
  const drawn = plan && ship.plan && !broken ? ship.plan : null
  const shown = !drawn && photo && !broken ? photo : null

  const rows: ModuleRow[] = ship.modules.map((m) => ({
    id: m.id,
    kind: m.kind,
    name: t(m.name),
    summary: m.summary,
    facts: m.facts,
    price: m.price,
    on: !soon && fitted.has(m.id),
    chip: m.planned
      ? { label: soon ? t('Annoncé') : t('Pas encore en jeu'), tone: 'soon' }
      : !soon && fitted.has(m.id)
        ? { label: t('Monté'), tone: 'on' }
        : undefined,
  }))

  // a copy sized for the stage; its broken state is caught even when it failed before hydration
  const picture = (src: string, alt: string, size?: { w: number; h: number }) => (
    <img
      src={sized(src, 1280)}
      srcSet={isProxied(src) ? `${sized(src, 640)} 640w, ${sized(src, 1280)} 1280w` : undefined}
      sizes={isProxied(src) ? '(max-width: 760px) 92vw, 600px' : undefined}
      alt={alt}
      width={size?.w}
      height={size?.h}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onError={() => setBroken(true)}
      ref={(el) => {
        if (el?.complete && !el.naturalWidth) setBroken(true)
      }}
    />
  )

  return (
    <section className={`mb${compact ? ' mb--compact' : ''}${soon ? ' mb--soon' : ' mb--live'}`} id={`modules-${ship.id}`} aria-label={ship.name}>
      {compact ? null : (
        <header className="mb-head">
          <p className="eyebrow">
            {ship.maker}
            <span className={`mods-flag mods-flag--${soon ? 'soon' : 'live'}`}>{soon ? t('Pas encore en jeu') : t('En jeu')}</span>
          </p>
          <h2>{ship.name}</h2>
          <p className="mb-intro">{t(ship.intro)}</p>
        </header>
      )}
      {soon && ship.statusNote ? (
        <p className="mb-status" role="note">
          {t(ship.statusNote)}
        </p>
      ) : null}

      <div className="mb-board">
        <div className={`mb-stage${drawn ? ' mb-stage--plan' : shown ? ' mb-stage--photo' : ''}`}>
          {drawn ? (
            <div className="mb-plan" style={{ aspectRatio: `${drawn.w} / ${drawn.h}`, width: `min(100%, ${Math.round((PLAN_HEIGHT * drawn.w) / drawn.h)}px)` }}>
              {picture(plan!, t('{name} vu de dessus', { name: ship.name }), drawn)}
              {ship.slots.map((s) => {
                const m = byId.get(pick[s.id])
                return s.box ? (
                  <span
                    key={s.id}
                    className={`mb-spot mb-tone--${KIND_TONE[m?.kind ?? 'empty']}${s.above ? ' mb-spot--above' : ''}`}
                    style={{ left: `${s.box[0]}%`, top: `${s.box[1]}%`, width: `${s.box[2]}%`, height: `${s.box[3]}%` }}
                  >
                    <b>
                      {t(s.short)} · {m ? t(m.name) : '—'}
                    </b>
                  </span>
                ) : null
              })}
            </div>
          ) : shown ? (
            <>
              {picture(shown, ship.name)}
              <p className="mb-stage-picks">
                {ship.slots.map((s) => {
                  const m = byId.get(pick[s.id])
                  return (
                    <span key={s.id} className={`mb-tone--${KIND_TONE[m?.kind ?? 'empty']}`}>
                      {t(s.short)} · {m ? t(m.name) : '—'}
                    </span>
                  )
                })}
              </p>
            </>
          ) : (
            <BayDiagram
              ship={ship.id}
              picks={Object.fromEntries(
                ship.slots.map((s) => {
                  const m = byId.get(pick[s.id])
                  return [s.id, m ? ({ kind: m.kind, tier: m.tier, name: t(m.name) } satisfies BayPick) : null]
                }),
              )}
              labels={Object.fromEntries(ship.slots.map((s) => [s.id, t(s.label)]))}
            />
          )}
          {soon ? <span className="mb-stage-tag">{t('Pas encore jouable')}</span> : null}
        </div>

        <div className="mb-side">
          <div className="mb-group">
            <h3 className="mb-label">{t('Configurations types')}</h3>
            <div className="mb-presets" role="group" aria-label={t('Configurations types')}>
              {ship.presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={active === p.id ? 'is-on' : undefined}
                  aria-pressed={active === p.id}
                  onClick={() => setPick(p.pick)}
                >
                  {t(p.label)}
                </button>
              ))}
            </div>
          </div>
          <div className="mb-group">
            <h3 className="mb-label">{t('Ce que ça donne')}</h3>
            {figures.length ? (
              <dl className="mb-totals" aria-live="polite">
                {figures.map(({ figure, value }) => (
                  <div key={figure}>
                    <dt>{t(FIGURE_LABEL[figure])}</dt>
                    <dd>
                      {num(value)}
                      {figure === 'scu' ? <small> SCU</small> : null}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mb-empty" aria-live="polite">
                {t('Rien d’embarqué : les baies sont vides.')}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mb-group">
        <h3 className="mb-h">{t('Choisis un module par baie')}</h3>
        <div className="mb-slots">
          {ship.slots.map((s) => (
            <fieldset key={s.id} className="mb-slot">
              <legend>
                {t(s.label)} <small>{s.port}</small>
              </legend>
              {ship.modules
                .filter((m) => m.fits[s.id])
                .map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`mb-opt mb-tone--${KIND_TONE[m.kind]}${pick[s.id] === m.id ? ' is-on' : ''}`}
                    aria-pressed={pick[s.id] === m.id}
                    disabled={m.planned}
                    onClick={() => setPick((p) => ({ ...p, [s.id]: m.id }))}
                  >
                    <i aria-hidden="true" />
                    <span className="mb-opt-name">
                      <b>{t(m.name)}</b>
                      <small>{m.planned ? t('Pas encore en jeu') : t(KIND_LABEL[m.kind])}</small>
                    </span>
                    <span className="mb-opt-brings">{brings(m.fits[s.id])}</span>
                  </button>
                ))}
            </fieldset>
          ))}
        </div>
      </div>

      <div className="mb-group">
        <h3 className="mb-h">{t('Les modules en détail')}</h3>
        <ModuleTable rows={rows} t={t} />
      </div>

      {ship.leak ? (
        <p className="mb-leak">
          <b>4.10.3</b>
          <span>
            {t(ship.leak)} <em>{t('Annoncé dans les notes de l’Evocati, à confirmer à la sortie.')}</em>
          </span>
        </p>
      ) : null}
      {ship.status === 'ingame' ? <p className="mb-swap">{t(ship.swap ?? SWAP_DEFAULT)}</p> : null}
    </section>
  )
}
