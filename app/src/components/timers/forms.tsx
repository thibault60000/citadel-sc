'use client'

import { useState } from 'react'
import { newCustomId, saveCustom, setOverride, type CustomPhase, type CustomTimer } from '@/lib/timers/custom'
import { clock, phasesOf } from '@/lib/timers/store'
import type { TimerDef } from '@/lib/timers/types'
import { useT } from '@/i18n/client'
import { Select } from '../select'

// value in seconds; the seconds field is optional
export function Duration({ value, onChange, seconds = false, label }: { value: number; onChange: (s: number) => void; seconds?: boolean; label?: string }) {
  const t = useT()
  const h = Math.floor(value / 3600)
  const m = Math.floor((value % 3600) / 60)
  const s = value % 60
  const set = (nh: number, nm: number, ns: number) => onChange(Math.max(0, nh) * 3600 + Math.min(59, Math.max(0, nm)) * 60 + Math.min(59, Math.max(0, ns)))
  const n = (v: string) => Math.floor(Number(v) || 0)
  return (
    <span className="tm-hms" role="group" aria-label={label ?? t('Durée')}>
      <input type="number" min={0} max={720} value={h} onChange={(e) => set(n(e.target.value), m, s)} aria-label={t('Heures')} />h
      <input type="number" min={0} max={59} value={m} onChange={(e) => set(h, n(e.target.value), s)} aria-label={t('Minutes')} />
      min
      {seconds ? (
        <>
          <input type="number" min={0} max={59} value={s} onChange={(e) => set(h, m, n(e.target.value))} aria-label={t('Secondes')} />s
        </>
      ) : null}
    </span>
  )
}

