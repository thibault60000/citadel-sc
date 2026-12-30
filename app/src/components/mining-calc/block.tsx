'use client'

import Link from '@/components/link'
import { useHydrated } from '@/lib/local-store'
import { orderEnd, useRefineOrders } from '@/lib/mining/orders'
import { method as methodOf } from '@/lib/mining/refining'
import { clock, useNow } from '@/lib/timers/store'
import { compact } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Figs, Row, Rows } from '../dashboard/parts'
import { orderValue } from './orders'
import type { CalcOre } from './types'

// « Mes raffinages » on the dashboard, closest to ready first, with their value
export function RefiningBlock({ ores, full, compact: small = false }: { ores: CalcOre[]; full: boolean; compact?: boolean }) {
  const t = useT()
  const hydrated = useHydrated()
  const orders = useRefineOrders()
  const running = orders.filter((o) => !o.collected).sort((a, b) => orderEnd(a) - orderEnd(b))
  const now = useNow(hydrated && running.length > 0)
  if (!hydrated) return <div className="dash-wait" aria-hidden="true" />
  if (!running.length)
    return (
      <p className="muted dash-empty-line">
        {t('Aucun raffinage en cours.')} <Link href="/mining/calculator#my-refining">{t('Note un ordre de raffinage')} →</Link>
      </p>
    )
  const worth = running.reduce((s, o) => s + orderValue(o, ores).net, 0)
  const shown = running.slice(0, small ? 2 : full ? 6 : 4)
  return (
    <div className="dow">
      <Figs
        items={[
          { value: running.length, label: t('en cours') },
          { value: compact(Math.round(worth)), label: t('aUEC nets à récupérer'), good: true },
        ]}
      />
      <Rows cols>
        {shown.map((o) => {
          const left = Math.max(0, (orderEnd(o) - now) / 1000)
          const names = o.lines.map((l) => t(ores.find((x) => x.slug === l.ore)?.name.replace(/ \(brut\)$/, '') ?? l.ore)).join(', ')
          return (
            <Row
              key={o.id}
              href="/mining/calculator#my-refining"
              name={o.station}
              sub={`${names} · ${t(methodOf(o.method)?.name ?? o.method)}`}
              fig={left <= 0 ? t('Prêt') : clock(left)}
              good={left <= 0}
              progress={left <= 0 ? 1 : 1 - left / Math.max(1, o.minutes * 60)}
            />
          )
        })}
      </Rows>
    </div>
  )
}
