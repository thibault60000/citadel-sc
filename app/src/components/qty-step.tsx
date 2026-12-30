'use client'

import { useEffect, useState } from 'react'
import { useT } from '@/i18n/client'

// − field +; the field takes any number and keeps it on blur or Enter
export function QtyStep({ value, onChange, label, max = 99_999 }: { value: number; onChange: (n: number) => void; label: string; max?: number }) {
  const t = useT()
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = () => {
    const n = Math.max(0, Math.min(max, Math.round(Number(text.replace(',', '.'))) || 0))
    setText(String(n))
    if (n !== value) onChange(n)
  }
  return (
    <span className={`qty-step${value ? ' is-on' : ''}`} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))} disabled={value <= 0} aria-label={t('Un de moins')}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'ArrowUp') onChange(Math.min(max, value + 1))
          if (e.key === 'ArrowDown') onChange(Math.max(0, value - 1))
        }}
        onFocus={(e) => e.target.select()}
        aria-label={t('{label} : quantité', { label })}
      />
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={t('Un de plus')}>
        +
      </button>
    </span>
  )
}
