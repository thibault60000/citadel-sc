'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/analytics/client'
import type { CartItem } from '@/lib/cart/types'
import type { PartStats } from '@/lib/play/types'
import type { PartView, Slot } from '@/lib/ships/upgrades'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { CartAdd } from '@/components/cart-buttons'
import { CompareToggle } from '@/components/compare-buttons'
import { Loader } from '@/components/loader'
import { Icon } from '@/components/icon'
import { Select } from '@/components/select'
import { choosePart, loadBuild, useShipBuild } from '@/lib/ships/build-store'
import { PartCards } from './cards'
import { OPEN, type At } from './open'
import { CLASS_STYLE, PartHead, refOf } from './part'
import { loadSlots } from './slots'
import { COMMON, fmt, isTool, STATS, tally, TYPE_ICON, TYPE_LABEL, type Sort } from './stats'
import { PartTable } from './table'
import '@/styles/upgrade-dialog.css'

export { UpgradeOpen } from './open'
export { Delta, PartHead, ShopRows } from './part'
export { loadSlots } from './slots'
export { fmt, STATS, TYPE_LABEL } from './stats'

const VIEW_KEY = 'citadelle:upgrade-view'

export function UpgradeDialog({ slug, ship }: { slug: string; ship: CartItem | null }) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const build = useShipBuild(slug)
  const [slots, setSlots] = useState<Slot[] | null>(null)
  const [id, setId] = useState<string | null>(null)
  const [buildSlot, setBuildSlot] = useState<number | null>(null)
  const [unit, setUnit] = useState<number | null>(null)
  const [cls, setCls] = useState<string | null>(null)
  const [sort, setSort] = useState<Sort>('stat')
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [open, setOpen] = useState<string | null>(null)
  const [q, setQ] = useState('')

  // remember the view for the next visit
  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === 'table') setView('table')
    } catch {
      // private mode: storage refused
    }
  }, [])
  const pick = (v: 'cards' | 'table') => {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      // private mode: storage refused
    }
  }

  useEffect(() => {
    const on = (e: Event) => {
      const at = (e as CustomEvent<At>).detail
      setId(at.id)
      setBuildSlot(at.slot)
      setUnit(at.unit ?? null)
      setCls(null)
      setSort('stat')
      setOpen(null)
      setQ('')
      ref.current?.showModal()
      track('upgrade_dialog_opened', { ship: slug, slot: at.id })
      void loadSlots(slug).then(setSlots)
      // prefetch the ship's build so it is ready when a part is picked
      if (at.slot != null) void loadBuild(slug)
    }
    window.addEventListener(OPEN, on)
    return () => window.removeEventListener(OPEN, on)
  }, [slug])

  const slot = slots?.find((s) => s.id === id) ?? null
  const defs = slot ? [...STATS[slot.type], ...(isTool(slot.type) ? [] : COMMON)] : []
  const main = defs[0]

  // the part on the hardpoint (picked on the page, else stock); every stat is compared against it
  const held = buildSlot != null ? build.picks[buildSlot] : undefined
  const onSlot = Array.isArray(held) ? (unit != null ? held[unit] : held[0]) : held
  const current = onSlot ?? (id && unit == null ? build.extra[id]?.slug : undefined) ?? slot?.stock?.slug ?? null
  const mounted = slot ? ([slot.stock, ...slot.options].find((p) => p && p.slug === current) ?? slot.stock) : null
  const stockIsOn = !!slot?.stock && mounted === slot.stock

  const list = useMemo(() => {
    if (!slot) return []
    // matches name and maker, ignoring accents and case
    const plain = (x: string) =>
      x
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
    const words = plain(q).split(/\s+/).filter(Boolean)
    const l = slot.options.filter((o) => o !== mounted && (!cls || o.class === cls) && words.every((w) => plain(`${o.name} ${o.maker ?? ''}`).includes(w)))
    if (sort === 'price') return [...l].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
    if (sort === 'stat') return l
    // best balance against the mounted part, then the main stat
    if (sort === 'gain') {
      const score = (p: PartView) => {
        const { up, down } = tally(p, mounted, defs)
        return up - down
      }
      return [...l].sort((a, b) => score(b) - score(a))
    }
    // stat column, best first, parts without it last
    const d = defs.find((x) => x.key === sort)
    const key = (p: PartView) => {
      const v = p.stats[sort] as number | undefined
      return v == null ? Infinity : d?.low ? v : -v
    }
    return [...l].sort((a, b) => key(a) - key(b))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defs follows slot (a new array each render)
  }, [slot, cls, sort, q, mounted])
  // the stock part leads when another is mounted, as the way back
  const rows = slot?.stock && !stockIsOn ? [slot.stock, ...list] : list
  const classes = useMemo(() => {
    const m = new Map<string, number>()
    for (const o of slot?.options ?? []) if (o.class) m.set(o.class, (m.get(o.class) ?? 0) + 1)
    return [...m]
  }, [slot])
  // bar scale, the best value among the stock part and the options
  const top = useMemo(() => {
    const best: Partial<Record<keyof PartStats, number>> = {}
    if (!slot) return best
    for (const d of defs) {
      const vals = [slot.stock, ...slot.options].map((p) => p?.stats[d.key]).filter((v): v is number => typeof v === 'number')
      best[d.key] = vals.length ? Math.max(...vals) : 0
    }
    return best
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defs follows slot (a new array each render)
  }, [slot])

  const close = () => ref.current?.close()
  const choose = (p: PartView) => {
    if (!id || !slot) return
    if (p.slug !== current) void choosePart(slug, { id, slot: buildSlot, unit }, p, slot.stock?.slug ?? null)
    close()
  }
  const pickButton = (p: PartView, icon?: boolean) => {
    const back = p === slot?.stock
    const label = back ? t('Remettre de série') : t('Monter {name} sur le vaisseau', { name: p.name })
    return (
      <button type="button" className={`upg-pick${icon ? ' upg-pick--icon' : ''}`} onClick={() => choose(p)} title={label} aria-label={label}>
        <Icon name={back ? 'i-undo' : 'i-swap'} size={13} />
        {icon ? null : back ? t('Remettre') : t('Équiper')}
      </button>
    )
  }

  return (
    <dialog ref={ref} className="upg" onClick={(e) => e.target === ref.current && close()} onClose={() => setId(null)} aria-label={t('Pièces compatibles')}>
      {slot ? (
        <div className="upg-box">
          <header className="upg-top">
            <div className="upg-top-row">
              <span className="upg-top-icon">
                <Icon name={TYPE_ICON[slot.type]} size={18} />
              </span>
              <div className="upg-top-text">
                <p className="eyebrow">
                  {unit != null && Array.isArray(held) ? t('Changer la pièce · emplacement {n}/{of}', { n: unit + 1, of: held.length }) : t('Changer la pièce')}
                </p>
                <h2>
                  {t(TYPE_LABEL[slot.type])}
                  {slot.stock?.size != null ? <span> · {t('taille {n}', { n: slot.stock.size })}</span> : null}
                </h2>
              </div>
              <span className="upg-count">{nb(slot.options.length, 'pièce compatible', 'pièces compatibles')}</span>
              <button type="button" className="upg-close" onClick={close} aria-label={t('Fermer')}>
                ×
              </button>
            </div>

            {/* the mounted part stays visible while the list scrolls, since every card is compared against it */}
            {mounted ? (
              <section className="upg-ref" aria-label={t('Pièce montée')}>
                <div className="upg-ref-who">
                  <span className="upg-ref-label">
                    <Icon name="i-check" size={12} />
                    {stockIsOn ? t('Montée · de série') : t('Montée')}
                  </span>
                  <PartHead p={mounted} type={slot.type} />
                </div>
                <dl className="upg-ref-stats">
                  {defs.map((d) =>
                    mounted.stats[d.key] != null ? (
                      <div key={d.key}>
                        <dt>{t(d.label)}</dt>
                        <dd>
                          {fmt(mounted.stats[d.key] as number, d)}
                          {d.unit ? <small> {d.unit}</small> : null}
                        </dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                {refOf(mounted, slot.type) ? <CompareToggle cref={refOf(mounted, slot.type)!} small icon /> : null}
              </section>
            ) : null}
          </header>

          <div className="upg-tools">
            <label className="upg-search">
              <Icon name="i-search" size={15} />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                  slot.type === 'mining' || slot.type === 'beam' || slot.type === 'module'
                    ? t('Chercher une {type} ou un fabricant…', { type: t(TYPE_LABEL[slot.type]).toLowerCase() })
                    : t('Chercher un {type} ou un fabricant…', { type: t(TYPE_LABEL[slot.type]).toLowerCase() })
                }
                aria-label={t('Chercher une pièce')}
              />
            </label>
            <Select
              size="sm"
              className="upg-sort"
              prefix={t('Trier par')}
              aria-label={t('Trier par')}
              value={sort as string}
              onChange={(v) => setSort(v as typeof sort)}
              options={[
                { value: 'stat', label: t(main?.label ?? 'Performance'), icon: 'i-chart' as const },
                ...defs.slice(1).map((d) => ({ value: d.key as string, label: t(d.label), icon: 'i-chart' as const })),
                ...(mounted ? [{ value: 'gain', label: t('Meilleur bilan'), icon: 'i-arrow-up' as const }] : []),
                { value: 'price', label: t('Prix'), icon: 'i-coins' as const },
              ]}
            />
            <div className="upg-view" role="group" aria-label={t('Affichage')}>
              {(['cards', 'table'] as const).map((v) => (
                <button key={v} type="button" className={view === v ? 'is-on' : ''} aria-pressed={view === v} onClick={() => pick(v)}>
                  {v === 'cards' ? t('Cartes') : t('Tableau')}
                </button>
              ))}
            </div>
          </div>
          {classes.length > 1 ? (
            <div className="upg-bar">
              <div className="sf-chips">
                <a href="#" className={cls ? '' : 'is-on'} onClick={(e) => (e.preventDefault(), setCls(null))}>
                  {t('Toutes')} <span>{slot.options.length}</span>
                </a>
                {classes.map(([c, n]) => (
                  <a
                    key={c}
                    href="#"
                    className={`sf-chip--tag${cls === c ? ' is-on' : ''}`}
                    style={{ '--tag': CLASS_STYLE[c]?.color }}
                    onClick={(e) => (e.preventDefault(), setCls(cls === c ? null : c))}
                  >
                    <Icon name={CLASS_STYLE[c]?.icon ?? 'i-chip'} size={13} />
                    {t(CLASS_STYLE[c]?.label ?? c)} <span>{n}</span>
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {view === 'table' && rows.length ? (
            <PartTable
              slot={slot}
              defs={defs}
              main={main}
              mounted={mounted}
              stockIsOn={stockIsOn}
              rows={rows}
              sort={sort}
              setSort={setSort}
              choose={choose}
              pickButton={pickButton}
            />
          ) : null}

          <PartCards
            view={view}
            slot={slot}
            defs={defs}
            top={top}
            mounted={mounted}
            rows={rows}
            open={open}
            setOpen={setOpen}
            choose={choose}
            pickButton={pickButton}
          />
          {!rows.length ? (
            <p className="upg-empty muted">{q.trim() ? t('Aucune pièce ne correspond à « {q} ».', { q: q.trim() }) : t('Aucune pièce de cette classe.')}</p>
          ) : null}

          {ship ? (
            <div className="upg-ship">
              <span className="muted">{t('Et le vaisseau lui-même :')}</span>
              <CartAdd item={ship} />
            </div>
          ) : null}
        </div>
      ) : id ? (
        <div className="upg-box">
          {slots ? <p className="muted">{t('Aucune pièce compatible.')}</p> : <Loader size="sm" label={t('Pièces compatibles…')} />}
        </div>
      ) : null}
    </dialog>
  )
}
