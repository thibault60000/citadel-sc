'use client'

import Link from '@/components/link'
import { useState } from 'react'
import type { FleetCatShip } from '@/lib/fleet/catalog'
import { dollars } from '@/lib/ui'
import { useLang, useT } from '@/i18n/client'
import { readerPrice, worth, type Prices } from '@/lib/ccu/model'
import { shipUrlSlug } from '@/lib/ships/url'
import { intlLocale } from '@/i18n/runtime'
import { Icon } from './icon'
import { Pic } from './pic'

// shared by ccu-chains.tsx and its parts (chains) and ccu-owned.tsx (upgrades held)

export type Names = (slug: string) => string

export const ShipLink = ({ slug, name }: { slug: string; name: Names }) => (
  <Link href={`/ships/${shipUrlSlug(slug)}`} className="ilink">
    {name(slug)}
  </Link>
)
export const usd = (c: number) => dollars(c / 100)
export const money = (cents: number | null) => (cents == null ? '—' : usd(cents))

// in euros for the euro languages (the store's dollars at the reference rate, an estimate), else dollars
// nothing for a ship with no known price
export function StorePrice({ slug, prices, eur }: { slug: string; prices: Prices; eur: { rate: number; date: string } | null }) {
  const t = useT()
  const lang = useLang()
  const p = readerPrice(worth(slug, prices), lang, eur)
  if (!p) return null
  if (p.currency === 'USD') {
    return (
      <small className="cu-price" title={t('Prix de la boutique, hors taxes')}>
        {dollars(p.amount)}
      </small>
    )
  }
  const euros = new Intl.NumberFormat(intlLocale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(p.amount)
  return (
    <small className="cu-price" title={t('Prix de la boutique converti en euros, hors taxes ({usd})', { usd: dollars(worth(slug, prices)! / 100) })}>
      ≈ {euros}
    </small>
  )
}
export const day = (iso: string) =>
  new Intl.DateTimeFormat(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso))

export const Thumb = ({ by, slug, className = '', width = 200 }: { by: Map<string, FleetCatShip>; slug: string; className?: string; width?: number }) => (
  <span className={`cx-pic ${className}`}>
    <Pic src={by.get(slug)?.image ?? null} alt="" icon="i-ship" width={width} />
  </span>
)

export function ShipPick({
  ships,
  suggest,
  suggestLabel,
  placeholder,
  onPick,
  label,
  by,
}: {
  ships: FleetCatShip[]
  suggest?: FleetCatShip[]
  suggestLabel?: string
  placeholder: string
  onPick: (s: FleetCatShip) => void
  label: string
  by: Map<string, FleetCatShip>
}) {
  const t = useT()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const found = needle.length >= 2 ? ships.filter((s) => `${s.name} ${s.maker ?? ''}`.toLowerCase().includes(needle)).slice(0, 8) : (suggest ?? []).slice(0, 8)
  return (
    <div className="ccu-pick">
      <label className="flt-search">
        <Icon name="i-search" size={16} />
        <input type="search" value={q} placeholder={placeholder} aria-label={label} onChange={(e) => setQ(e.target.value)} />
      </label>
      {found.length ? (
        <ul className="ccu-pick-list">
          {!needle && suggest?.length ? <li className="ccu-pick-h">{suggestLabel ?? t('Dans ta flotte')}</li> : null}
          {found.map((s) => (
            <li key={s.slug}>
              <button
                type="button"
                onClick={() => {
                  onPick(s)
                  setQ('')
                }}
              >
                <Thumb by={by} slug={s.slug} className="cx-pic--sm" width={96} />
                <span>
                  <b>{s.name}</b>
                  <small>{s.concept ? `${s.maker ?? ''} · ${t('En concept')}` : s.maker}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : needle.length >= 2 ? (
        <p className="muted ccu-pick-none">{t('Aucun vaisseau ne porte ce nom.')}</p>
      ) : null}
    </div>
  )
}

export function Chosen({ name, onClear }: { name: string; onClear: () => void }) {
  const t = useT()
  return (
    <span className="chip ccu-chosen">
      {name}
      <button type="button" aria-label={t('Changer')} onClick={onClear}>
        ×
      </button>
    </span>
  )
}

export function PaidInput({ cents, placeholder, onSet }: { cents: number | null; placeholder: string; onSet: (c: number | null) => void }) {
  const t = useT()
  return (
    <label className="ccu-paid">
      <span>{t('Payé')}</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        defaultValue={cents == null ? '' : cents / 100}
        key={cents ?? 'x'}
        placeholder={placeholder.replace('$', '')}
        aria-label={t('Montant payé en dollars')}
        onBlur={(e) => {
          const v = e.target.valueAsNumber
          onSet(Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : null)
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <span>$</span>
    </label>
  )
}
