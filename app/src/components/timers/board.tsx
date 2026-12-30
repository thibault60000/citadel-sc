'use client'

import Link from '@/components/link'
import { useState } from 'react'
import { alertPrefs, askNotify, canNotify, chime, EARLY, notifyState } from '@/lib/timers/alerts'
import { GROUPS } from '@/lib/timers/catalog'
import { customTimers, deleteCustom, pins, setOverride, togglePin, useDefs } from '@/lib/timers/custom'
import { span, useNow } from '@/lib/timers/store'
import type { Confidence, TimerDef } from '@/lib/timers/types'
import { useHydrated } from '@/lib/local-store'
import { InlineConfirm } from '../floating'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { Select } from '../select'
import { Section } from '@/components/section'
import { ExecHangar } from './exec-hangar'
import { CustomEditor, EditDurations } from './forms'
import { RunCard } from './run-card'
import { lengthOf, useLive } from './shared'
import { TimerStart } from './start'

const CONFIDENCE: Record<Confidence, { label: string; tone: string; hint: string }> = {
  high: { label: 'Vérifié', tone: 'chip--green', hint: 'Au moins deux sources indépendantes donnent la même valeur' },
  medium: { label: 'Probable', tone: 'chip--amber', hint: 'Une bonne source, ou des sources un peu différentes' },
  low: { label: 'À confirmer', tone: 'chip--red', hint: 'Les sources ne sont pas d’accord ou datent : vérifie en jeu' },
}

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

function DefRow({ def }: { def: TimerDef }) {
  const t = useT()
  const pinned = pins.use().includes(def.id)
  const own = def.own ? customTimers.use().find((c) => c.id === def.id) : undefined
  const [edit, setEdit] = useState(false)
  const c = CONFIDENCE[def.confidence]
  const length = lengthOf(def)
  return (
    <li className={`tm-def${def.own ? ' is-own' : ''}`} id={`m-${def.id}`}>
      <div className="tm-def-main">
        <h3>
          {def.href ? <Link href={def.href}>{t(def.name)}</Link> : t(def.name)}
          {def.own ? (
            <span className="chip mini chip--violet">{t('Perso')}</span>
          ) : (
            <span className={`chip mini ${c.tone}`} title={t(c.hint)}>
              {t(c.label)}
            </span>
          )}
          {def.edited ? (
            <span className="chip mini" title={t('Tu as changé ses durées')}>
              {t('Tes durées')}
            </span>
          ) : null}
        </h3>
        <p className="tm-def-where">
          {t(def.where)}
          {length ? (
            <>
              {' '}
              · <b>{def.custom ? `≈ ${span(length)}` : def.loop ? t('cycle de {span}', { span: span(length) }) : span(length)}</b>
            </>
          ) : null}
        </p>
        {def.phases && def.own ? (
          <p className="tm-def-trigger">{def.phases.map((p) => `${t(p.label)} ${span(p.s)}`).join(' → ') + (def.loop ? ' ↻' : '')}</p>
        ) : (
          <p className="tm-def-trigger">{t(def.trigger)}</p>
        )}
        {def.note ? <p className="tm-def-note">{t(def.note)}</p> : null}
        {def.sources.length ? (
          <p className="tm-def-src">
            {t('Sources ({patch}) :', { patch: def.patch })}{' '}
            {def.sources.map((s, i) => (
              <span key={s}>
                {i ? ', ' : ''}
                <a href={s} target="_blank" rel="noopener noreferrer">
                  {host(s)}
                </a>
              </span>
            ))}
          </p>
        ) : null}
        {edit ? own ? <CustomEditor initial={own} onClose={() => setEdit(false)} /> : <EditDurations def={def} onClose={() => setEdit(false)} /> : null}
      </div>
      <div className="tm-def-go">
        {def.global ? (
          <a href="#hangar" className="tm-start">
            {t('Voir en direct')}
          </a>
        ) : (
          <TimerStart id={def.id} />
        )}
        <div className="tm-def-tools">
          {def.global ? null : (
            <button
              type="button"
              className={pinned ? 'is-on' : ''}
              onClick={() => togglePin(def.id)}
              aria-pressed={pinned}
              title={pinned ? t('Retirer des raccourcis') : t('Ajouter aux raccourcis (en haut de page et sur le tableau de bord)')}
            >
              <Icon name="i-star" size={14} /> {pinned ? t('Raccourci') : t('Épingler')}
            </button>
          )}
          {def.global ? null : (
            <button type="button" onClick={() => setEdit((v) => !v)} aria-expanded={edit}>
              <Icon name="i-wrench" size={14} /> {def.own ? t('Modifier') : t('Mes durées')}
            </button>
          )}
          {def.edited ? (
            <button type="button" onClick={() => setOverride(def.id, null)} title={t('Revenir aux durées vérifiées par le site')}>
              <Icon name="i-undo" size={14} /> {t('Rétablir')}
            </button>
          ) : null}
          {def.own ? (
            <InlineConfirm label={t('Supprimer')} question={t('Supprimer ce minuteur ?')} yes={t('Supprimer')} onConfirm={() => deleteCustom(def.id)} />
          ) : null}
        </div>
      </div>
    </li>
  )
}

