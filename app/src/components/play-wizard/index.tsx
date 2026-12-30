'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/analytics/client'
import { addShip, ownedSlugs, removeSlug, useFleet } from '@/lib/fleet/store'
import { LEVELS, planSession, type Level } from '@/lib/play/engine'
import type { Group, PlayCatalog, PlayShip } from '@/lib/play/types'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { PlanView } from './plan-view'
import { StepHangar, StepTime, StepWhat, StepWhere } from './steps'
import { BUDGETS, duration } from './time'
import '@/styles/play-wizard.css'

// the four questions; only one is open at a time, under the bar that sums them up
type StepId = 'where' | 'time' | 'what' | 'hangar'
const nextStep = (at: string | null, budget: number | null, act: string | null): StepId | null => (!at ? 'where' : !budget ? 'time' : !act ? 'what' : null)

export function PlayWizard({ cat }: { cat: PlayCatalog }) {
  const t = useT()
  const [at, setAt] = useState<string | null>(null)
  const [budget, setBudget] = useState<number | null>(null)
  const [group, setGroup] = useState<Group | null>(null)
  const [act, setAct] = useState<string | null>(null)
  const [level, setLevel] = useState<Level>('beginner')
  const [ship, setShip] = useState<string | null>(null)
  const [open, setOpen] = useState<StepId | null>('where')
  // after a choice, focus follows to the open step's question (or the plan), never to the page body
  const root = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const go = (s: StepId | null) => {
    moved.current = true
    setOpen(s)
  }
  useEffect(() => {
    if (!moved.current) return
    root.current?.querySelector<HTMLElement>(open ? '#ss-pick .ss-q' : '.ss-plan-head h2')?.focus()
  }, [open])
  // « Ma flotte » ships (lib/fleet/store), once each
  const fleet = useFleet()
  const hangar = useMemo(() => ownedSlugs(fleet), [fleet])
  const [ready, setReady] = useState(false)

  // read a shared link once in the browser
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const a = cat.activities.find((x) => x.id === q.get('a'))
    const where = cat.starts.some((s) => s.key === q.get('at')) ? q.get('at') : null
    const time = BUDGETS.find((b) => b.min === Number(q.get('t')))?.min ?? null
    setAt(where)
    setBudget(time)
    if (a) {
      setGroup(a.group)
      setAct(a.id)
    } else if (cat.groups.some((g) => g.id === q.get('g'))) setGroup(q.get('g') as Group)
    if (LEVELS.some((l) => l.id === q.get('lvl'))) setLevel(q.get('lvl') as Level)
    if (q.get('ship')) setShip(q.get('ship'))
    setOpen(nextStep(where, time, a?.id ?? null))
    setReady(true)
  }, [cat])

  useEffect(() => {
    if (!ready) return
    const q = new URLSearchParams()
    if (at) q.set('at', at)
    if (budget) q.set('t', String(budget))
    // the family of the chosen activity; the browsed tab only while nothing is chosen
    const g = cat.activities.find((a) => a.id === act)?.group ?? group
    if (g) q.set('g', g)
    if (act) q.set('a', act)
    if (level !== 'beginner') q.set('lvl', level)
    if (ship) q.set('ship', ship)
    window.history.replaceState(null, '', `${window.location.pathname}${q.size ? `?${q}` : ''}`)
  }, [ready, cat, at, budget, group, act, level, ship])

  const start = cat.starts.find((s) => s.key === at) ?? null
  const activity = cat.activities.find((a) => a.id === act) ?? null
  const plan = useMemo(
    () => (start && budget && activity ? planSession(activity, { cat, start, budget, hangar, level, ship }) : null),
    [cat, start, budget, activity, hangar, level, ship],
  )

  // tracked once per choice, not per render
  const planned = plan ? [start?.key, budget, activity?.id, level, ship ?? ''].join('|') : null
  useEffect(() => {
    if (!planned) return
    const [where, time, act, lvl, chosen] = planned.split('|')
    track('session_planned', { start: where, budget: Number(time), group: activity?.group ?? null, activity: act, level: lvl, ship: chosen || null })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per choice; the group follows the activity
  }, [planned])

  const toggleShip = (slug: string) => {
    if (hangar.includes(slug)) removeSlug(slug)
    else addShip(slug)
  }
  const owned = hangar.map((s) => cat.ships.find((x) => x.slug === s)).filter((s): s is PlayShip => Boolean(s))
  const levelLabel = LEVELS.find((l) => l.id === level)?.label ?? ''

  // one field per question, its answer in big
  const fields: { id: StepId; label: string; value: string | null; sub: string; todo: string; off?: boolean; optional?: boolean }[] = [
    { id: 'where', label: t('Départ'), value: start?.label ?? null, sub: start ? start.system : '', todo: t('Où es-tu ?') },
    {
      id: 'time',
      label: t('Temps'),
      value: budget ? duration(budget) : null,
      sub: budget ? t('trajets compris') : '',
      todo: t('Combien de temps ?'),
      off: !start,
    },
    {
      id: 'what',
      label: t('Activité'),
      value: activity ? t(activity.label) : null,
      sub: activity ? t(cat.groups.find((g) => g.id === activity.group)?.label ?? '') : '',
      todo: t('Envie de quoi ?'),
      off: !start || !budget,
    },
    {
      id: 'hangar',
      label: t('Hangar'),
      value: owned.length ? nb(owned.length, 'vaisseau', 'vaisseaux') : t('Aucun vaisseau'),
      sub: t(levelLabel),
      todo: '',
      // optional: never asked on the way, never marked done
      optional: true,
    },
  ]

  return (
    <div className="ss" ref={root}>
      <div className="ss-bar" role="group" aria-label={t('Tes choix')}>
        {fields.map((f, i) => (
          <button
            key={f.id}
            type="button"
            className={`ss-field${open === f.id ? ' is-open' : ''}${f.value && !f.optional ? ' is-set' : ''}`}
            aria-expanded={open === f.id}
            aria-controls={open === f.id ? 'ss-pick' : undefined}
            disabled={f.off}
            onClick={() => go(open === f.id ? nextStep(at, budget, act) : f.id)}
          >
            <span className="ss-num">{f.value && !f.optional ? <Icon name="i-check" size={14} /> : i + 1}</span>
            <span className="ss-text">
              <span className="ss-label">{f.label}</span>
              <b>{f.value ?? f.todo}</b>
              {f.sub ? <small>{f.sub}</small> : null}
            </span>
            <Icon name="i-chevron" size={12} className="ss-caret" />
          </button>
        ))}
      </div>

      {open ? (
        <section className="panel ss-pick" id="ss-pick" key={open}>
          {open === 'where' ? (
            <StepWhere
              cat={cat}
              at={at}
              onPick={(k) => {
                setAt(k)
                go(nextStep(k, budget, act))
              }}
            />
          ) : open === 'time' ? (
            <StepTime
              budget={budget}
              onPick={(m) => {
                setBudget(m)
                go(nextStep(at, m, act))
              }}
            />
          ) : open === 'what' && start && budget ? (
            <StepWhat
              cat={cat}
              start={start}
              budget={budget}
              group={activity?.group ?? group}
              act={act}
              onGroup={(g) => setGroup(g)}
              onAct={(a) => {
                setAct(a)
                setShip(null)
                go(null)
              }}
            />
          ) : open === 'hangar' ? (
            <StepHangar
              cat={cat}
              owned={owned}
              hangar={hangar}
              level={level}
              onToggle={toggleShip}
              onLevel={setLevel}
              onDone={() => go(nextStep(at, budget, act))}
            />
          ) : null}
        </section>
      ) : null}

      {plan && activity && start ? <PlanView plan={plan} activity={activity} start={start} onShip={setShip} onHangar={() => go('hangar')} /> : null}
    </div>
  )
}
