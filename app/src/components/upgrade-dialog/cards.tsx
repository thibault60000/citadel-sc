'use client'

import type { ReactNode } from 'react'
import type { PartStats } from '@/lib/play/types'
import type { PartView, Slot } from '@/lib/ships/upgrades'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { CartAdd } from '@/components/cart-buttons'
import { CompareToggle } from '@/components/compare-buttons'
import { Icon } from '@/components/icon'
import { Delta, onRow, PartHead, PriceOrFrom, refOf, ShopRows, Verdict } from './part'
import { fmt, tally, toneOf, type StatDef } from './stats'

// one card per option, its stats as bars against the mounted part
export function PartCards({
  view,
  slot,
  defs,
  top,
  mounted,
  rows,
  open,
  setOpen,
  choose,
  pickButton,
}: {
  view: 'cards' | 'table'
  slot: Slot
  defs: StatDef[]
  top: Partial<Record<keyof PartStats, number>>
  mounted: PartView | null
  rows: PartView[]
  open: string | null
  setOpen: (slug: string | null) => void
  choose: (p: PartView) => void
  pickButton: (p: PartView, icon?: boolean) => ReactNode
}) {
  const t = useT()
  return (
    <ul className="upg-list" hidden={view === 'table'}>
      {rows.map((o) => {
        const { up, down } = tally(o, mounted, defs)
        const isStock = o === slot.stock
        return (
          <li
            key={o.slug}
            className={`upg-opt is-pickable${mounted ? (up && !down ? ' is-better' : down && !up ? ' is-worse' : '') : ''}${isStock ? ' is-stock' : ''}`}
            onClick={onRow(() => choose(o))}
          >
            <div className="upg-who">
              {isStock ? <span className="upg-label">{t('De série')}</span> : null}
              <PartHead p={o} type={slot.type} />
              {mounted ? <Verdict up={up} down={down} /> : null}
            </div>
            <div className="upg-bars">
              {defs.map((d) => {
                const v = o.stats[d.key] as number | undefined
                if (v == null) return null
                const max = top[d.key] || 1
                const base = mounted?.stats[d.key] as number | undefined
                const tone = toneOf(v, base, d)
                const w = Math.max(2, Math.min(100, (v / max) * 100))
                const c = base != null ? Math.max(2, Math.min(100, (base / max) * 100)) : null
                return (
                  <div key={d.key} className={`upg-row${tone === 'up' || tone === 'down' ? ` is-${tone}` : ''}`}>
                    <span className="upg-row-label">{t(d.label)}</span>
                    {d.signed ? (
                      <span aria-hidden="true" />
                    ) : (
                      <span className="upg-meter" aria-hidden="true">
                        <i style={{ width: `${c != null ? Math.min(w, c) : w}%` }} />
                        {c != null && tone !== 'same' ? (
                          <i
                            className={`upg-meter-gap ${w > c ? 'is-more' : 'is-less'}`}
                            style={{ left: `${Math.min(w, c)}%`, width: `${Math.abs(w - c)}%` }}
                          />
                        ) : null}
                        {c != null ? <b className="upg-meter-mark" style={{ left: `${c}%` }} /> : null}
                      </span>
                    )}
                    <span className="upg-row-val">
                      {fmt(v, d)}
                      {d.unit ? <small> {d.unit}</small> : null}
                    </span>
                    {tone === 'same' ? (
                      <span className="upg-delta is-same" title={t('Comme la pièce montée')}>
                        =<span className="sr-only">{t('Comme la pièce montée')}</span>
                      </span>
                    ) : (
                      <Delta v={v} base={base} low={d.low} signed={d.signed} />
                    )}
                  </div>
                )
              })}
            </div>
            <div className="upg-buy">
              <b>
                <PriceOrFrom p={o} />
              </b>
              <div className="upg-actions">
                {pickButton(o)}
                {refOf(o, slot.type) ? <CompareToggle cref={refOf(o, slot.type)!} small icon /> : null}
                {o.cart ? <CartAdd item={o.cart} icon /> : null}
              </div>
              {o.cart ? (
                <button type="button" className="upg-where" aria-expanded={open === o.slug} onClick={() => setOpen(open === o.slug ? null : o.slug)}>
                  {t('Où l’acheter')} · {nb(o.cart.offers.length, 'boutique')}
                  <Icon name="i-chevron" size={12} />
                </button>
              ) : null}
            </div>
            {open === o.slug && o.cart ? <ShopRows item={o.cart} /> : null}
          </li>
        )
      })}
    </ul>
  )
}
