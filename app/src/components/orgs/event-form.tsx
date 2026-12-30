'use client'
// create or edit an org event in steps (when, where, kind, what each player needs, posts to fill),
// with ready answers for date, length and posts, a briefing skeleton, and a summary bar that sends it
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useHref, useLang, useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { EVENT_KIND_LABEL, EVENT_KINDS, ORG_LIMITS, type EventKind, type GameLink, type Requirement, type Slot } from '@/lib/orgs/model'
import Link from '@/components/link'
import { Icon, type IconName } from '@/components/icon'
import { Select } from '@/components/select'
import { GameLinkPicker } from './game-link-picker'
import { ErrorLine, useOrgAction } from './org-ui'
import { Choice, Field, focusFirstError, helpId, Quick, Step, useLeaveGuard } from './form-kit'
import { BRIEFING, DURATIONS, local, p2, presets, SLOT_HINT, TITLE_HINT, toLocal, type Dur } from './event-presets'
import { Requirements } from './event-requirements'
import { Stepper } from './slot-stepper'

interface EventFields {
  id?: string
  title: string
  kind: EventKind
  startsAt: string
  endsAt: string | null
  description: string
  place: GameLink | null
  gameEvent: string | null
  requirements: Requirement[]
  slots: Slot[]
}

const KIND_ICON: Record<EventKind, IconName> = {
  combat: 'i-target',
  minage: 'i-pick',
  recuperation: 'i-recycle',
  commerce: 'i-coins',
  transport: 'i-box',
  exploration: 'i-compass',
  course: 'i-fuel',
  social: 'i-heart',
  autre: 'i-hex',
}

