'use client'

import type { ReactNode } from 'react'
import type { PartView, Slot } from '@/lib/ships/upgrades'
import { useT } from '@/i18n/client'
import { CartAdd } from '@/components/cart-buttons'
import { CompareToggle } from '@/components/compare-buttons'
import { ItemLink } from '@/components/item-menu'
import { Icon } from '@/components/icon'
import { Delta, FromTags, menuOf, onRow, PriceOrFrom, refOf } from './part'
import { fmt, toneOf, type Sort, type StatDef } from './stats'

// every option side by side, a column per stat, the mounted part on the first row
export function PartTable({
  slot,
  defs,
  main,
  mounted,
  stockIsOn,
  rows,
  sort,
  setSort,
  choose,
  pickButton,
}: {
  slot: Slot
  defs: StatDef[]
  main: StatDef | undefined
  mounted: PartView | null
  stockIsOn: boolean
  rows: PartView[]
  sort: Sort
  setSort: (sort: Sort) => void
  choose: (p: PartView) => void
  pickButton: (p: PartView, icon?: boolean) => ReactNode
}) {
  const t = useT()
  return (
    <div className="upg-table-wrap">
      <table className="upg-table">
        <thead>
          <tr>
            <th scope="col">{t('Pièce')}</th>
            {defs.map((d) => (
              <th key={d.key} scope="col" className={sort === d.key || (sort === 'stat' && d === main) ? 'is-sorted' : ''}>
                <button type="button" onClick={() => setSort(d === main ? 'stat' : d.key)} title={t('Trier par')}>
                  {t(d.label)}
                  {d.unit ? <small> {d.unit}</small> : null}
                </button>
              </th>
            ))}
            <th scope="col" className={sort === 'price' ? 'is-sorted' : ''}>
              <button type="button" onClick={() => setSort('price')} title={t('Trier par')}>
                {t('Prix')}
              </button>
            </th>
            <th scope="col" />
          </tr>
        </thead>
        <tbody>
          {[...(mounted ? [mounted] : []), ...rows].map((o) => {
            const isRef = o === mounted
            const vals = (d: StatDef) => [mounted, ...rows].map((p) => p?.stats[d.key]).filter((x): x is number => typeof x === 'number')
            return (
              <tr key={o.slug} className={isRef ? 'is-current' : 'is-pickable'} onClick={isRef ? undefined : onRow(() => choose(o))}>
                <th scope="row">
                  <span className="upg-cell-name">
                    <ItemLink href={o.href ?? `/components/${o.slug}`} name={o.name} menu={menuOf(o, slot.type)}>
                      {o.name}
                    </ItemLink>
                    <small className="muted upg-cell-sub">
                      <FromTags p={o} />
                      {isRef ? (stockIsOn ? t('Montée · de série') : t('Montée')) : o === slot.stock ? t('De série') : o.maker}
                    </small>
                  </span>
                </th>
                {defs.map((d) => {
                  const v = o.stats[d.key] as number | undefined
                  const base = mounted?.stats[d.key] as number | undefined
                  const vs = vals(d)
                  const best = vs.length ? (d.low ? Math.min(...vs) : Math.max(...vs)) : null
                  const tone = isRef ? null : toneOf(v, base, d)
                  return (
                    <td
                      key={d.key}
                      className={`${tone === 'up' || tone === 'down' ? `is-${tone}` : ''}${v != null && v === best && vs.length > 1 ? ' is-best' : ''}`}
                    >
                      {fmt(v, d)}
                      {isRef ? null : <Delta v={v} base={base} low={d.low} signed={d.signed} />}
                    </td>
                  )
                })}
                <td className="upg-cell-price">
                  <PriceOrFrom p={o} />
                </td>
                <td className="upg-cell-act">
                  <span>
                    {isRef ? (
                      <span className="upg-on" title={t('Montée sur le vaisseau')}>
                        <Icon name="i-check" size={13} />
                        <span className="sr-only">{t('Montée sur le vaisseau')}</span>
                      </span>
                    ) : (
                      pickButton(o, true)
                    )}
                    {refOf(o, slot.type) ? <CompareToggle cref={refOf(o, slot.type)!} small icon /> : null}
                    {o.cart ? <CartAdd item={o.cart} icon /> : null}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
