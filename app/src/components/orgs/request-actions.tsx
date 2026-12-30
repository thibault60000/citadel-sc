'use client'
// organisation requests (a game thing, how much, why), members' contributions and officers confirming them
import { useEffect, useRef, useState } from 'react'
import { useT } from '@/i18n/client'
import { ORG_LIMITS, UNIT_LABEL, UNITS, type GameLink, type Unit } from '@/lib/orgs/model'
import { InlineConfirm } from '@/components/floating'
import { Icon } from '@/components/icon'
import { GameLinkPicker } from './game-link-picker'
import { Choice, Field, focusFirstError, helpId, Quick, Switch, useLeaveGuard } from './form-kit'
import { num } from '@/lib/ui'
import { ErrorLine, useOrgAction } from './org-ui'

interface RequestFields {
  id?: string
  title: string
  item: GameLink | null
  quantity: number
  unit: Unit
  note: string
  urgent: boolean
  due: string | null
}

const unitFor = (l: GameLink | null): Unit => (l && (l.k === 'ore' || l.k === 'commodity' || l.k === 'material') ? 'SCU' : 'u')
const EMPTY: RequestFields = { title: '', item: null, quantity: 1, unit: 'u', note: '', urgent: false, due: null }
// preset quantities by unit
const AMOUNTS: Record<Unit, number[]> = { SCU: [8, 32, 96, 192, 576], u: [1, 5, 10, 25, 100], aUEC: [50_000, 250_000, 1_000_000, 5_000_000] }
const UNIT_ICON = { SCU: 'i-box', u: 'i-hex', aUEC: 'i-coins' } as const
const day = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function RequestForm({ slug, initial, onDone }: { slug: string; initial?: RequestFields; onDone?: () => void }) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  const form = useRef<HTMLFormElement>(null)
  const [f, setF] = useState<RequestFields>(initial ?? EMPTY)
  const [qty, setQty] = useState(String(initial?.quantity ?? 1))
  const [tried, setTried] = useState(false)
  const [today, setToday] = useState('')
  const [sent, setSent] = useState(false)
  useEffect(() => setToday(day(0)), [])
  const set = <K extends keyof RequestFields>(k: K, v: RequestFields[K]) => {
    setSent(false)
    setF((x) => ({ ...x, [k]: v }))
  }
  const dirty = JSON.stringify({ ...f, quantity: qty }) !== JSON.stringify({ ...(initial ?? EMPTY), quantity: String(initial?.quantity ?? 1) })
  useLeaveGuard(dirty && !busy)
  const n = Number(qty.replace(',', '.').replace(/\s/g, ''))
  const problems: { what?: string; quantity?: string } = {}
  if (!f.item && !f.title.trim()) problems.what = t('Choisis un élément du jeu ou donne un titre.')
  if (!(n > 0 && n <= 1e9)) problems.quantity = t('Une quantité plus grande que 0.')
  const quickDue = today
    ? [
        { value: day(3), label: t('Dans 3 jours') },
        { value: day(7), label: t('Dans 1 semaine') },
        { value: day(14), label: t('Dans 2 semaines') },
      ]
    : []
  return (
    <form
      className="org-form"
      ref={form}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        setTried(true)
        if (Object.keys(problems).length) return setTimeout(() => focusFirstError(form.current), 0)
        if (await run('request-save', { ...f, title: f.title.trim(), quantity: n })) {
          if (!f.id) {
            setF(EMPTY)
            setQty('1')
            setTried(false)
            setSent(true)
          }
          onDone?.()
        }
      }}
    >
      <GameLinkPicker
        label={t('Ce que l’orga demande')}
        value={f.item}
        onChange={(l) => {
          setSent(false)
          setF((x) => ({ ...x, item: l, unit: x.id ? x.unit : unitFor(l) }))
        }}
        placeholder={t('Minerai, composant, marchandise, plan, arme…')}
        hint={t('Un élément du jeu ajoute à la demande où le trouver, ce qu’il coûte à fabriquer et qui peut aider.')}
        freeText={{ label: (q) => t('Demander « {q} » sans lien au jeu', { q }), onUse: (q) => set('title', q) }}
      />
      <Field
        id="rq-title"
        label={f.item ? t('Titre') : t('Titre de la demande')}
        optional={Boolean(f.item)}
        count={f.title.length}
        max={ORG_LIMITS.requestTitle}
        error={tried ? (problems.what ?? null) : null}
        hint={f.item ? t('Vide : le nom de l’élément sert de titre.') : undefined}
      >
        <input
          id="rq-title"
          className="org-input"
          value={f.title}
          onChange={(e) => set('title', e.target.value)}
          maxLength={ORG_LIMITS.requestTitle}
          placeholder={f.item?.t ?? t('Carburant pour le Carrack, matériel médical…')}
          aria-describedby={helpId('rq-title')}
        />
      </Field>
      <div className="org-row org-row--top">
        <Field
          id="rq-qty"
          label={t('Quantité')}
          error={tried ? (problems.quantity ?? null) : null}
          hint={n >= 1000 && !problems.quantity ? `= ${num(n)} ${f.unit === 'u' ? t('unités') : f.unit}` : undefined}
        >
          <input
            id="rq-qty"
            className="org-input org-mono org-qty"
            inputMode="decimal"
            value={qty}
            onChange={(e) => {
              setSent(false)
              setQty(e.target.value.replace(/[^0-9.,\s]/g, ''))
            }}
            aria-invalid={tried && problems.quantity ? true : undefined}
            aria-describedby={helpId('rq-qty')}
          />
        </Field>
        <div className="of">
          <div className="of-head">
            <span className="of-label">{t('Unité')}</span>
          </div>
          <Choice
            label={t('Unité')}
            value={f.unit}
            onChange={(u) => set('unit', u)}
            options={UNITS.map((u) => ({ value: u, label: t(UNIT_LABEL[u]), icon: UNIT_ICON[u] }))}
          />
        </div>
      </div>
      <Quick
        label={t('Rapide')}
        items={AMOUNTS[f.unit].map((a) => ({ value: a, label: `${num(a)} ${f.unit === 'u' ? '' : f.unit}`.trim() }))}
        value={n}
        onPick={(a) => setQty(String(a))}
      />
      <Field id="rq-note" label={t('Pour quoi faire, où le déposer')} optional count={f.note.length} max={ORG_LIMITS.requestNote}>
        <textarea
          id="rq-note"
          className="org-input"
          rows={3}
          value={f.note}
          onChange={(e) => set('note', e.target.value)}
          maxLength={ORG_LIMITS.requestNote}
          placeholder={t('Pour équiper le Carrack. À remettre à un officier au hangar de Lorville.')}
        />
      </Field>
      <div className="org-row">
        <Field id="rq-due" label={t('Avant le')} optional>
          <input
            id="rq-due"
            className="org-input"
            type="date"
            min={today || undefined}
            value={f.due ?? ''}
            onChange={(e) => set('due', e.target.value || null)}
          />
        </Field>
        <div className="org-grow org-end">
          <Quick label={t('Échéance')} items={[...quickDue, { value: '', label: t('Aucune') }]} value={f.due ?? ''} onPick={(v) => set('due', v || null)} />
        </div>
      </div>
      <Switch checked={f.urgent} onChange={(v) => set('urgent', v)} label={t('Urgent')} hint={t('La demande passe en rouge et en tête de liste.')} />
      <ErrorLine error={error} />
      <div className="org-actions">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? t('Enregistrement…') : f.id ? t('Enregistrer') : t('Publier la demande')}
        </button>
        {onDone && f.id ? (
          <button type="button" className="btn btn--ghost" onClick={onDone}>
            {t('Annuler')}
          </button>
        ) : null}
        {sent ? (
          <span className="org-ok" role="status">
            <Icon name="i-check" size={14} /> {t('Demande publiée')}
          </span>
        ) : null}
      </div>
    </form>
  )
}

