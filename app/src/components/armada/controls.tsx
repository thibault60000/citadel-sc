'use client'

import type { ReactNode } from 'react'
import type { IconName } from '@/components/icon'
import { Select } from '@/components/select'
import { sized } from '@/lib/images/key'

export function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
  cols,
}: {
  value: T
  options: readonly { id: T; label: string; hint?: string }[]
  onChange: (v: T) => void
  label: string
  cols?: number
}) {
  return (
    <div
      className="arm-seg"
      role="radiogroup"
      aria-label={label}
      style={cols ? { gridTemplateColumns: `repeat(${cols}, 1fr)` } : { gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          className={value === o.id ? 'is-on' : ''}
          aria-checked={value === o.id}
          title={o.hint}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// `aside` sits right of the title (a count, a reset)
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="arm-sec">
      <header className="arm-sec-head">
        <h3>{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="arm-hint">{children}</p>
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="arm-toggle" onClick={() => onChange(!checked)}>
      <span className="arm-toggle-text">
        <b>{label}</b>
        {hint ? <small>{hint}</small> : null}
      </span>
      <i aria-hidden="true" />
    </button>
  )
}

export function Pick<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly { id: T; label: string; icon?: IconName }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <label className="arm-row">
      <span>{label}</span>
      <Select className="arm-select" value={value} onChange={onChange} options={options.map((o) => ({ value: o.id, label: o.label, icon: o.icon }))} />
    </label>
  )
}

// 160 px copy of a render, or a picture the browser made itself
export const thumb = (src: string | null | undefined) => (src ? sized(src, 160) : null)
