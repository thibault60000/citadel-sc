'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import Link from '@/components/link'
import { famKey, groupOf, shortLabel, type CompareFamily, type CompareOption } from '@/lib/compare/families'
import { autoProfile, profilesFor, score } from '@/lib/compare/score'
import { addCompare, clearCompare, compareHref, COMPARE_MAX, lotOf, removeCompare, useCompare } from '@/lib/compare/store'
import type { CompareItem, CompareRef, CompareShipPart } from '@/lib/compare/types'
import { CartAdd } from '@/components/cart-buttons'
import { CompareList } from '@/components/compare-list'
import { ComparePicker } from '@/components/compare-picker'
import { InlineConfirm } from '@/components/floating'
import { Block, LayoutBar, PageLayout } from '@/components/page-layout'
import { Icon } from '@/components/icon'
import { PartTier } from '@/components/part-tier'
import { Pic } from '@/components/pic'
import { useHref, useT } from '@/i18n/client'
import { Radar } from './radar'
import { COLORS, type StatGroup } from './shared'
import { HoldBlock, LoadoutBlock } from './ship-blocks'
import { StatsTable } from './stats-table'
import { PartCard, ScoreTip } from './tips'
import { Verdict } from './verdict'
import '@/styles/compare-panel.css'

// each kind of item has its own arrangement of the comparison
const COMPARE_LABEL: Record<CompareItem['kind'], string> = {
  ship: 'les comparaisons de vaisseaux',
  part: 'les comparaisons de composants',
  gear: 'les comparaisons d’équipement',
  mining: 'les comparaisons de matériel de minage',
}

