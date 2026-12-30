'use client'

import Link from '@/components/link'
import { useEffect, useMemo, useState } from 'react'
import { MODE_LABEL, planRun, type Mode, type Plan } from '@/lib/cart/optimize'
import { removeFromCart, setPin, setPrefs, setQty, useCart, usePrefs } from '@/lib/cart/store'
import { articles, type CartKind, type CartStart, type MapSystem } from '@/lib/cart/types'
import { advise, detour, detourLabel, type RouteContext } from '@/lib/cart/route'
import { reachLabel } from '@/lib/trade/plan'
import { compact, nb, num, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon, type IconName } from './icon'
import { Select } from './select'
import { Pic } from './pic'
import { RouteMap } from './route-map'
import '@/styles/cart-planner.css'

const MODES: Mode[] = ['cheap', 'balanced', 'fast']
const MODE_HINT: Record<Mode, string> = {
  cheap: 'Chaque article là où il coûte le moins, quitte à voler plus.',
  balanced: 'Un détour seulement s’il fait économiser au moins 15 000 aUEC par minute de vol.',
  fast: 'Le moins d’arrêts et de vol possible, quitte à payer un peu plus.',
}
const KIND_ICON: Record<CartKind, IconName> = { ship: 'i-ship', gear: 'i-helmet', mining: 'i-pick', item: 'i-box', component: 'i-chip', trade: 'i-box' }