export function EventForm({ slug, initial, gameEvents }: { slug: string; initial?: EventFields; gameEvents: string[] }) {
  const t = useT()
  const lang = useLang()
  const href = useHref()
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const { run, busy, error } = useOrgAction(slug)
  const [f, setF] = useState<EventFields>(
    initial ?? { title: '', kind: 'minage', startsAt: '', endsAt: null, description: '', place: null, gameEvent: null, requirements: [], slots: [] },
  )
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [dur, setDur] = useState<Dur>('none')
  const [now, setNow] = useState<Date | null>(null)
  const [zone, setZone] = useState('')
  const [tried, setTried] = useState(false)
  const [touched, setTouched] = useState({ title: false, start: false })
  const [changed, setChanged] = useState(false)
  const [done, setDone] = useState(false)
  // fields use the visitor's zone, so fill them once on screen
  useEffect(() => {
    setNow(new Date())
    setZone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '')
    const s = local(initial?.startsAt ?? null)
    const e = local(initial?.endsAt ?? null)
    setStart(s)
    setEnd(e)
    if (initial?.endsAt && initial.startsAt) {
      const mins = Math.round((new Date(initial.endsAt).getTime() - new Date(initial.startsAt).getTime()) / 60_000)
      setDur(DURATIONS.includes(mins) ? mins : 'custom')
    } else setDur(initial ? 'none' : 180)
  }, [initial])
  useLeaveGuard(changed && !done)
  const set = <K extends keyof EventFields>(k: K, v: EventFields[K]) => {
    setChanged(true)
    setF((x) => ({ ...x, [k]: v }))
  }

  const endValue = useMemo(() => {
    if (dur === 'none') return ''
    if (dur === 'custom') return end
    if (!start) return ''
    return toLocal(new Date(new Date(start).getTime() + dur * 60_000))
  }, [dur, end, start])

  const problems: { title?: string; start?: string; end?: string } = {}
  if (f.title.trim().length < 3) problems.title = t('Il faut un titre d’au moins 3 caractères.')
  if (!start || Number.isNaN(new Date(start).getTime())) problems.start = t('Choisis le jour et l’heure du départ.')
  if (dur === 'custom' && end && start && new Date(end) <= new Date(start)) problems.end = t('La fin doit venir après le début.')
  const past = Boolean(start && now && new Date(start) < now && !initial?.id)
  const show = (k: 'title' | 'start') => (touched[k] || tried ? (problems[k] ?? null) : null)

  const fmt = useMemo(() => {
    const loc = intlLocale(lang)
    return {
      when: new Intl.DateTimeFormat(loc, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
      rel: new Intl.RelativeTimeFormat(loc, { numeric: 'auto' }),
    }
  }, [lang])
  const relative = (() => {
    if (!start || !now) return null
    const at = new Date(start)
    const h = (at.getTime() - now.getTime()) / 3_600_000
    // by the calendar: tomorrow evening is « demain », whatever the hour now
    const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const days = Math.round((midnight(at) - midnight(now)) / 86_400_000)
    if (days === 0) return Math.abs(h) < 1 ? fmt.rel.format(Math.round(h * 60), 'minute') : fmt.rel.format(Math.round(h), 'hour')
    if (Math.abs(days) < 7) return fmt.rel.format(days, 'day')
    return fmt.rel.format(Math.round(days / 7), 'week')
  })()
  const durLabel = (m: number) => (m % 60 ? t('{h} h {m}', { h: Math.floor(m / 60), m: p2(m % 60) }) : t('{h} h', { h: m / 60 }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.keys(problems).length) {
      setTimeout(() => focusFirstError(form.current), 0)
      return
    }
    const out = await run(
      'event-save',
      { ...f, title: f.title.trim(), startsAt: new Date(start).toISOString(), endsAt: endValue ? new Date(endValue).toISOString() : null },
      { refresh: false },
    )
    if (out?.id) {
      setDone(true)
      router.push(href(`/orgs/${slug}/events/${out.id}`))
    }
  }

  const slotNames = new Set(f.slots.map((s) => s.name.trim().toLowerCase()))
  const addSlot = (name = '') => {
    if (f.slots.length >= 12) return
    set('slots', [...f.slots, { id: Math.random().toString(36).slice(2, 10), name, size: 0 }])
    if (!name) setTimeout(() => form.current?.querySelector<HTMLInputElement>('.org-slot-row:last-child input')?.focus(), 0)
  }
  const seats = f.slots.reduce((n, s) => n + s.size, 0)

  return (
    <form className="org-form org-form--steps" onSubmit={submit} noValidate ref={form}>
      <Step n={1} title={t('L’essentiel')} hint={t('Le type range l’événement et propose des postes adaptés.')}>
        <div className="of">
          <div className="of-head">
            <span className="of-label">{t('Type d’événement')}</span>
          </div>
          <Choice
            label={t('Type d’événement')}
            value={f.kind}
            onChange={(k) => set('kind', k)}
            options={EVENT_KINDS.map((k) => ({ value: k, label: t(EVENT_KIND_LABEL[k]), icon: KIND_ICON[k] }))}
          />
        </div>
        <Field
          id="ev-title"
          label={t('Titre')}
          count={f.title.length}
          max={ORG_LIMITS.eventTitle}
          error={show('title')}
          hint={t('Court et parlant : on le lit dans la liste et dans le tableau de bord.')}
        >
          <input
            id="ev-title"
            className="org-input"
            value={f.title}
            onChange={(e) => set('title', e.target.value)}
            onBlur={() => setTouched((x) => ({ ...x, title: true }))}
            maxLength={ORG_LIMITS.eventTitle}
            placeholder={t(TITLE_HINT[f.kind])}
            aria-invalid={show('title') ? true : undefined}
            aria-describedby={helpId('ev-title')}
          />
        </Field>
      </Step>

      <Step n={2} title={t('Quand et où')} hint={zone ? t('Heures de ton fuseau ({zone}) : chaque membre les voit dans le sien.', { zone }) : undefined}>
        <div className="org-row">
          <Field
            id="ev-start"
            label={t('Départ')}
            error={show('start')}
            hint={past ? t('Attention : cette date est déjà passée.') : relative ? t('Départ {when}', { when: relative }) : undefined}
          >
            <input
              id="ev-start"
              className="org-input"
              type="datetime-local"
              value={start}
              onChange={(e) => {
                setChanged(true)
                setStart(e.target.value)
              }}
              onBlur={() => setTouched((x) => ({ ...x, start: true }))}
              aria-invalid={show('start') ? true : undefined}
              aria-describedby={helpId('ev-start')}
            />
          </Field>
          {dur === 'custom' ? (
            <Field id="ev-end" label={t('Fin')} error={problems.end ?? null}>
              <input
                id="ev-end"
                className="org-input"
                type="datetime-local"
                value={end}
                min={start}
                onChange={(e) => {
                  setChanged(true)
                  setEnd(e.target.value)
                }}
                aria-describedby={helpId('ev-end')}
              />
            </Field>
          ) : null}
        </div>
        {now ? (
          <Quick
            label={t('Rapide')}
            items={presets(now, t)}
            value={start}
            onPick={(v) => {
              setChanged(true)
              setStart(v)
              setTouched((x) => ({ ...x, start: true }))
            }}
          />
        ) : null}
        <div className="of">
          <div className="of-head">
            <span className="of-label">{t('Durée')}</span>
            {endValue && dur !== 'custom' ? <span className="of-count">{t('fin vers {time}', { time: endValue.slice(11) })}</span> : null}
          </div>
          <Choice<string>
            label={t('Durée')}
            value={String(dur)}
            onChange={(v) => {
              setChanged(true)
              if (v === 'custom' && !end && endValue) setEnd(endValue)
              setDur(v === 'none' || v === 'custom' ? v : Number(v))
            }}
            options={[
              ...DURATIONS.map((m) => ({ value: String(m), label: durLabel(m) })),
              { value: 'none', label: t('Pas de fin prévue') },
              { value: 'custom', label: t('Autre…') },
            ]}
          />
        </div>
        <GameLinkPicker
          label={t('Point de rendez-vous')}
          optional
          value={f.place}
          onChange={(v) => set('place', v)}
          only="map"
          placeholder={t('Station, ville, lune, zone…')}
          hint={t('Choisi dans la carte du site : sa photo illustre l’événement.')}
        />
        {gameEvents.length ? (
          <div className="of">
            <div className="of-head">
              <span className="of-label">{t('Lié à un événement du jeu')}</span>
              <span className="of-opt">{t('facultatif')}</span>
            </div>
            <Select
              aria-label={t('Lié à un événement du jeu')}
              value={f.gameEvent ?? ''}
              onChange={(v) => set('gameEvent', v || null)}
              icon="i-event"
              options={[{ value: '', label: t('Aucun') }, ...gameEvents.map((n) => ({ value: n, label: t(n) }))]}
            />
          </div>
        ) : null}
      </Step>

      <Step n={3} title={t('Le briefing')} hint={t('Ce que les membres lisent avant de s’inscrire.')}>
        <Field id="ev-desc" label={t('Description')} optional count={f.description.length} max={ORG_LIMITS.eventText}>
          <textarea
            id="ev-desc"
            className="org-input"
            rows={7}
            value={f.description}
            onChange={(e) => set('description', e.target.value)}
            maxLength={ORG_LIMITS.eventText}
            placeholder={t('Le plan, le déroulé, ce qu’on fait du butin…')}
          />
        </Field>
        {!f.description.trim() ? (
          <button type="button" className="org-text-btn org-self-start" onClick={() => set('description', BRIEFING.map((l) => t(l)).join('\n\n'))}>
            <Icon name="i-news" size={14} /> {t('Partir d’un modèle de briefing')}
          </button>
        ) : null}
      </Step>

      <Step
        n={4}
        title={t('Prérequis')}
        hint={t('Ce qu’il faut avoir pour venir. Chaque membre voit d’un coup d’œil s’il l’a déjà dans sa flotte ou ses plans.')}
      >
        <Requirements value={f.requirements} onChange={(v) => set('requirements', v)} />
      </Step>

      <Step
        n={5}
        title={t('Postes')}
        hint={t('Les rôles à tenir et combien il en faut. Chacun choisit le sien en s’inscrivant ; sans poste, l’inscription reste libre.')}
      >
        {f.slots.length ? (
          <ul className="org-slot-edit">
            {f.slots.map((s, i) => (
              <li key={s.id} className="org-slot-row">
                <input
                  className="org-input"
                  value={s.name}
                  maxLength={40}
                  aria-label={t('Nom du poste {n}', { n: i + 1 })}
                  placeholder={t('Nom du poste')}
                  onChange={(e) =>
                    set(
                      'slots',
                      f.slots.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                    )
                  }
                />
                <Stepper
                  value={s.size}
                  onChange={(n) =>
                    set(
                      'slots',
                      f.slots.map((x, j) => (j === i ? { ...x, size: n } : x)),
                    )
                  }
                  label={t('Places pour {name}', { name: s.name || t('ce poste') })}
                />
                <button
                  type="button"
                  className="org-icon-btn"
                  aria-label={t('Retirer le poste {name}', { name: s.name || i + 1 })}
                  onClick={() =>
                    set(
                      'slots',
                      f.slots.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Icon name="i-trash" size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <Quick
          label={t('Suggestions')}
          items={SLOT_HINT[f.kind].filter((n) => !slotNames.has(t(n).toLowerCase())).map((n) => ({ value: n, label: `+ ${t(n)}` }))}
          onPick={(n) => addSlot(t(n))}
        />
        <div className="org-actions">
          <button type="button" className="btn btn--ghost" disabled={f.slots.length >= 12} onClick={() => addSlot()}>
            {t('Ajouter un poste')}
          </button>
          <span className="of-hint">{f.slots.length >= 12 ? t('12 postes au plus.') : t('Places laissées libres : autant de monde qu’on veut.')}</span>
        </div>
      </Step>

      <ErrorLine error={error} />
      <div className="org-submit-bar">
        <p className="org-submit-sum">
          <b>{f.title.trim() || t('Sans titre')}</b>
          <span className="org-dim">
            {[
              start && !problems.start ? fmt.when.format(new Date(start)) : t('date à choisir'),
              dur !== 'none' && endValue ? (typeof dur === 'number' ? durLabel(dur) : null) : null,
              f.slots.length ? t('{n} postes', { n: f.slots.length }) : null,
              seats ? t('{n} places', { n: seats }) : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </p>
        <Link className="btn btn--ghost" href={f.id ? `/orgs/${slug}/events/${f.id}` : `/orgs/${slug}/events`}>
          {t('Annuler')}
        </Link>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? t('Enregistrement…') : f.id ? t('Enregistrer') : t('Créer l’événement')}
        </button>
      </div>
    </form>
  )
}