export function ComparePanel({
  items,
  suggestions,
  catalogue,
  families,
}: {
  items: CompareItem[]
  suggestions: CompareOption[]
  catalogue: CompareOption[]
  families: CompareFamily[]
}) {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const tray = useCompare()
  const first = items[0]
  const profiles = profilesFor(first.kind, first.family)
  const [refKey, setRefKey] = useState(first.key)
  const [profileId, setProfileId] = useState(() => autoProfile(items, profiles).id)
  const [weights, setWeights] = useState<Record<string, number>>(() => autoProfile(items, profiles).weights)
  // the use follows the items until the player picks one
  const [picked, setPicked] = useState(false)
  // the stock part under the pointer, and where its card goes
  const [part, setPart] = useState<{ p: CompareShipPart; x: number; y: number } | null>(null)
  useEffect(() => {
    if (!part) return
    const off = () => setPart(null)
    window.addEventListener('scroll', off, { passive: true })
    return () => window.removeEventListener('scroll', off)
  }, [part])
  const showPart = (p: CompareShipPart, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    const below = r.bottom + 230 < window.innerHeight
    setPart({ p, x: Math.max(8, Math.min(r.left, window.innerWidth - 316)), y: below ? r.bottom + 6 : Math.max(8, r.top - 236) })
  }
  const [picking, setPicking] = useState(false)
  // the family list to add from, under the columns
  const [adding, setAdding] = useState(false)
  // another set on screen (a category opened from the picker) folds the picker away
  const shown = items.map((it) => it.key).join(',')
  const kinds = famKey(first)
  useEffect(() => setPicking(false), [shown])
  useEffect(() => {
    if (picked) return
    const p = autoProfile(items, profiles)
    setProfileId(p.id)
    setWeights(p.weights)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the items of the page, when they change
  }, [shown])
  useEffect(() => setAdding(false), [kinds])

  // the tray follows the page, so an opened link fills it
  useEffect(() => {
    for (const it of items) addCompare({ key: it.key, kind: it.kind, family: it.family, familyLabel: it.familyLabel, name: it.name, image: it.image })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the items of a link, once per set of keys
  }, [shown])

  const keys = items.map((i) => i.key)
  const go = (next: string[]) => router.replace(href(compareHref(next)), { scroll: false })
  const remove = (key: string) => {
    removeCompare(key)
    const next = keys.filter((k) => k !== key)
    if (next.length) go(next)
    else router.replace(href('/compare'))
  }
  const add = (r: CompareRef) => {
    const ref = { key: r.key, kind: r.kind, family: r.family, familyLabel: r.familyLabel, name: r.name, image: r.image }
    addCompare(ref)
    go([...keys.filter((k) => k !== r.key), r.key].slice(-COMPARE_MAX))
  }
  const reference = items.find((i) => i.key === refKey) ?? first

  const scores = useMemo(() => new Map(items.map((it) => [it.key, score(it, weights, items)])), [items, weights])
  const ranked = [...items].sort((a, b) => (scores.get(b.key) ?? -1) - (scores.get(a.key) ?? -1))
  const winner = ranked[0]
  const colorOf = (key: string) => COLORS[keys.indexOf(key) % COLORS.length]

  // every stat any item has, in the groups' order
  const groups = useMemo(() => {
    const out: StatGroup[] = []
    for (const it of items)
      for (const g of it.groups) {
        let og = out.find((x) => x.id === g.id)
        if (!og) out.push((og = { id: g.id, label: g.label, icon: g.icon, stats: [] }))
        for (const s of g.stats)
          if (!og.stats.some((x) => x.id === s.id)) og.stats.push({ id: s.id, label: s.label, unit: s.unit, better: s.better, glyph: s.glyph })
      }
    return out
  }, [items])
  const axes = groups.filter((g) => g.stats.some((s) => s.better)).map((g) => ({ id: g.id, label: g.label }))

  const profile = profiles.find((p) => p.id === profileId) ?? profiles[0]
  const weighted = groups.flatMap((g) => g.stats).filter((s) => s.better)
  const fam = famKey(first)
  // other categories in the comparator, each a comparison of its own
  const others = [...new Set(tray.map(famKey))].filter((f) => f !== fam)

  return (
    <PageLayout id={`compare-${first.kind}`} label={t(COMPARE_LABEL[first.kind])}>
      <div className="cmp" data-zone="body" style={{ '--cols': items.length }}>
        <div className="cmp-tools">
          <div className="cmp-tools-fams" aria-label={t('Catégories du comparateur')}>
            <span className="chip chip--violet is-on">
              {t(shortLabel(first.familyLabel))} · {items.length}
            </span>
            {others.map((f) => {
              const lot = lotOf(tray, f)
              return (
                <Link key={f} href={compareHref(lot.map((r) => r.key))} className="chip chip--link">
                  {t(shortLabel(lot[0].familyLabel))} · {lot.length}
                </Link>
              )
            })}
          </div>
          <button
            type="button"
            className="fab-more"
            aria-expanded={picking}
            onClick={() => {
              setPicking(!picking)
              setAdding(false)
            }}
          >
            {picking ? t('Fermer') : `+ ${t('Autre catégorie')}`}
          </button>
          <InlineConfirm
            label={t('Tout retirer')}
            question={items.length > 1 ? t('Retirer les {n} ?', { n: items.length }) : t('Retirer celui-ci ?')}
            yes={t('Retirer')}
            onConfirm={() => {
              clearCompare(fam)
              router.replace(href('/compare'))
            }}
          />
        </div>
        {picking ? (
          <div className="panel cmp-pick">
            <ComparePicker families={families} groups={[groupOf(first.kind, first.family)]} onGo={() => setPicking(false)} />
          </div>
        ) : null}

        <div className="cmp-heads">
          {items.map((it) => (
            <article key={it.key} className={`cmp-head${it.key === reference.key ? ' is-ref' : ''}`} style={{ '--c': colorOf(it.key) }}>
              <button type="button" className="cmp-x" onClick={() => remove(it.key)} aria-label={t('Retirer {name}', { name: it.name })} title={t('Retirer')}>
                ×
              </button>
              <Link href={it.href} className="cmp-head-pic">
                <Pic src={it.image} alt="" icon="i-swap" width={240} />
              </Link>
              <Link href={it.href} className="cmp-head-name">
                {it.name}
              </Link>
              {it.tier ? <PartTier size={it.tier.size} cls={it.tier.cls} grade={it.tier.grade} big /> : null}
              {it.sub ? <span className="cmp-head-sub">{t(it.sub)}</span> : null}
              <span className="cmp-head-score">
                <b>{scores.get(it.key) ?? '—'}</b>/100
                <ScoreTip it={it} weights={weights} profile={t(profile.label)} score={scores.get(it.key) ?? null} />
              </span>
              <div className="cmp-head-actions">
                <button
                  type="button"
                  className={`cmp-ref${it.key === reference.key ? ' is-on' : ''}`}
                  onClick={() => setRefKey(it.key)}
                  title={t('Les écarts sont calculés par rapport à cet élément')}
                >
                  <Icon name="i-target" size={13} />
                  {it.key === reference.key ? t('Référence') : t('Prendre en référence')}
                </button>
                {it.cart ? <CartAdd item={it.cart} /> : null}
              </div>
            </article>
          ))}
          {items.length < COMPARE_MAX ? (
            <button
              type="button"
              className={`cmp-add${adding ? ' is-on' : ''}`}
              aria-expanded={adding}
              onClick={() => {
                setAdding(!adding)
                setPicking(false)
              }}
            >
              <span className="cmp-add-plus" aria-hidden="true">
                {adding ? '×' : '+'}
              </span>
              <span className="cmp-add-title">{adding ? t('Fermer la liste') : t('Ajouter')}</span>
              <span className="cmp-add-fam">
                {t('{n} {family} à parcourir, avec filtres et recherche', { n: catalogue.length, family: t(shortLabel(first.familyLabel)).toLowerCase() })}
              </span>
            </button>
          ) : null}
        </div>
        {adding ? (
          <div className="panel cmp-pick cmp-adding">
            <div className="cpk-top">
              <b>{t('Ajouter : {family}', { family: t(shortLabel(first.familyLabel)) })}</b>
              <span className="muted">
                {items.length < COMPARE_MAX
                  ? COMPARE_MAX - items.length > 1
                    ? t('encore {n} places', { n: COMPARE_MAX - items.length })
                    : t('encore {n} place', { n: COMPARE_MAX - items.length })
                  : t('comparateur plein')}
              </span>
              <button type="button" className="cpk-back cmp-adding-x" onClick={() => setAdding(false)}>
                {t('Fermer')}
              </button>
            </div>
            <CompareList
              options={catalogue}
              chosen={keys}
              full={items.length >= COMPARE_MAX}
              label={t(first.familyLabel)}
              autoFocus
              onToggle={(o, on) => (on ? remove(o.key) : add(o))}
            />
          </div>
        ) : null}
        <LayoutBar />

        <Verdict
          items={items}
          ranked={ranked}
          winner={winner}
          scores={scores}
          weights={weights}
          setWeights={setWeights}
          profiles={profiles}
          profileId={profileId}
          setProfileId={setProfileId}
          profile={profile}
          setPicked={setPicked}
          weighted={weighted}
          colorOf={colorOf}
        />

        {/* where each one is strong or weak */}
        {axes.length >= 3 ? (
          <Block id="chart" label={t('Forces par catégorie')}>
            <section className="cmp-chart panel">
              <h2>
                <Icon name="i-grid" size={18} /> {t('Forces par catégorie')}
              </h2>
              <div className="cmp-chart-body">
                <Radar items={items} axes={axes} />
                <ul className="cmp-legend">
                  {items.map((it) => (
                    <li key={it.key} style={{ '--c': colorOf(it.key) }}>
                      <i />
                      {it.name}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </Block>
        ) : null}

        <StatsTable items={items} groups={groups} reference={reference} colorOf={colorOf} />

        {items.some((it) => it.ship?.hold.length) ? <HoldBlock items={items} colorOf={colorOf} /> : null}

        {items.some((it) => it.ship) ? <LoadoutBlock items={items} colorOf={colorOf} showPart={showPart} setPart={setPart} /> : null}

        {part ? <PartCard p={part.p} x={part.x} y={part.y} /> : null}

        {/* more to put next to them */}
        {suggestions.length ? (
          <Block id="suggest" label={t('À comparer aussi')}>
            <section className="cmp-suggest">
              <h2>{t('À comparer aussi')}</h2>
              <div className="cmp-suggest-list">
                {suggestions.map((r) => (
                  <button key={r.key} type="button" onClick={() => add(r)} disabled={items.length >= COMPARE_MAX}>
                    <span className="cmp-add-pic">
                      <Pic src={r.image} alt="" icon="i-swap" width={44} />
                    </span>
                    <span className="cmp-suggest-main">
                      <b>{r.name}</b>
                      {r.tier ? <PartTier size={r.tier.size} cls={r.tier.cls} grade={r.tier.grade} /> : null}
                      {r.sub ? <small>{t(r.sub)}</small> : null}
                    </span>
                    <Icon name="i-swap" size={13} />
                  </button>
                ))}
              </div>
            </section>
          </Block>
        ) : null}
      </div>
    </PageLayout>
  )
}

// an empty /compare: open what the comparator holds, or pick a category and items
export function CompareEmpty({ families }: { families: CompareFamily[] }) {
  const t = useT()
  const href = useHref()
  const tray = useCompare()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [pick, setPick] = useState(false)
  useEffect(() => setReady(true), [])
  // on arrival only: the previous choice opens, later picks stay here until « Comparer »
  useEffect(() => {
    if (!ready || pick) return
    if (!tray.length) return setPick(true)
    const last = famKey(tray[tray.length - 1])
    router.replace(href(compareHref(lotOf(tray, last).map((r) => r.key))))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- href is a new function each render, its language is fixed
  }, [ready, pick, tray, router])
  if (!pick) return <div className="cmp-loading panel" aria-busy="true" />
  return (
    <div className="cmp-empty panel">
      <div className="cmp-empty-head">
        <h2>{t('Que veux-tu comparer ?')}</h2>
      </div>
      <ComparePicker families={families} />
    </div>
  )
}
