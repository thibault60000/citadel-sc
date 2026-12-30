'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import type { CraftCost } from '@/lib/crafting/types'
import type { CartItem } from '@/lib/cart/types'
import { addToCart, useCart } from '@/lib/cart/store'
import { setOwned, useOwned } from '@/lib/crafting/owned-store'
import { useHydrated } from '@/lib/local-store'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import Link from '@/components/link'
import { Icon } from './icon'

// live parts of /crafting/<slug>; each material's quality is shared by its slider and the « Ce que tu obtiens » card

type Effect = CraftCost['effects'][number]
type Slot = Pick<CraftCost, 'slot' | 'minQuality' | 'effects'>

const Q = createContext<{ q: number[]; set: (i: number, v: number) => void; all: (v: number) => void } | null>(null)

const num = (n: number, d = 0) => n.toLocaleString(intlLocale(), { maximumFractionDigits: d, minimumFractionDigits: d })
// a multiplier as a signed percentage: 1.034 -> « +3,4 % »
const pct = (m: number) => (Math.abs(m - 1) < 0.0005 ? '0 %' : `${m > 1 ? '+' : '−'}${num(Math.abs(m - 1) * 100, 1)} %`)
// a quality modifier is linear between quality 0 and 1000
const at = (e: Effect, q: number) => e.low + ((e.high - e.low) * q) / 1000
// the quality a slot starts at: the standard 500, never under the minimum the recipe asks
const start = (s: Pick<Slot, 'minQuality'>, q = 500) => Math.max(q, s.minQuality)

export function QualityProvider({ slots, children }: { slots: Pick<Slot, 'minQuality'>[]; children: ReactNode }) {
  const [q, setQ] = useState<number[]>(() => slots.map((s) => start(s)))
  return (
    <Q.Provider
      value={{
        q,
        set: (i, v) => setQ((x) => x.map((old, j) => (j === i ? v : old))),
        all: (v) => setQ(slots.map((s) => start(s, v))),
      }}
    >
      {children}
    </Q.Provider>
  )
}

// quality 0 to 1000, the recipe's minimum marked on the track
export function QualitySlider({ index, slot, material }: { index: number; slot: Slot; material: string }) {
  const t = useT()
  const ctx = useContext(Q)
  if (!ctx || !slot.effects.length) return null
  const q = ctx.q[index] ?? 500
  const low = q < slot.minQuality
  return (
    <div className={`bpq${low ? ' is-low' : ''}`}>
      <label className="bpq-head">
        <span>{t('Qualité')}</span>
        <output>{q}</output>
        <input
          type="range"
          min={0}
          max={1000}
          step={10}
          value={q}
          style={{ '--p': `${q / 10}%`, '--min': `${slot.minQuality / 10}%` }}
          className={slot.minQuality > 1 ? 'has-min' : undefined}
          onChange={(e) => ctx.set(index, Number(e.target.value))}
          aria-label={t('Qualité de {name}', { name: material })}
        />
      </label>
      <p className="bpq-fx">
        {slot.effects.map((e) => {
          const m = at(e, q)
          const good = e.high >= e.low ? m >= 1 : m <= 1
          return (
            <span key={e.stat} className={Math.abs(m - 1) < 0.0005 ? undefined : good ? 'is-good' : 'is-bad'}>
              {t(e.stat)} <b>{pct(m)}</b>
            </span>
          )
        })}
      </p>
    </div>
  )
}

const PRESETS = [
  { q: 0, label: 'Q0' },
  { q: 500, label: 'Standard' },
  { q: 1000, label: 'Q1000' },
]

