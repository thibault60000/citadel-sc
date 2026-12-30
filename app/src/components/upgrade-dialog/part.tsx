'use client'

import type { CartItem } from '@/lib/cart/types'
import type { PartFrom, PartView, SlotType } from '@/lib/ships/upgrades'
import type { CompareRef } from '@/lib/compare/types'
import { compact, num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { CartPin } from '@/components/cart-buttons'
import { miningHeadRef, partRef } from '@/lib/compare/score'
import { itemMenu } from '@/lib/item-menu'
import { ItemLink } from '@/components/item-menu'
import { ORD_LABEL, SIGNAL_LABEL } from '@/lib/ships/ordnance'
import { PART_CLASS } from '@/lib/ships/part-class'
import { Icon, type IconName } from '@/components/icon'
import { RouteAdvice, RouteHint } from '@/components/route-hint'
import { detour, useRouteContext } from '@/lib/cart/route'
import { toneOf } from './stats'

export const CLASS_STYLE = PART_CLASS
// missile guidance in the signature colours (heat, emissions, cross section)
const SIGNAL_COLOR: Record<string, string> = { IR: '#ee8d45', EM: '#55b4e0', CS: '#a890e8' }

export function Delta({ v, base, low, signed }: { v: number | undefined; base: number | undefined; low?: boolean; signed?: boolean }) {
  const t = useT()
  const tone = toneOf(v, base, { low, signed })
  if (v == null || base == null || !tone || tone === 'same') return null
  let text: string
  // modifiers compare in points
  if (signed) {
    const d = Math.round(v) - Math.round(base)
    text = t('{n} pts', { n: `${d > 0 ? '+' : '−'}${Math.abs(d)}` })
  } else {
    if (base === 0) return null
    const pct = ((v - base) / Math.abs(base)) * 100
    text = `${pct > 0 ? '+' : '−'}${Math.abs(pct) >= 10 ? Math.round(Math.abs(pct)) : Math.abs(pct).toFixed(1)} %`
  }
  return (
    <span className={`upg-delta is-${tone}`}>
      <Icon name={tone === 'up' ? 'i-arrow-up' : 'i-arrow-down'} size={11} />
      <span className="sr-only">{tone === 'up' ? t('Bonus') : t('Malus')}</span>
      {text}
    </span>
  )
}

// balance against the mounted part, read first on the card
export function Verdict({ up, down }: { up: number; down: number }) {
  const t = useT()
  if (!up && !down)
    return (
      <span className="upg-verdict">
        <span className="upg-verdict-same">{t('Mêmes chiffres')}</span>
      </span>
    )
  return (
    <span className="upg-verdict">
      {up ? (
        <span className="is-up">
          <Icon name="i-arrow-up" size={12} />
          {t('{n} mieux', { n: up })}
        </span>
      ) : null}
      {down ? (
        <span className="is-down">
          <Icon name="i-arrow-down" size={12} />
          {t('{n} moins bien', { n: down })}
        </span>
      ) : null}
    </span>
  )
}

function ClassTag({ c }: { c: string | null }) {
  const t = useT()
  const st = c ? CLASS_STYLE[c] : undefined
  if (!st) return null
  return (
    <span className="tag" style={{ '--tag': st.color }}>
      <Icon name={st.icon} size={12} />
      {t(st.label)}
    </span>
  )
}

// shop, blueprint craft, only on ships that carry it, or unknown
const FROM: Record<PartFrom, { icon: IconName; label: string; short: string }> = {
  shop: { icon: 'i-cart', label: 'Vendu en boutique', short: 'En boutique' },
  craft: { icon: 'i-wrench', label: 'Se fabrique : son plan s’obtient en récompense de contrat', short: 'À fabriquer' },
  ship: { icon: 'i-ship', label: 'Pas vendu : monté de série sur certains vaisseaux', short: 'Sur un vaisseau' },
  none: { icon: 'i-box', label: 'Ni vendu ni fabricable (édition d’événement, pièce de PNJ…)', short: 'Non vendu' },
}
export function FromTags({ p }: { p: PartView }) {
  const t = useT()
  if (!p.from) return null
  const list: PartFrom[] = p.from === 'shop' && p.plan ? ['shop', 'craft'] : [p.from]
  return (
    <>
      {list.map((f) => (
        <span key={f} className={`upg-from upg-from--${f}`} title={t(FROM[f].label)}>
          <Icon name={FROM[f].icon} size={12} />
          <span className="sr-only">{t(FROM[f].label)}</span>
        </span>
      ))}
    </>
  )
}
export function PriceOrFrom({ p }: { p: PartView }) {
  const t = useT()
  if (p.price != null) return <>{`${compact(p.price)} aUEC`}</>
  if (!p.from || p.from === 'shop') return <>—</>
  return (
    <span className={`upg-from-note upg-from--${p.from}`} title={t(FROM[p.from].label)}>
      {t(FROM[p.from].short)}
    </span>
  )
}

export function PartHead({ p, type }: { p: PartView; type?: SlotType }) {
  const t = useT()
  return (
    <div className="upg-head">
      <div className="upg-name">
        <ItemLink href={p.href ?? `/components/${p.slug}`} name={p.name} menu={menuOf(p, type ?? null)}>
          <b>{p.name}</b>
        </ItemLink>
        <span className="upg-tags">
          <span className="tag tag--size">S{p.size}</span>
          {p.grade ? <span className={`grade grade--${p.grade}`}>{p.grade}</span> : null}
          <ClassTag c={p.class} />
          {p.stats.ord ? (
            <span className="tag" style={{ '--tag': p.stats.ord === 'torpedo' ? '#ef7a6f' : '#ee8d45' }}>
              {t(ORD_LABEL[p.stats.ord])}
            </span>
          ) : null}
          {p.stats.oSignal ? (
            <span className="tag" style={{ '--tag': SIGNAL_COLOR[p.stats.oSignal] ?? '#94a3b8' }} title={t('Ce que le missile verrouille')}>
              {t(SIGNAL_LABEL[p.stats.oSignal] ?? p.stats.oSignal)}
            </span>
          ) : null}
          <FromTags p={p} />
          {p.maker ? <span className="muted">{p.maker}</span> : null}
        </span>
      </div>
    </div>
  )
}

// a ship part, or a mining head among mining equipment; null for salvage gear (no comparator yet)
export const refOf = (p: PartView, type: SlotType): CompareRef | null =>
  type === 'beam' || type === 'module' ? null : type === 'mining' ? miningHeadRef(p) : partRef(p, type)

// part name menu with blueprint, comparator and cart
export const menuOf = (p: PartView, type: SlotType | null) =>
  itemMenu({ compare: type ? refOf(p, type) : (p.compare ?? null), cart: p.cart, plan: p.plan ?? null })

// shops on the player's run first
export function ShopRows({ item }: { item: CartItem }) {
  const ctx = useRouteContext(item.key)
  const rows = ctx ? [...item.offers].sort((a, b) => detour(ctx, a.pos).minutes - detour(ctx, b.pos).minutes || a.price - b.price) : item.offers
  return (
    <div className="upg-shops-wrap">
      <RouteAdvice item={item} />
      <ul className="upg-shops">
        {rows.map((s) => (
          <li key={s.at}>
            <span>
              <b>{s.name}</b> <span className="muted">· {s.system}</span>
              <RouteHint item={item} at={s.at} />
            </span>
            <span className="upg-shop-price">{num(s.price)} aUEC</span>
            <CartPin item={item} at={s.at} />
          </li>
        ))}
      </ul>
    </div>
  )
}

// a row click picks its part, unless it lands on one of the row's links or buttons
export const onRow = (pick: () => void) => (e: React.MouseEvent) => {
  if ((e.target as HTMLElement).closest('a, button, input, select, label, .upg-shops-wrap')) return
  pick()
}
