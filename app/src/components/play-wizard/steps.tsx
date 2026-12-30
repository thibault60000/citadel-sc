'use client'

import { useState } from 'react'
import { LEVELS, type Level } from '@/lib/play/engine'
import type { Group, PlayCatalog, PlayShip, Start } from '@/lib/play/types'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon, type IconName } from '../icon'
import { BUDGETS, duration } from './time'

export function StepWhere({ cat, at, onPick }: { cat: PlayCatalog; at: string | null; onPick: (k: string) => void }) {
  const t = useT()
  const current = cat.starts.find((s) => s.key === at) ?? null
  // the current place's system, else the first, so its places show at once
  const [sys, setSys] = useState<string>(current?.system ?? cat.systems[0]?.name ?? '')
  const list = cat.starts.filter((s) => s.system === sys)
  return (
    <>
      <h2 className="ss-q" tabIndex={-1}>
        {t('Où es-tu ?')}
      </h2>
      <div className="ss-seg" role="group" aria-label={t('Système')}>
        {cat.systems.map((x) => (
          <button
            key={x.name}
            type="button"
            className={`ss-system${x.name === sys ? ' is-on' : ''}`}
            aria-pressed={x.name === sys}
            onClick={() => setSys(x.name)}
          >
            <i aria-hidden="true" style={{ background: x.color }} />
            {x.name}
            <small>{cat.starts.filter((s) => s.system === x.name).length}</small>
          </button>
        ))}
      </div>
      <div className="ss-places">
        {list.map((s) => (
          <button key={s.key} type="button" className={`ss-place${s.key === at ? ' is-on' : ''}${s.home ? ' is-home' : ''}`} onClick={() => onPick(s.key)}>
            <b>{s.label}</b>
            <small>
              {s.hub ? t('Départ depuis {hub}', { hub: s.hub }) : null}
              {s.count && s.count > 1 ? ` · ${t('{n} lieux autour', { n: s.count })}` : ''}
            </small>
            {s.home || s.rentals || s.shipShop || s.shops || s.refinery ? (
              <span className="ss-labs">
                {s.home ? <em>{t('Ville de départ')}</em> : null}
                {s.rentals ? <em>{t('Location')}</em> : null}
                {s.shipShop ? <em>{t('Vaisseaux')}</em> : null}
                {s.shops ? <em>{t('Boutiques')}</em> : null}
                {s.refinery ? <em>{t('Raffinerie')}</em> : null}
              </span>
            ) : null}
          </button>
        ))}
        {!list.length ? <p className="muted">{t('Aucune planète habitée ici.')}</p> : null}
      </div>
    </>
  )
}

export function StepTime({ budget, onPick }: { budget: number | null; onPick: (m: number) => void }) {
  const t = useT()
  return (
    <>
      <h2 className="ss-q" tabIndex={-1}>
        {t('Combien de temps as-tu ?')}
      </h2>
      <div className="ss-times">
        {BUDGETS.map((b) => (
          <button
            key={b.min}
            type="button"
            className={`ss-time${b.min === budget ? ' is-on' : ''}`}
            aria-pressed={b.min === budget}
            onClick={() => onPick(b.min)}
          >
            {t(b.label)}
          </button>
        ))}
      </div>
    </>
  )
}

