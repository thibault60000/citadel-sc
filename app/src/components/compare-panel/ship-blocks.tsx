'use client'

import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { statMap } from '@/lib/compare/score'
import type { CompareItem, CompareShipPart } from '@/lib/compare/types'
import { CargoHold } from '@/components/cargo-hold'
import { Block } from '@/components/page-layout'
import { StatGlyph, type StatIcon } from '@/components/stat-glyph'

export function HoldBlock({ items, colorOf }: { items: CompareItem[]; colorOf: (key: string) => string }) {
  const t = useT()
  return (
    <Block id="hold" label={t('Soute')}>
      <section className="cmp-ship panel">
        <h2>
          <StatGlyph name="cargo" size={18} /> {t('Soute')}
        </h2>
        <div className="cmp-holds" style={{ '--n': items.length }}>
          {items.map((it) => (
            <div key={it.key} className="cmp-hold" style={{ '--c': colorOf(it.key) }}>
              <p className="cmp-hold-name">{it.name}</p>
              {it.ship?.hold.length ? (
                <CargoHold hold={it.ship.hold} sizes={it.ship.crates} fold>
                  {it.ship.holdNote ? <p className="hold-why">{t(it.ship.holdNote)}</p> : null}
                </CargoHold>
              ) : (
                <p className="muted cmp-hold-none">{statMap(it).get('cargo')?.v ? t('Plan de soute pas encore connu.') : t('Pas de soute.')}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </Block>
  )
}

export function LoadoutBlock({
  items,
  colorOf,
  showPart,
  setPart,
}: {
  items: CompareItem[]
  colorOf: (key: string) => string
  showPart: (p: CompareShipPart, el: HTMLElement) => void
  setPart: (part: null) => void
}) {
  const t = useT()
  return (
    <Block id="loadout" label={t('Équipement de série')}>
      <section className="cmp-ship panel">
        <h2>
          <StatGlyph name="dps" size={18} /> {t('Équipement de série')}
        </h2>
        <div className="cmp-scroll">
          <table className="cmp-loadout">
            <thead>
              <tr>
                <th />
                {items.map((it) => (
                  <th key={it.key} style={{ '--c': colorOf(it.key) }}>
                    <span className="cmp-th">{it.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(items.find((it) => it.ship)?.ship?.loadout ?? [])
                .filter((slot) => items.some((it) => it.ship?.loadout.find((x) => x.id === slot.id)?.parts.length))
                .map((slot) => {
                  const slots = items.map((it) => it.ship?.loadout.find((x) => x.id === slot.id))
                  // a part every ship has the same number of times is dimmed, so the eye goes to what differs
                  const key = (p: { name: string; size: number | null; count: number }) => `${p.name}|${p.size}|${p.count}`
                  const shared = new Set(
                    items.length > 1 ? (slots[0]?.parts ?? []).map(key).filter((k) => slots.every((x) => x?.parts.some((p) => key(p) === k))) : [],
                  )
                  const best = Math.max(...slots.map((x) => x?.total?.v ?? 0))
                  // all level, nothing to call out
                  const level = slots.every((x) => (x?.total?.v ?? 0) === best)
                  const digits = slot.id === 'quantum' ? 1 : 0
                  return (
                    <tr key={slot.id}>
                      <th scope="row">
                        <span className="cmp-glyph">
                          <StatGlyph name={slot.glyph as StatIcon} size={14} />
                        </span>
                        {t(slot.label)}
                      </th>
                      {items.map((it, i) => {
                        const list = slots[i]?.parts ?? []
                        const total = slots[i]?.total
                        return (
                          <td key={it.key} style={{ '--c': colorOf(it.key) }}>
                            {list.length ? (
                              <ul className="cmp-parts">
                                {list.map((p, k) => (
                                  <li
                                    key={k}
                                    className={
                                      [p.info ? 'has-card' : '', shared.has(key(p)) ? 'is-same' : items.length > 1 ? 'is-diff' : '']
                                        .filter(Boolean)
                                        .join(' ') || undefined
                                    }
                                    tabIndex={p.info ? 0 : undefined}
                                    onPointerEnter={p.info ? (e) => showPart(p, e.currentTarget) : undefined}
                                    onPointerLeave={p.info ? () => setPart(null) : undefined}
                                    onFocus={p.info ? (e) => showPart(p, e.currentTarget) : undefined}
                                    onBlur={p.info ? () => setPart(null) : undefined}
                                  >
                                    {p.count > 1 ? <b>{p.count}×</b> : null}
                                    {p.size != null ? <span className="cmp-size">S{p.size}</span> : null}
                                    {p.info ? (
                                      <Link href={`/components/${p.info.slug}`} className="cmp-part-name">
                                        {p.name}
                                      </Link>
                                    ) : (
                                      <span className="cmp-part-name">{p.name}</span>
                                    )}
                                    {p.facts?.length ? <span className="cmp-part-facts">{p.facts.join(' · ')}</span> : null}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="muted">—</span>
                            )}
                            {total && !(items.length > 1 && level) ? (
                              <span className={`cmp-slot-total${items.length > 1 && !level && total.v >= best ? ' is-best' : ''}`}>
                                <b>{total.v.toLocaleString(intlLocale(), { maximumFractionDigits: digits })}</b> {total.unit}
                                {items.length < 2 || level ? null : total.v >= best ? (
                                  <em>{t('le plus')}</em>
                                ) : best > 0 ? (
                                  <em>{Math.round((total.v / best - 1) * 100)} %</em>
                                ) : null}
                              </span>
                            ) : null}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </section>
    </Block>
  )
}
