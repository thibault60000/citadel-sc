'use client'

import { useT } from '@/i18n/client'

// minus, the figure, plus; 0 reads « libre »
export function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const t = useT()
  const clamp = (n: number) => Math.max(0, Math.min(200, Math.round(n) || 0))
  return (
    <span className="org-stepper" role="group" aria-label={label}>
      <button type="button" aria-label={t('Une place de moins')} disabled={value <= 0} onClick={() => onChange(clamp(value - 1))}>
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={200}
        value={value || ''}
        placeholder={t('libre')}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
      />
      <button type="button" aria-label={t('Une place de plus')} disabled={value >= 200} onClick={() => onChange(clamp(value + 1))}>
        +
      </button>
    </span>
  )
}
