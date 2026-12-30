'use client'
// shared pieces of the organisation forms: labelled fields with count and hint or error, quick picks, a switch,
// and the warning before leaving unsaved changes
import { useEffect, type ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { Icon, type IconName } from '@/components/icon'

export const helpId = (id: string) => `${id}-help`

export function Field({
  id,
  label,
  hint,
  error,
  optional,
  count,
  max,
  className,
  children,
}: {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: string | null
  optional?: boolean
  // length typed so far, shown against max
  count?: number
  max?: number
  className?: string
  children: ReactNode
}) {
  const t = useT()
  const near = max != null && count != null && count > max * 0.9
  return (
    <div className={`of${error ? ' of--error' : ''}${className ? ` ${className}` : ''}`}>
      <div className="of-head">
        <label className="of-label" htmlFor={id}>
          {label}
        </label>
        {optional ? <span className="of-opt">{t('facultatif')}</span> : null}
        {max != null && count != null ? (
          <span className={`of-count${near ? ' is-near' : ''}`} aria-live={near ? 'polite' : undefined}>
            {count}/{max}
          </span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p className="of-error" id={helpId(id)} role="alert">
          <Icon name="i-alert" size={13} /> {error}
        </p>
      ) : hint ? (
        <p className="of-hint" id={helpId(id)}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

// a row of ready answers under a field (« Ce soir 21:00 », « 32 SCU »…)
export function Quick<V>({
  label,
  items,
  value,
  onPick,
}: {
  label?: string
  items: { value: V; label: string; title?: string }[]
  value?: V
  onPick: (v: V) => void
}) {
  const t = useT()
  if (!items.length) return null
  return (
    <div className="of-quick" role="group" aria-label={label ?? t('Choix rapides')}>
      {label ? <span className="of-quick-label">{label}</span> : null}
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          className="of-pill"
          aria-pressed={value !== undefined ? Object.is(value, it.value) : undefined}
          title={it.title}
          onClick={() => onPick(it.value)}
        >
          {it.label}
        </button>
      ))}
    </div>
  )
}

// one choice among a few, as buttons (with an icon each when given)
export function Choice<V extends string | number>({
  value,
  options,
  onChange,
  label,
  wide,
}: {
  value: V
  options: { value: V; label: string; icon?: IconName; hint?: string }[]
  onChange: (v: V) => void
  label: string
  wide?: boolean
}) {
  return (
    <div className={`of-choice${wide ? ' of-choice--wide' : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} title={o.hint} onClick={() => onChange(o.value)}>
          {o.icon ? <Icon name={o.icon} size={16} /> : null}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: ReactNode
  hint?: ReactNode
  disabled?: boolean
}) {
  return (
    <label className={`of-switch${disabled ? ' is-disabled' : ''}`}>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="of-switch-track" aria-hidden="true" />
      <span className="of-switch-text">
        <b>{label}</b>
        {hint ? <small>{hint}</small> : null}
      </span>
    </label>
  )
}

// a numbered block of a long form
export function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="of-step">
      <header className="of-step-head">
        <span className="of-step-n" aria-hidden="true">
          {String(n).padStart(2, '0')}
        </span>
        <span>
          <h3>{title}</h3>
          {hint ? <p>{hint}</p> : null}
        </span>
      </header>
      <div className="of-step-body">{children}</div>
    </section>
  )
}

// the browser asks before leaving a page whose form has changes not saved
export function useLeaveGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const stop = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', stop)
    return () => window.removeEventListener('beforeunload', stop)
  }, [dirty])
}

// the first field in error comes into view, with the focus
export function focusFirstError(form: HTMLElement | null) {
  const bad = form?.querySelector<HTMLElement>('.of--error input, .of--error textarea, .of--error button')
  if (!bad) return
  bad.scrollIntoView({ block: 'center', behavior: 'smooth' })
  bad.focus({ preventScroll: true })
}

// a web address typed without its scheme gets one; what cannot be an address stays as typed (the field says so)
export function normalizeUrl(s: string): string {
  const v = s.trim()
  if (!v) return ''
  return /^https?:\/\//i.test(v) ? v : `https://${v}`
}
export function urlProblem(s: string, discord = false): 'url' | 'discord' | null {
  const v = s.trim()
  if (!v) return null
  try {
    const u = new URL(normalizeUrl(v))
    if (!u.hostname.includes('.')) return 'url'
    if (discord && !/(^|\.)(discord\.gg|discord\.com|discordapp\.com)$/i.test(u.hostname)) return 'discord'
    return null
  } catch {
    return 'url'
  }
}
// a Discord invitation typed as its bare code (« aBc12 ») or without its scheme becomes its full address
export function normalizeDiscord(s: string): string {
  const v = s.trim()
  if (!v) return ''
  if (/^[A-Za-z0-9-]{2,32}$/.test(v)) return `https://discord.gg/${v}`
  return normalizeUrl(v)
}