export function StepWhat({
  cat,
  start,
  budget,
  group,
  act,
  onGroup,
  onAct,
}: {
  cat: PlayCatalog
  start: Start
  budget: number
  group: Group | null
  act: string | null
  onGroup: (g: Group) => void
  onAct: (a: string) => void
}) {
  const t = useT()
  const count = (g: Group) => cat.activities.filter((a) => a.group === g).length
  // starts on the chosen activity's family (fresh each time the step opens), else the first with something to play
  const [tab, setTab] = useState<Group | null>(group)
  const shown = tab ?? cat.groups.find((g) => count(g.id))?.id ?? null
  const g = cat.groups.find((x) => x.id === shown)
  const list = cat.activities.filter((a) => a.group === shown)
  return (
    <>
      <h2 className="ss-q" tabIndex={-1}>
        {t('Envie de quoi ?')}
      </h2>
      <div className="ss-seg ss-tabs" role="tablist" aria-label={t('Familles d’activités')}>
        {cat.groups.map((x) => {
          const n = count(x.id)
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={x.id === shown}
              className={`ss-tab${x.id === shown ? ' is-on' : ''}`}
              onClick={() => {
                setTab(x.id)
                onGroup(x.id)
              }}
              disabled={!n}
              title={n ? t(x.pitch) : x.note ? t(x.note) : undefined}
            >
              <Icon name={x.icon as IconName} size={18} />
              <span>{t(x.label)}</span>
              {n ? <small>{n}</small> : null}
            </button>
          )
        })}
      </div>
      {g ? (
        <>
          {list.length ? (
            <div className="ss-acts" role="tabpanel">
              {list.map((a) => {
                const short = a.minMinutes > budget
                const local = a.missions.filter((m) => !m.systems.length || m.systems.includes(start.system)).length
                return (
                  <button key={a.id} type="button" className={`ss-act${a.id === act ? ' is-on' : ''}${short ? ' is-short' : ''}`} onClick={() => onAct(a.id)}>
                    <Icon name={a.icon as IconName} size={20} />
                    <span className="ss-act-body">
                      <b>{t(a.label)}</b>
                      <span>{t(a.pitch)}</span>
                      <em>
                        {short ? t('au moins {d}', { d: duration(a.minMinutes) }) : t('dès {d}', { d: duration(a.minMinutes) })}
                        {a.missions.length ? ` · ${t('{n} dans {system}', { n: nb(local, 'contrat'), system: start.system })}` : ''}
                      </em>
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="muted">{t(g.note ?? 'Rien pour le moment.')}</p>
          )}
        </>
      ) : null}
    </>
  )
}

export function StepHangar({
  cat,
  owned,
  hangar,
  level,
  onToggle,
  onLevel,
  onDone,
}: {
  cat: PlayCatalog
  owned: PlayShip[]
  hangar: string[]
  level: Level
  onToggle: (slug: string) => void
  onLevel: (l: Level) => void
  onDone: () => void
}) {
  const t = useT()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const found = needle.length >= 2 ? cat.ships.filter((s) => !hangar.includes(s.slug) && s.name.toLowerCase().includes(needle)).slice(0, 8) : []
  return (
    <>
      <h2 className="ss-q" tabIndex={-1}>
        {t('Ton hangar et ton niveau')}
      </h2>
      <div className="ss-hangar">
        <input
          className="ss-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('Ajouter un vaisseau : Cutlass, Hull A, Prospector…')}
        />
        {found.length ? (
          <div className="chips">
            {found.map((s) => (
              <button
                key={s.slug}
                type="button"
                className="chip ss-chip"
                onClick={() => {
                  onToggle(s.slug)
                  setQ('')
                }}
              >
                + {s.name}
              </button>
            ))}
          </div>
        ) : null}
        {owned.length ? (
          <div className="chips">
            {owned.map((s) => (
              <button key={s.slug} type="button" className="chip ss-chip is-owned" onClick={() => onToggle(s.slug)} title={t('Retirer du hangar')}>
                {s.name} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="ss-level">
        <span className="ss-label">{t('Ton niveau')}</span>
        <div className="ss-seg" role="group" aria-label={t('Ton niveau')}>
          {LEVELS.map((l) => (
            <button key={l.id} type="button" className={l.id === level ? 'is-on' : ''} aria-pressed={l.id === level} onClick={() => onLevel(l.id)}>
              {t(l.label)}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--ghost ss-done" onClick={onDone}>
          {t('Valider')}
        </button>
      </div>
    </>
  )
}