export function ContributeBox({ slug, id, unit, left }: { slug: string; id: string; unit: string; left: number }) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  const [q, setQ] = useState(String(left > 0 ? Math.min(left, unit === 'SCU' ? 32 : 1) : 1))
  const n = Number(q.replace(',', '.').replace(/\s/g, ''))
  const unitLabel = unit === 'u' ? t('unités') : unit
  const picks = [
    ...new Set([left, left > 1 ? Math.ceil(left / 2) : 0, unit === 'SCU' ? 32 : unit === 'aUEC' ? 100_000 : 1].filter((x) => x > 0 && x <= left)),
  ].sort((a, b) => a - b)
  return (
    <form
      className="org-contribute"
      onSubmit={(e) => {
        e.preventDefault()
        if (n > 0) void run('contribute', { id, quantity: n })
      }}
    >
      <Field
        id={`ct-${id}`}
        label={t('J’apporte')}
        hint={
          n > left && left > 0
            ? t('C’est plus que ce qui reste ({n}) : merci !', { n: num(left) })
            : t('Il reste {n} {unit}.', { n: num(left), unit: unitLabel })
        }
      >
        <span className="org-input-unit">
          <input
            id={`ct-${id}`}
            className="org-input org-mono"
            inputMode="decimal"
            value={q}
            onChange={(e) => setQ(e.target.value.replace(/[^0-9.,\s]/g, ''))}
            aria-describedby={helpId(`ct-${id}`)}
          />
          <span>{unitLabel}</span>
        </span>
      </Field>
      <button className="btn" type="submit" disabled={busy || !(n > 0)}>
        {busy ? t('Envoi…') : t('Je m’engage')}
      </button>
      <Quick items={picks.map((v) => ({ value: v, label: v === left ? t('Tout le reste') : num(v) }))} value={n} onPick={(v) => setQ(String(v))} />
      <ErrorLine error={error} />
    </form>
  )
}