// syncs a loop with the game from its current phase and minutes left
export function SyncForm({ def, onSync, onClose }: { def: TimerDef; onSync: (index: number, left: number) => void; onClose: () => void }) {
  const t = useT()
  const phases = phasesOf(def)
  const [index, setIndex] = useState(0)
  const [min, setMin] = useState(Math.round(phases[0].s / 60))
  return (
    <form
      className="tm-sync"
      onSubmit={(e) => {
        e.preventDefault()
        onSync(index, Math.min(phases[index].s, Math.max(0, min * 60)))
        onClose()
      }}
    >
      <label className="tm-field">
        <span>{t('Ce que tu vois en jeu')}</span>
        <Select
          value={String(index)}
          onChange={(v) => {
            const i = Number(v)
            setIndex(i)
            setMin(Math.round(phases[i].s / 60))
          }}
          options={phases.map((p, i) => ({ value: String(i), label: t(p.label), tone: p.tone, hint: clock(p.s) }))}
        />
      </label>
      <label className="tm-field">
        <span>{t('Il reste environ (min)')}</span>
        <input type="number" min={0} max={Math.ceil(phases[index].s / 60)} value={min} onChange={(e) => setMin(Number(e.target.value) || 0)} />
      </label>
      <div className="tm-form-go">
        <button type="submit" className="btn">
          {t('Recaler')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {t('Annuler')}
        </button>
      </div>
    </form>
  )
}

// lets the player adjust a site timer's countdown or phases to what they see in game
export function EditDurations({ def, onClose }: { def: TimerDef; onClose: () => void }) {
  const t = useT()
  const [s, setS] = useState(def.s ?? 600)
  const [phases, setPhases] = useState(def.phases?.map((p) => p.s) ?? [])
  return (
    <form
      className="tm-form tm-edit"
      onSubmit={(e) => {
        e.preventDefault()
        setOverride(def.id, def.phases ? { phases } : { s })
        onClose()
      }}
    >
      {def.phases ? (
        def.phases.map((p, i) => (
          <div key={i} className="tm-field">
            <span>{t(p.label)}</span>
            <Duration value={phases[i]} onChange={(v) => setPhases((all) => all.map((x, j) => (j === i ? v : x)))} seconds />
          </div>
        ))
      ) : (
        <div className="tm-field">
          <span>{def.custom ? t('Durée proposée au lancement') : t('Durée')}</span>
          <Duration value={s} onChange={setS} seconds />
        </div>
      )}
      <div className="tm-form-go">
        <button type="submit" className="btn" disabled={def.phases ? phases.some((x) => x <= 0) : s <= 0}>
          {t('Enregistrer')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {t('Annuler')}
        </button>
      </div>
    </form>
  )
}

const BLANK_PHASES: CustomPhase[] = [
  { label: 'Ouvert', s: 60 },
  { label: 'Fermé', s: 20 * 60 },
]

// a custom countdown, or looping steps (a door open 1 min, shut 20)
export function CustomEditor({ initial, onClose }: { initial?: CustomTimer; onClose: () => void }) {
  const t = useT()
  const [name, setName] = useState(initial?.name ?? '')
  const [where, setWhere] = useState(initial?.where ?? '')
  const [steps, setSteps] = useState(Boolean(initial?.phases))
  const [s, setS] = useState(initial?.s ?? 15 * 60)
  const [phases, setPhases] = useState<CustomPhase[]>(initial?.phases ?? BLANK_PHASES.map((p) => ({ ...p, label: t(p.label) })))
  const [loop, setLoop] = useState(initial?.loop ?? true)
  const [multi, setMulti] = useState(initial?.multi ?? false)
  const ok = name.trim() && (steps ? phases.length && phases.every((p) => p.s > 0) : s > 0)
  return (
    <form
      className="tm-form tm-custom"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok) return
        saveCustom({
          id: initial?.id ?? newCustomId(),
          name: name.trim(),
          where: where.trim() || undefined,
          ...(steps ? { phases: phases.map((p) => ({ label: p.label.trim() || t('Étape'), s: p.s })), loop } : { s }),
          multi,
        })
        onClose()
      }}
    >
      <div className="tm-custom-row">
        <label className="tm-field">
          <span>{t('Nom')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Ex. : imprimante de Checkmate')} maxLength={60} autoFocus />
        </label>
        <label className="tm-field">
          <span>{t('Lieu (facultatif)')}</span>
          <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder={t('Ex. : Pyro, Checkmate')} maxLength={80} />
        </label>
      </div>
      <div className="tm-seg" role="radiogroup" aria-label={t('Type de minuteur')}>
        <button type="button" role="radio" aria-checked={!steps} className={steps ? '' : 'is-on'} onClick={() => setSteps(false)}>
          {t('Compte à rebours')}
        </button>
        <button type="button" role="radio" aria-checked={steps} className={steps ? 'is-on' : ''} onClick={() => setSteps(true)}>
          {t('Étapes / cycle')}
        </button>
      </div>
      {steps ? (
        <div className="tm-steps">
          {phases.map((p, i) => (
            <div key={i} className="tm-step">
              <span className="tm-step-n">{i + 1}</span>
              <input
                value={p.label}
                onChange={(e) => setPhases((all) => all.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                aria-label={t('Nom de l’étape {n}', { n: i + 1 })}
                maxLength={40}
              />
              <Duration value={p.s} onChange={(v) => setPhases((all) => all.map((x, j) => (j === i ? { ...x, s: v } : x)))} seconds />
              <button
                type="button"
                className="tm-step-x"
                onClick={() => setPhases((all) => all.filter((_, j) => j !== i))}
                disabled={phases.length < 2}
                aria-label={t('Retirer l’étape {n}', { n: i + 1 })}
              >
                ×
              </button>
            </div>
          ))}
          {phases.length < 12 ? (
            <button
              type="button"
              className="chip chip--link"
              onClick={() => setPhases((all) => [...all, { label: t('Étape {n}', { n: all.length + 1 }), s: 5 * 60 }])}
            >
              + {t('Ajouter une étape')}
            </button>
          ) : null}
          <label className="tm-toggle">
            <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
            {t('Recommencer en boucle')}
          </label>
        </div>
      ) : (
        <div className="tm-field">
          <span>{t('Durée')}</span>
          <Duration value={s} onChange={setS} seconds />
        </div>
      )}
      <label className="tm-toggle">
        <input type="checkbox" checked={multi} onChange={(e) => setMulti(e.target.checked)} />
        {t('Demander un nom à chaque lancement (plusieurs en même temps)')}
      </label>
      <div className="tm-form-go">
        <button type="submit" className="btn" disabled={!ok}>
          {initial ? t('Enregistrer') : t('Créer le minuteur')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {t('Annuler')}
        </button>
      </div>
    </form>
  )
}