// combined effect of every material on each stat, between the worst and best the recipe allows
export function QualityResult({
  slots,
  stats,
  children,
}: {
  slots: Slot[]
  // labels as the effects name them
  stats: { label: string; value: number; unit: string }[]
  // the card head (picture, name), drawn by the server
  children?: ReactNode
}) {
  const t = useT()
  const ctx = useContext(Q)
  const q = ctx?.q ?? slots.map((s) => start(s))
  const rows = new Map<string, { m: number; lo: number; hi: number; up: boolean }>()
  slots.forEach((s, i) => {
    for (const e of s.effects) {
      const r = rows.get(e.stat) ?? { m: 1, lo: 1, hi: 1, up: e.high >= e.low }
      rows.set(e.stat, { ...r, m: r.m * at(e, q[i]), lo: r.lo * e.low, hi: r.hi * e.high })
    }
  })
  const tooLow = slots.some((s, i) => q[i] < s.minQuality)
  const tuned = slots.filter((s) => s.effects.length)
  const mean = tuned.length ? Math.round(tuned.reduce((n, s) => n + q[slots.indexOf(s)], 0) / tuned.length) : 500
  const preset = PRESETS.find((p) => slots.every((s, i) => !s.effects.length || q[i] === start(s, p.q)))
  return (
    <section className="bpr" id="resultat" aria-labelledby="bpr-title">
      <div className="bpr-head">
        {children}
        <h2 id="bpr-title">{t('Ce que tu obtiens')}</h2>
      </div>
      {rows.size ? (
        <>
          <div className="bpr-presets" role="group" aria-label={t('Qualité de tous les matériaux')}>
            {PRESETS.map((p) => (
              <button key={p.q} type="button" aria-pressed={preset?.q === p.q} onClick={() => ctx?.all(p.q)}>
                {t(p.label)}
              </button>
            ))}
          </div>
          <p className="bpr-mean">
            {t('Qualité moyenne')} <b>{mean}</b>
          </p>
          <ul className="bpr-rows">
            {[...rows].map(([stat, r]) => {
              // one axis for every stat: everything at quality 0 on the left, at 1000 on the right
              const span = r.hi - r.lo || 1
              const pos = Math.min(1, Math.max(0, (r.m - r.lo) / span))
              const zero = Math.min(1, Math.max(0, (1 - r.lo) / span))
              const flat = Math.abs(r.m - 1) < 0.0005
              const good = r.up ? r.m >= 1 : r.m <= 1
              const base = stats.find((s) => s.label === stat)
              return (
                <li key={stat} className={flat ? undefined : good ? 'is-good' : 'is-bad'}>
                  <p>
                    <span>{t(stat)}</span>
                    <b>{pct(r.m)}</b>
                  </p>
                  {/* the span the recipe allows; the mark is where the materials put the item */}
                  <div className="bpr-bar" aria-hidden="true">
                    <i className="bpr-zero" style={{ left: `${zero * 100}%` }} />
                    <i className="bpr-fill" style={{ left: `${Math.min(zero, pos) * 100}%`, width: `${Math.abs(pos - zero) * 100}%` }} />
                    <i className="bpr-mark" style={{ left: `${pos * 100}%` }} />
                  </div>
                  <p className="bpr-span">
                    <span>
                      <small>Q0</small> {pct(r.lo)}
                    </span>
                    {base ? (
                      <span className="bpr-val">
                        {num(base.value, base.value < 10 && base.value % 1 ? 2 : 0)} → <b>{num(base.value * r.m, base.value * r.m < 10 ? 2 : 0)}</b> {base.unit}
                      </span>
                    ) : null}
                    <span>
                      {pct(r.hi)} <small>Q1000</small>
                    </span>
                  </p>
                </li>
              )
            })}
          </ul>
          {tooLow ? (
            <p className="bpr-warn" role="status">
              <Icon name="i-alert" size={15} /> {t('Qualité sous le minimum demandé : le fabricateur refusera.')}
            </p>
          ) : (
            <p className="bpr-note">{t('Autour de 500, l’objet a ses stats normales ; en dessous il perd, au-dessus il gagne.')}</p>
          )}
        </>
      ) : (
        <p className="bpr-note">{t('La qualité des matériaux ne change rien à cet objet : prends les moins chers.')}</p>
      )}
    </section>
  )
}

// once the player has the plan, step 01 folds into one line (it can be opened again)
export function PlanStep({ slug, starter, children }: { slug: string; starter: boolean; children: ReactNode }) {
  const t = useT()
  const s = useOwned()
  const ready = useHydrated()
  const [open, setOpen] = useState(false)
  const owned = starter || (ready && s.owned.includes(slug))
  if (!owned || open)
    return (
      <>
        {owned ? (
          <button type="button" className="bpx-fold" onClick={() => setOpen(false)}>
            <Icon name="i-arrow-up" size={14} /> {t('Replier')}
          </button>
        ) : null}
        {children}
      </>
    )
  return (
    <div className="bpx-owned">
      <span className="bpx-owned-ico" aria-hidden="true">
        <Icon name="i-check" size={18} />
      </span>
      <p>
        <b>{starter ? t('Plan de départ : tous les joueurs l’ont dès le début.') : t('Tu as ce plan.')}</b>{' '}
        {t('Il reste acquis : fabrique l’objet autant de fois que tu veux.')}
      </p>
      <span className="bpx-owned-acts">
        <button type="button" onClick={() => setOpen(true)}>
          {t('Comment l’obtenir')}
        </button>
        {starter ? null : (
          <button type="button" onClick={() => setOwned(slug, false)}>
            {t('Je ne l’ai pas')}
          </button>
        )}
      </span>
    </div>
  )
}

// the number of step 01 turns into a tick once the plan is owned
export function PlanNumber({ slug, starter }: { slug: string; starter: boolean }) {
  const s = useOwned()
  const ready = useHydrated()
  const owned = starter || (ready && s.owned.includes(slug))
  return owned ? (
    <span className="bpx-step-n is-done" aria-hidden="true">
      <Icon name="i-check" size={26} />
    </span>
  ) : (
    <span className="bpx-step-n" aria-hidden="true">
      01
    </span>
  )
}

// every buyable material into the cart at once; the planner picks the terminals
export function CartAddAll({ items }: { items: CartItem[] }) {
  const t = useT()
  const lines = useCart()
  const missing = items.filter((i) => !lines.some((l) => l.key === i.key))
  if (!items.length) return null
  if (!missing.length)
    return (
      <Link href="/cart" className="bpx-cart is-in">
        <Icon name="i-check" size={15} /> {t('Dans le panier')} →
      </Link>
    )
  return (
    <button type="button" className="bpx-cart" onClick={() => missing.forEach((i) => addToCart(i, null))}>
      <Icon name="i-cart" size={15} />
      {items.length > 1 ? t('Tout mettre au panier') : t('Ajouter au panier')}
    </button>
  )
}