// its author takes it back, an officer confirms it was handed in
export function ContributionActions({
  slug,
  id,
  mine,
  validate,
  delivered,
}: {
  slug: string
  id: string
  mine: boolean
  validate: boolean
  delivered: boolean
}) {
  const t = useT()
  const { run, busy } = useOrgAction(slug)
  return (
    <span className="org-inline-actions">
      {validate ? (
        <button type="button" className="org-text-btn" disabled={busy} onClick={() => void run('contribution', { id, op: delivered ? 'undo' : 'deliver' })}>
          {delivered ? t('Annuler la remise') : t('Remis')}
        </button>
      ) : null}
      {(mine && !delivered) || validate ? (
        <button type="button" className="org-icon-btn" disabled={busy} aria-label={t('Retirer')} onClick={() => void run('contribution', { id, op: 'cancel' })}>
          <Icon name="i-trash" size={14} />
        </button>
      ) : null}
    </span>
  )
}

export function RequestAdmin({ slug, initial, status }: { slug: string; initial: RequestFields; status: string }) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  const [edit, setEdit] = useState(false)
  if (edit) return <RequestForm slug={slug} initial={initial} onDone={() => setEdit(false)} />
  return (
    <div className="org-actions">
      {status === 'open' ? (
        <>
          <button type="button" className="btn btn--ghost" onClick={() => setEdit(true)}>
            {t('Modifier')}
          </button>
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void run('request-status', { id: initial.id, status: 'done' })}>
            {t('Marquer comme atteinte')}
          </button>
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void run('request-status', { id: initial.id, status: 'closed' })}>
            {t('Clore')}
          </button>
        </>
      ) : (
        <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void run('request-status', { id: initial.id, status: 'open' })}>
          {t('Rouvrir')}
        </button>
      )}
      <InlineConfirm
        label={t('Supprimer')}
        question={t('Supprimer cette demande ?')}
        yes={t('Supprimer')}
        onConfirm={() => void run('request-delete', { id: initial.id })}
      />
      <ErrorLine error={error} />
    </div>
  )
}
