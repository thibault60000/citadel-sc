import type { ReactNode } from 'react'
import { Icon } from '@/components/icon'
import { Glyph, type GlyphName } from '@/components/telemetry/glyph'

export function Head({ id, no, title, lead }: { id: string; no: number; title: string; lead?: ReactNode }) {
  return (
    <header className="tlm-head">
      <span className="tlm-head-no" aria-hidden="true">
        {String(no).padStart(2, '0')}
      </span>
      <div>
        <h2 id={`tlm-${id}-title`}>{title}</h2>
        {lead ? <p>{lead}</p> : null}
      </div>
    </header>
  )
}

export function Node({ glyph, title, sub, tone }: { glyph: GlyphName; title: string; sub: string; tone?: 'blue' }) {
  return (
    <div className={tone ? `tlm-node tlm-node--${tone}` : 'tlm-node'}>
      <Glyph name={glyph} size={22} />
      <b>{title}</b>
      <small>{sub}</small>
    </div>
  )
}

export function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="tlm-faq">
      <summary>
        {q}
        <Icon name="i-chevron" size={16} />
      </summary>
      <div>{children}</div>
    </details>
  )
}
