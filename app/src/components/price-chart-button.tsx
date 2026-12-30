'use client'

// the history window, its chart and styles load on the first click only (next/dynamic); pages carry just the button
// the window lives in <body>, since inside a price card or tile it would take their typography
import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '@/i18n/client'
import { track } from '@/lib/analytics/client'
import type { PriceChartKind } from '@/lib/prices/types'
import { Icon } from './icon'
import '@/styles/price-chart-button.css'

const PriceChart = dynamic(() => import('./price-chart'), { ssr: false })

export function PriceChartButton({
  kind,
  id,
  title,
  sub,
  className = '',
}: {
  kind: PriceChartKind
  // series fetched from /api/prices/<kind>/<id>
  id: string
  title: string
  // under the title (terminal, side)
  sub?: string
  className?: string
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={ref}
        type="button"
        className={`pc-btn ${className}`.trim()}
        title={t('Historique des prix')}
        aria-label={sub ? t('Historique des prix : {sub}', { sub }) : t('Historique des prix')}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true)
          track('price_chart_opened', { kind, item: id })
        }}
      >
        <Icon name="i-chart" size={15} />
      </button>
      {open
        ? createPortal(
            <PriceChart
              kind={kind}
              id={id}
              title={title}
              sub={sub}
              onClose={() => {
                setOpen(false)
                ref.current?.focus()
              }}
            />,
            document.body,
          )
        : null}
    </>
  )
}