const minutes = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`)

export function CartPlanner({ starts, systems }: { starts: CartStart[]; systems: MapSystem[] }) {
  const t = useT()
  const lines = useCart()
  const prefs = usePrefs()
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  // bumped when a stop is picked in the list, so the map goes to it
  const [focus, setFocus] = useState(0)
  useEffect(() => setReady(true), [])
  // the default start is saved too, so the site's shop lists can measure from it
  useEffect(() => {
    if (ready && !prefs.start && starts[0]) setPrefs({ start: starts[0].id, startLabel: starts[0].label, startPos: starts[0].pos })
  }, [ready, prefs.start, starts])
  // start and mode persist across visits and are read by the site's shop lists
  const startId = prefs.start && starts.some((s) => s.id === prefs.start) ? prefs.start : (starts[0]?.id ?? '')
  const mode: Mode = prefs.mode && MODES.includes(prefs.mode) ? prefs.mode : 'balanced'
  const setStartId = (id: string) => {
    const s = starts.find((x) => x.id === id)
    if (s) setPrefs({ start: s.id, startLabel: s.label, startPos: s.pos })
  }
  const setMode = (m: Mode) => setPrefs({ mode: m })

  const start = starts.find((s) => s.id === startId) ?? starts[0]
  const plans = useMemo(() => {
    const out = {} as Record<Mode, Plan>
    if (!start || !lines.length) return null
    for (const m of MODES) out[m] = planRun(lines, start.pos, m)
    return out
  }, [lines, start])
  const plan = plans?.[mode] ?? null
  const cheapest = plans ? Math.min(...MODES.map((m) => plans[m].total)) : 0
  const fastest = plans ? Math.min(...MODES.map((m) => plans[m].minutes)) : 0
  // modes that end on the same run (same stops, shops, cost and time) are one choice
  const choices = useMemo(() => {
    if (!plans) return []
    const sig = (p: Plan) =>
      `${p.total}|${p.minutes}|${p.stops
        .map(
          (st) =>
            `${st.at}:${st.buys
              .map((b) => b.line.key)
              .sort()
              .join(',')}`,
        )
        .join('>')}`
    const out: { sig: string; modes: Mode[] }[] = []
    for (const m of MODES) {
      const k = sig(plans[m])
      const same = out.find((c) => c.sig === k)
      if (same) same.modes.push(m)
      else out.push({ sig: k, modes: [m] })
    }
    return out.map((c) => c.modes)
  }, [plans])

  const groups = useMemo(() => {
    const g = new Map<string, CartStart[]>()
    for (const s of starts) g.set(s.group, [...(g.get(s.group) ?? []), s])
    return [...g]
  }, [starts])

  // a stop picked on the map is lit in the list, and scrolled to when asked or when the list sits beside the map
  const pick = (at: string, list: boolean) => {
    setActive(at)
    if (list || window.matchMedia('(min-width: 981px)').matches)
      document.getElementById(`stop-${at}`)?.scrollIntoView({ behavior: 'smooth', block: list ? 'start' : 'nearest' })
  }
  const show = (at: string) => {
    setActive(at)
    setFocus((f) => f + 1)
  }

  if (!ready) return <div className="cp-loading panel" aria-busy="true" />
  if (!lines.length || !plan || !plans || !start)
    return (
      <div className="cp-empty panel">
        <span className="cp-empty-icon">
          <Icon name="i-cart" size={30} />
        </span>
        <h2>{t('Ton panier est vide')}</h2>
        <div className="cp-empty-links">
          <Link href="/ships" className="btn">
            <Icon name="i-ship" size={16} /> {t('Vaisseaux')}
          </Link>
          <Link href="/gear" className="btn">
            <Icon name="i-helmet" size={16} /> {t('Équipement')}
          </Link>
          <Link href="/mining/gear" className="btn">
            <Icon name="i-pick" size={16} /> {t('Matériel de minage')}
          </Link>
          <Link href="/routes" className="btn">
            <Icon name="i-route" size={16} /> {t('Routes commerciales')}
          </Link>
        </div>
      </div>
    )

  const count = articles(lines)
  const pinned = lines.filter((l) => l.pin).length

  return (
    <div className="cp">
      <section className="cp-setup panel">
        <label className="cp-start">
          <span className="cp-label">
            <Icon name="i-pin" size={14} /> {t('Tu pars de')}
          </span>
          <Select
            value={start.id}
            onChange={setStartId}
            options={groups.flatMap(([g, list]) => list.map((s) => ({ value: s.id, label: s.label, icon: 'i-pin' as const, group: g })))}
          />
        </label>
        {choices.length > 1 ? (
          <div className="cp-modes" role="radiogroup" aria-label={t('Priorité de l’itinéraire')} style={{ '--n': choices.length }}>
            {choices.map((ms) => {
              const m = ms[0]
              const p = plans[m]
              const on = ms.includes(mode)
              return (
                <button key={m} type="button" role="radio" aria-checked={on} className={on ? 'is-on' : ''} onClick={() => setMode(m)} title={t(MODE_HINT[m])}>
                  <span className="cp-mode-name">{ms.map((x, i) => (i ? t(MODE_LABEL[x]).toLowerCase() : t(MODE_LABEL[x]))).join(` ${t('et')} `)}</span>
                  <span className="cp-mode-figs">
                    <b className={p.total === cheapest ? 'is-best' : undefined}>{compact(p.total)}</b>
                    <span className={p.minutes === fastest ? 'is-best' : undefined}>
                      <Icon name="i-clock" size={12} /> {minutes(p.minutes)}
                    </span>
                  </span>
                  <span className="cp-mode-stops">{nb(p.stops.length, 'arrêt')}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <p className="cp-one">
            <Icon name="i-check" size={15} />
            <span>
              <b>{t('Un seul itinéraire possible')}</b> {t(': le moins cher est aussi le plus rapide, pas de choix à faire.')}
            </span>
          </p>
        )}
      </section>

      <div className="cp-sum">
        <span>
          <b>{count}</b> {plural(count, 'article')}
          {pinned ? <span className="muted"> · {nb(pinned, 'lieu imposé', 'lieux imposés')}</span> : null}
        </span>
        <span className="cp-sum-total">
          {plan.revenue ? <span className="muted">{t('achats')}</span> : null}
          <b>{num(plan.total)} aUEC</b>
          {plan.revenue ? (
            <span className={`cp-profit${plan.profit < 0 ? ' is-loss' : ''}`}>
              {t('revente {n}', { n: num(plan.revenue) })} · {plan.profit >= 0 ? `${t('bénéfice')} +` : `${t('perte')} `}
              {num(plan.profit)} aUEC
            </span>
          ) : null}
          <span className="muted">
            ≈ {minutes(plan.minutes)} · {nb(plan.stops.length, 'arrêt')}
          </span>
        </span>
      </div>

      <div className="cp-main">
        <ol className="stepper cp-steps">
          <li className="stepper-edge">
            <span className="stepper-dot stepper-dot--start" aria-hidden="true" />
            <span>
              {t('Départ')} · <b>{start.label}</b>
            </span>
          </li>
          {plan.stops.map((s, i) => (
            <li
              key={s.at}
              id={`stop-${s.at}`}
              className={`stepper-step cp-stop${s.sells ? ' cp-stop--sell' : ''}${active === s.at ? ' is-active' : ''}`}
              onMouseEnter={() => setActive(s.at)}
            >
              <p className="stepper-leg">
                <Icon name="i-route" size={13} />
                {s.travel ? `${t('{n} min de vol', { n: s.travel })} · ${reachLabel(s.travel)}` : t('sur place')}
              </p>
              <div className="stepper-head cp-stop-head" onClick={(e) => ((e.target as Element).closest('a, button') ? null : show(s.at))}>
                <button
                  type="button"
                  className="stepper-dot cp-dot"
                  onClick={() => show(s.at)}
                  aria-label={t('Voir l’étape {n} sur la carte', { n: i + 1 })}
                  title={t('Voir sur la carte')}
                >
                  {i + 1}
                </button>
                <div>
                  {s.href ? (
                    <Link href={s.href} className="stepper-name">
                      {t(s.name)}
                    </Link>
                  ) : (
                    <b className="stepper-name">{t(s.name)}</b>
                  )}
                  <span className="muted"> · {s.system}</span>
                </div>
                {s.sells ? (
                  <span className="stepper-sub cp-stop-sub cp-gain">+{num(s.sells.reduce((sum, x) => sum + x.revenue, 0))} aUEC</span>
                ) : (
                  <span className="stepper-sub cp-stop-sub">{num(s.subtotal)} aUEC</span>
                )}
              </div>
              <ul className="stepper-body cp-buys">
                {s.sells?.map(({ line, offer, revenue }) => (
                  <li key={line.key} className="cp-buy cp-sell">
                    <Link href={line.href} className="cp-buy-pic">
                      <Pic src={line.image} alt="" icon={KIND_ICON[line.kind]} width={64} />
                    </Link>
                    <div className="cp-buy-main">
                      <span className="cp-buy-name">
                        {t('Revendre {n} SCU', { n: num(line.qty) })} · <Link href={line.href}>{t(line.name)}</Link>
                      </span>
                      <div className="cp-buy-meta">
                        {offer.shop ? <span className="muted">{offer.shop}</span> : null}
                        <span className="muted">{num(offer.price)} aUEC / SCU</span>
                      </div>
                    </div>
                    <div className="cp-buy-side">
                      <b className="cp-gain">+{num(revenue)}</b>
                    </div>
                  </li>
                ))}
                {s.buys.map(({ line, offer, extra }) => (
                  <li key={line.key} className="cp-buy">
                    <Link href={line.href} className="cp-buy-pic">
                      <Pic src={line.image} alt="" icon={KIND_ICON[line.kind]} width={64} />
                    </Link>
                    <div className="cp-buy-main">
                      <Link href={line.href} className="cp-buy-name">
                        {t(line.name)}
                      </Link>
                      <div className="cp-buy-meta">
                        {line.sell ? (
                          <span className="cp-for">
                            <Icon name="i-route" size={12} /> {t('Commerce · revendu à {place}', { place: line.sell.name })}
                          </span>
                        ) : null}
                        {line.for ? (
                          <span className="cp-for">
                            <Icon name="i-wrench" size={12} /> {t('Amélioration')} · {line.forHref ? <Link href={line.forHref}>{line.for}</Link> : line.for}
                          </span>
                        ) : null}
                        {offer.shop ? <span className="muted">{offer.shop}</span> : null}
                        {extra > 0 ? (
                          <span className="cp-extra" title={t('Payé en plus par rapport à la boutique la moins chère, pour gagner du temps')}>
                            +{compact(extra)} {t('pour gagner du temps')}
                          </span>
                        ) : line.offers.length > 1 ? (
                          <span className="cp-best">{t('prix le plus bas')}</span>
                        ) : null}
                      </div>
                      {line.kind === 'trade' ? null : (
                        <div className="cp-shop">
                          <Select
                            size="sm"
                            value={line.pin ?? ''}
                            onChange={(v) => setPin(line.key, v || null)}
                            aria-label={t('Où acheter {name}', { name: t(line.name) })}
                            options={[
                              { value: '', label: t('Lieu choisi par l’itinéraire'), icon: 'i-route' as const },
                              ...(() => {
                                // each shop's detour from the rest of the run; the smallest is advised
                                const ctx: RouteContext = {
                                  anchors: [
                                    { name: start.label, pos: start.pos },
                                    ...plan.stops.filter((st) => st.buys.some((b) => b.line.key !== line.key)).map((st) => ({ name: st.name, pos: st.pos })),
                                  ],
                                  from: 'run',
                                  startLabel: start.label,
                                }
                                const best = advise(ctx, line.offers)
                                return line.offers.map((o) => {
                                  const d = detour(ctx, o.pos)
                                  const advised = best?.offer.at === o.at
                                  return {
                                    value: o.at,
                                    label: o.name,
                                    icon: advised ? ('i-star' as const) : ('i-pin' as const),
                                    tone: advised ? ('green' as const) : undefined,
                                    hint: `${num(o.price)} aUEC`,
                                    desc: detourLabel(d.minutes, d.near),
                                  }
                                })
                              })(),
                            ]}
                          />
                        </div>
                      )}
                    </div>
                    <div className="cp-buy-side">
                      <b>{num(offer.price * line.qty)}</b>
                      {line.kind === 'trade' ? (
                        <label className="cp-scu">
                          <input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={line.qty}
                            onChange={(e) => setQty(line.key, Number(e.target.value))}
                            aria-label={t('SCU de {name}', { name: t(line.name) })}
                          />
                          SCU
                        </label>
                      ) : (
                        <span className="cp-qty">
                          <button type="button" onClick={() => setQty(line.key, line.qty - 1)} disabled={line.qty <= 1} aria-label={t('Un de moins')}>
                            −
                          </button>
                          <span>{line.qty}</span>
                          <button type="button" onClick={() => setQty(line.key, line.qty + 1)} aria-label={t('Un de plus')}>
                            +
                          </button>
                        </span>
                      )}
                      <button
                        type="button"
                        className="cp-remove"
                        onClick={() => removeFromCart(line.key)}
                        aria-label={t('Retirer {name}', { name: t(line.name) })}
                        title={t('Retirer du panier')}
                      >
                        <Icon name="i-trash" size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
          <li className="stepper-edge stepper-end">
            <span className="stepper-dot stepper-dot--end" aria-hidden="true">
              <Icon name="i-check" size={13} />
            </span>
            <span>
              {t('Fini en ≈')} <b>{minutes(plan.minutes)}</b> {t('pour')} <b>{num(plan.total)} aUEC</b>
              {plan.revenue ? (
                <>
                  {' '}
                  · {plan.profit >= 0 ? t('bénéfice') : t('perte')}{' '}
                  <b className={plan.profit >= 0 ? 'cp-gain' : 'cp-loss'}>
                    {plan.profit >= 0 ? '+' : ''}
                    {num(plan.profit)} aUEC
                  </b>
                </>
              ) : null}
            </span>
          </li>
        </ol>

        <aside className="cp-map panel">
          <RouteMap
            systems={systems}
            start={{ pos: start.pos, label: start.label }}
            stops={plan.stops.map((s, i) => ({
              at: s.at,
              n: i + 1,
              name: s.name,
              pos: s.pos,
              href: s.href,
              subtotal: s.subtotal,
              buys: s.sells
                ? s.sells.map((x) => ({ name: `${t(x.line.name)} (${num(x.line.qty)} SCU)`, qty: 1, price: x.revenue }))
                : s.buys.map((b) => ({ name: t(b.line.name), qty: b.line.kind === 'trade' ? 1 : b.line.qty, price: b.offer.price * b.line.qty })),
              sell: !!s.sells,
            }))}
            lines={lines}
            active={active}
            focus={focus}
            onSelect={pick}
          />
        </aside>
      </div>
    </div>
  )
}
