'use client'
// a member's answer to an event (coming, maybe, not, and their post); allowed ranks cancel or delete it
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useHref, useT } from '@/i18n/client'
import type { Rsvp, Slot } from '@/lib/orgs/model'
import Link from '@/components/link'
import { Icon, type IconName } from '@/components/icon'
import { InlineConfirm } from '@/components/floating'
import { ErrorLine, useOrgAction } from './org-ui'

export function RsvpBox({
  slug,
  id,
  mine,
  slots,
  taken,
  cancelled,
}: {
  slug: string
  id: string
  mine: { status: Rsvp; slot: string | null } | null
  slots: Slot[]
  taken: Record<string, number>
  cancelled: boolean
}) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  const [slot, setSlot] = useState<string | null>(mine?.slot ?? null)
  if (cancelled) return <p className="org-flag org-flag--red">{t('Événement annulé')}</p>
  const answer = (status: Rsvp | null, at = slot) => void run('rsvp', { id, status, slot: at })
  const LABEL: Record<Rsvp, string> = { yes: t('Je viens'), maybe: t('Peut-être'), no: t('Je ne viens pas') }
  const ICON: Record<Rsvp, IconName> = { yes: 'i-check', maybe: 'i-help', no: 'i-eye-off' }
  const current = mine ? slots.find((s) => s.id === mine.slot) : null
  return (
    <div className="org-rsvp">
      <p className="org-rsvp-state" role="status">
        {mine ? (
          <>
            {t('Ta réponse')} · <b>{LABEL[mine.status]}</b>
            {mine.status === 'yes' && current ? <> · {current.name}</> : null}
          </>
        ) : (
          t('Tu n’as pas encore répondu.')
        )}
      </p>
      {slots.length ? (
        <div className="org-rsvp-slots" role="radiogroup" aria-label={t('Mon poste')}>
          {[{ id: '', name: t('Sans poste précis'), size: 0 }, ...slots].map((s) => {
            const n = s.id ? (taken[s.id] ?? 0) : 0
            const mineHere = mine?.status === 'yes' && (mine.slot ?? '') === s.id
            const full = Boolean(s.id) && s.size > 0 && n >= s.size && !mineHere
            const on = (slot ?? '') === s.id
            return (
              <button
                key={s.id || 'none'}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={full || busy}
                onClick={() => {
                  const next = s.id || null
                  setSlot(next)
                  // already coming: the new post is taken at once
                  if (mine?.status === 'yes' && next !== mine.slot) answer('yes', next)
                }}
              >
                <b>{s.name}</b>
                {s.id ? (
                  <small className="org-mono">{full ? t('complet') : s.size ? t('{n} / {size} pris', { n, size: s.size }) : t('{n} inscrits', { n })}</small>
                ) : null}
                {s.id && s.size ? (
                  <span className="org-bar">
                    <i style={{ width: `${Math.min(100, (n / s.size) * 100)}%` }} />
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      ) : null}
      <div className="org-actions">
        {(['yes', 'maybe', 'no'] as const).map((s) => (
          <button
            key={s}
            type="button"
            className={mine?.status === s ? `btn org-rsvp-${s}` : 'btn btn--ghost'}
            aria-pressed={mine?.status === s}
            disabled={busy}
            onClick={() => answer(s)}
          >
            <Icon name={ICON[s]} size={15} /> {LABEL[s]}
          </button>
        ))}
        {mine ? (
          <button type="button" className="org-text-btn" disabled={busy} onClick={() => answer(null)}>
            {t('Retirer ma réponse')}
          </button>
        ) : null}
      </div>
      <ErrorLine error={error} />
    </div>
  )
}

export function EventAdmin({ slug, id, cancelled }: { slug: string; id: string; cancelled: boolean }) {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const { run, busy, error } = useOrgAction(slug)
  return (
    <div className="org-actions">
      <Link className="btn btn--ghost" href={`/orgs/${slug}/events/${id}/edit`}>
        {t('Modifier')}
      </Link>
      <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void run('event-cancel', { id, cancelled: !cancelled })}>
        {cancelled ? t('Rétablir') : t('Annuler l’événement')}
      </button>
      <InlineConfirm
        label={t('Supprimer')}
        question={t('Supprimer cet événement ?')}
        yes={t('Supprimer')}
        onConfirm={() => {
          void run('event-delete', { id }, { refresh: false }).then((ok) => ok && router.push(href(`/orgs/${slug}/events`)))
        }}
      />
      <ErrorLine error={error} />
    </div>
  )
}
