'use client'
// shared browser pieces of organisation pages: api calls, readable errors, dates in the visitor's zone, game chips
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { useLang, useT } from '@/i18n/client'
import { intlLocale, msg } from '@/i18n/runtime'
import Link from '@/components/link'
import { KIND } from '@/lib/search/match'
import { sized } from '@/lib/images/key'
import type { GameLink } from '@/lib/orgs/model'

export const ERRORS: Record<string, string> = {
  signin: msg('Connecte-toi avec Discord pour continuer.'),
  perm: msg('Ton rang ne permet pas de faire ça.'),
  member: msg('Tu ne fais pas partie de cette organisation.'),
  org: msg('Cette organisation n’existe plus.'),
  name: msg('Il faut un nom d’au moins 3 caractères.'),
  tag: msg('Il faut un tag de 2 à 6 lettres ou chiffres.'),
  title: msg('Il faut un titre.'),
  date: msg('La date n’est pas valable.'),
  quantity: msg('La quantité n’est pas valable.'),
  invite: msg('Ce lien d’invitation n’est plus valable.'),
  'too-many': msg('Tu as atteint la limite.'),
  'founder-leave': msg('Le fondateur ne peut pas partir : passe-lui la main à un autre membre, ou supprime l’organisation.'),
  'last-rank': msg('Il faut garder au moins un rang sous celui du fondateur.'),
  'slot-full': msg('Ce poste est complet.'),
  cancelled: msg('Cet événement est annulé.'),
  confirm: msg('Le nom tapé ne correspond pas.'),
  image: msg('Cette image ne peut pas être lue.'),
  size: msg('Le fichier est trop lourd.'),
  unavailable: msg('Le serveur ne répond pas. Réessaie dans un instant.'),
}

export async function postJson(url: string, body: unknown): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const out = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return res.ok ? out : { error: typeof out.error === 'string' ? out.error : 'unavailable' }
  } catch {
    return { error: 'unavailable' }
  }
}

// busy while it runs, its error in words, the page refreshed after
export function useOrgAction(slug: string) {
  const t = useT()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (act: string, body: Record<string, unknown> = {}, opts: { refresh?: boolean } = {}) => {
    setBusy(true)
    setError(null)
    const out = await postJson(`/api/orgs/${encodeURIComponent(slug)}`, { act, ...body })
    setBusy(false)
    if (typeof out.error === 'string') {
      setError(t(ERRORS[out.error] ?? ERRORS.unavailable))
      return null
    }
    if (opts.refresh !== false) router.refresh()
    return out
  }
  return { run, busy, error, setError }
}

export function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p className="org-error" role="alert">
      {error}
    </p>
  ) : null
}

// in the visitor's zone and language, which the server knows neither of; empty until on screen
export function When({ iso, mode = 'full' }: { iso: string; mode?: 'full' | 'date' | 'time' | 'short' }) {
  const lang = useLang()
  const [s, set] = useState('')
  useEffect(() => {
    const d = new Date(iso)
    const loc = intlLocale(lang)
    const o: Intl.DateTimeFormatOptions =
      mode === 'date'
        ? { weekday: 'long', day: 'numeric', month: 'long' }
        : mode === 'time'
          ? { hour: '2-digit', minute: '2-digit' }
          : mode === 'short'
            ? { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
            : { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }
    set(d.toLocaleString(loc, o))
  }, [iso, mode, lang])
  return <time dateTime={iso}>{s || ' '}</time>
}

// ticks each minute
export function Countdown({ iso }: { iso: string }) {
  const t = useT()
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  if (now == null) return <div className="org-count" aria-hidden="true" />
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return <p className="org-count-now">{t('C’est parti')}</p>
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor(ms / 3_600_000) % 24
  const m = Math.floor(ms / 60_000) % 60
  return (
    <div className="org-count" aria-label={t('Départ dans {d} j {h} h {m} min', { d, h, m })}>
      <div>
        <b>{d}</b>
        <span>{t('jours')}</span>
      </div>
      <div>
        <b>{String(h).padStart(2, '0')}</b>
        <span>{t('heures')}</span>
      </div>
      <div>
        <b>{String(m).padStart(2, '0')}</b>
        <span>min</span>
      </div>
    </div>
  )
}

// a game thing linking to its page with its kind and picture
// still: not a link (inside a form, leaving would lose what was typed)
export function GameChip({ link, children, still }: { link: GameLink; children?: ReactNode; still?: boolean }) {
  const t = useT()
  const body = (
    <>
      {link.i ? <img src={sized(link.i, 160)} alt="" loading="lazy" /> : <span className="org-game-dot" aria-hidden="true" />}
      <span>
        <b>{link.t}</b>
        <small>{t(KIND[link.k]?.label ?? 'Page')}</small>
      </span>
      {children}
    </>
  )
  return still ? (
    <span className="org-game">{body}</span>
  ) : (
    <Link href={link.h} className="org-game">
      {body}
    </Link>
  )
}