function Alerts() {
  const t = useT()
  const prefs = alertPrefs.use()
  const [perm, setPerm] = useState<string>(() => notifyState())
  const hydrated = useHydrated()
  if (!hydrated) return null
  return (
    <div className="tm-alerts">
      <label className="tm-toggle">
        <input
          type="checkbox"
          checked={prefs.notify && perm === 'granted'}
          disabled={!canNotify() || perm === 'denied'}
          onChange={async (e) => {
            if (e.target.checked) {
              const p = await askNotify()
              setPerm(p)
              alertPrefs.set({ ...prefs, notify: p === 'granted' })
            } else alertPrefs.set({ ...prefs, notify: false })
          }}
        />
        {t('Notifications')}
        {perm === 'denied' ? ` ${t('(bloquées par le navigateur)')}` : ''}
      </label>
      <label className="tm-toggle">
        <input
          type="checkbox"
          checked={prefs.sound}
          onChange={(e) => {
            alertPrefs.set({ ...prefs, sound: e.target.checked })
            if (e.target.checked) chime()
          }}
        />
        {t('Son')}
      </label>
      <Select
        size="sm"
        className="tm-early"
        prefix={t('Prévenir')}
        aria-label={t('Prévenir')}
        icon="i-clock"
        value={String(prefs.early)}
        onChange={(v) => alertPrefs.set({ ...prefs, early: Number(v) })}
        options={EARLY.map((v) => ({ value: String(v), label: v ? t('{n} min avant', { n: v / 60 }) : t('à la fin') }))}
      />
    </div>
  )
}

export function Shortcuts({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const { byId } = useDefs()
  const pinned = pins
    .use()
    .map(byId)
    .filter((d): d is TimerDef => Boolean(d && !d.global))
  if (!pinned.length) return null
  return (
    <div className={`tm-shortcuts${compact ? ' is-compact' : ''}`}>
      <span className="tm-shortcuts-label">
        <Icon name="i-star" size={13} /> {t('Raccourcis')}
      </span>
      <ul>
        {pinned.map((d) => (
          <li key={d.id}>
            <span>{t(d.name)}</span>
            <TimerStart id={d.id} compact />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TimerBoard() {
  const t = useT()
  const hydrated = useHydrated()
  const now = useNow()
  const live = useLive()
  const { defs } = useDefs()
  const [create, setCreate] = useState(false)
  return (
    <>
      <div className="tm-top">
        <div id="hangar">{hydrated ? <ExecHangar now={now} /> : <div className="tm-exec tm-skeleton" />}</div>
        <section className="tm-running panel" aria-label={t('Mes chronos')}>
          <div className="tm-running-head">
            <h2>
              {t('Mes chronos')} {live.length ? <span className="chip mini chip--cyan">{live.length}</span> : null}
            </h2>
            <Alerts />
          </div>
          {hydrated ? <Shortcuts /> : null}
          {hydrated && live.length ? (
            <div className="tm-cards">
              {live.map(({ run, def }) => (
                <RunCard key={run.key} run={run} def={def} now={now} />
              ))}
            </div>
          ) : null}
        </section>
      </div>

      {GROUPS.map((g) => {
        const list = hydrated || g.id !== 'mine' ? defs.filter((d) => d.group === g.id) : []
        return (
          <Section
            key={g.id}
            id={g.id === 'mine' ? 'mes-minuteurs' : undefined}
            className="tm-group"
            title={t(g.label)}
            intro={t(g.hint)}
            aside={
              g.id === 'mine' && !create ? (
                <button type="button" className="btn" onClick={() => setCreate(true)}>
                  <Icon name="i-clock" size={16} /> {t('Créer un minuteur')}
                </button>
              ) : null
            }
          >
            {g.id === 'mine' && create ? <CustomEditor onClose={() => setCreate(false)} /> : null}
            {list.length ? (
              <ul className="tm-defs">
                {list.map((d) => (
                  <DefRow key={d.id} def={d} />
                ))}
              </ul>
            ) : g.id === 'mine' && !create ? (
              <p className="tm-empty">
                {t(
                  'Un timer que le site ne connaît pas, ou ta propre routine (une boucle de minage, une rotation de contrats) : crée-le, il marche comme les autres, avec ses alertes, et peut aller sur ton tableau de bord.',
                )}
              </p>
            ) : null}
          </Section>
        )
      })}
    </>
  )
}
