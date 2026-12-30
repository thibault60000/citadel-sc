'use client'

import { useMemo, useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { useHydrated } from '@/lib/local-store'
import { clearOwnedArmors, setArmorOwned, setArmorsOwned, useOwnedArmors } from '@/lib/gear/owned-store'
import { nb } from '@/lib/ui'
import { ConfirmDialog } from './confirm-dialog'
import { Icon } from './icon'
import { Loader } from './loader'
import '@/styles/blueprint-owned.css'
import '@/styles/armor-owned.css'

// checkbox badge on armor GearCards (never inside <a>, sits as a sibling in .card-shell)
export function ArmorOwnedCheck({ slug, name }: { slug: string; name: string }) {
  const t = useT()
  const s = useOwnedArmors()
  const ready = useHydrated()
  const on = ready && s.owned.includes(slug)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={t('J’ai l’armure {name}', { name })}
      title={on ? t('Retirer de mes armures') : t('Marquer comme possédée')}
      className={`arm-check${on ? ' is-on' : ''}`}
      onClick={() => setArmorOwned(slug, !on)}
    >
      <span className="arm-check-box" aria-hidden="true">
        {on ? <Icon name="i-check" size={11} /> : null}
      </span>
      {on ? t('Je l’ai') : t('Je l’ai ?')}
    </button>
  )
}

// prominent toggle in the hero of /gear/[slug] for armor pieces
export function ArmorOwnedToggle({ slug }: { slug: string }) {
  const t = useT()
  const s = useOwnedArmors()
  const ready = useHydrated()
  const on = ready && s.owned.includes(slug)
  return (
    <button
      type="button"
      className={`shx-act${on ? ' arm-own-on' : ''}`}
      aria-pressed={on}
      onClick={() => setArmorOwned(slug, !on)}
      title={on ? t('Retirer cette pièce de mes armures') : t('Marquer cette pièce comme possédée')}
    >
      <Icon name={on ? 'i-check' : 'i-bookmark'} size={15} />
      {on ? t('Pièce possédée') : t('Marquer possédée')}
    </button>
  )
}

// compact collection bar on armor SetCards (/gear): tracks the set's base pieces (or all pieces) with 1-click toggle
export function ArmorSetCardOwned({ slugs, allSlugs }: { slugs: string[]; allSlugs: string[] }) {
  const t = useT()
  const s = useOwnedArmors()
  const ready = useHydrated()
  const target = slugs.length ? slugs : allSlugs
  const set = useMemo(() => new Set(ready ? s.owned : []), [ready, s.owned])
  const count = target.filter((x) => set.has(x)).length
  const totalOwned = allSlugs.filter((x) => set.has(x)).length
  const allOn = target.length > 0 && count === target.length
  const someOn = totalOwned > 0

  return (
    <div className={`arm-set-bar${allOn ? ' is-all' : someOn ? ' is-some' : ''}`}>
      <span className="arm-set-stat">
        <Icon name={allOn ? 'i-check' : 'i-helmet'} size={13} />
        {allOn
          ? t('Set possédé ({n}/{total})', { n: count, total: target.length })
          : totalOwned > count
            ? t('{n} possédées ({base}/{total} de base)', { n: totalOwned, base: count, total: target.length })
            : t('{n}/{total} possédées', { n: count, total: target.length })}
      </span>
      <button
        type="button"
        className="arm-set-btn"
        aria-pressed={allOn}
        onClick={() => setArmorsOwned(target, !allOn)}
        title={allOn ? t('Retirer les pièces de base de mes armures') : t('Marquer les pièces de base comme possédées')}
      >
        {allOn ? t('Retirer') : t('J’ai le set')}
      </button>
    </div>
  )
}

// hero collection status + bulk toggle on /gear/set/[slug]
export function ArmorSetHeroOwned({ slugs, baseSlugs }: { slugs: string[]; baseSlugs: string[] }) {
  const t = useT()
  const s = useOwnedArmors()
  const ready = useHydrated()
  const set = useMemo(() => new Set(ready ? s.owned : []), [ready, s.owned])
  const haveAll = slugs.filter((x) => set.has(x)).length
  const haveBase = baseSlugs.filter((x) => set.has(x)).length
  const baseComplete = baseSlugs.length > 0 && haveBase === baseSlugs.length
  const allComplete = slugs.length > 0 && haveAll === slugs.length

  return (
    <div className="arm-hero-own" role="group" aria-label={t('Suivi de collection')}>
      <span className={`arm-hero-stat${haveAll > 0 ? ' is-some' : ''}`}>
        <Icon name={allComplete || baseComplete ? 'i-check' : 'i-helmet'} size={14} />
        {t('{n} / {total} possédées', { n: haveAll, total: slugs.length })}
      </span>
      {baseSlugs.length > 0 && baseSlugs.length < slugs.length ? (
        <button
          type="button"
          className={`shx-act${baseComplete ? ' arm-own-on' : ''}`}
          aria-pressed={baseComplete}
          onClick={() => setArmorsOwned(baseSlugs, !baseComplete)}
        >
          <Icon name={baseComplete ? 'i-check' : 'i-bookmark'} size={15} />
          {baseComplete ? t('Set standard possédé') : t('Marquer le set standard')}
        </button>
      ) : null}
      <button
        type="button"
        className={`shx-act${allComplete ? ' arm-own-on' : ''}`}
        aria-pressed={allComplete}
        onClick={() => setArmorsOwned(slugs, !allComplete)}
      >
        <Icon name={allComplete ? 'i-check' : 'i-bookmark'} size={15} />
        {allComplete ? t('Tout possédé') : t('Marquer tout le set')}
      </button>
    </div>
  )
}

// per-colorway toggle inside <summary> on /gear/set/[slug]
export function ArmorRowOwned({ slugs, label }: { slugs: string[]; label: string }) {
  const t = useT()
  const s = useOwnedArmors()
  const ready = useHydrated()
  const set = useMemo(() => new Set(ready ? s.owned : []), [ready, s.owned])
  const count = slugs.filter((x) => set.has(x)).length
  const allOn = slugs.length > 0 && count === slugs.length

  return (
    <button
      type="button"
      className={`arm-row-own${allOn ? ' is-all' : count > 0 ? ' is-some' : ''}`}
      aria-pressed={allOn}
      aria-label={t('Marquer le coloris {label} comme possédé', { label })}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setArmorsOwned(slugs, !allOn)
      }}
    >
      <Icon name={allOn ? 'i-check' : 'i-bookmark'} size={12} />
      <span>
        {count}/{slugs.length} · {allOn ? t('Complet') : t('Tout cocher')}
      </span>
    </button>
  )
}

// tabs at the top of /gear (All armors / My armors)
export function ArmorOwnedTabs({ mine, all, mineHref, allHref }: { mine: boolean; all: number; mineHref: string; allHref: string }) {
  const t = useT()
  const s = useOwnedArmors()
  const ready = useHydrated()
  return (
    <nav className="bp-tabs" aria-label={t('Armures affichées')}>
      <Link href={allHref} className={`bp-tab${mine ? '' : ' is-on'}`} aria-current={mine ? undefined : 'page'}>
        <Icon name="i-grid" size={15} /> {t('Toutes les armures')}
        <span className="bp-tab-n">{all}</span>
      </Link>
      <Link href={mineHref} className={`bp-tab${mine ? ' is-on' : ''}`} aria-current={mine ? 'page' : undefined}>
        <Icon name="i-check" size={15} /> {t('Mes armures')}
        <span className="bp-tab-n">{ready ? s.owned.length : '…'}</span>
      </Link>
    </nav>
  )
}

export interface OwnedArmorItem {
  slug: string
  name: string
  family: string
  setSlug: string | null
  pieceLabel: string
  variant: string | null
  weightLabel: string | null
}

export interface OwnedArmorSet {
  slug: string
  family: string
  totalPieces: number
  baseSlugs: string[]
  allSlugs: string[]
}

export function MyArmors({ items, sets, total, filtered }: { items: OwnedArmorItem[]; sets: OwnedArmorSet[]; total: number; filtered: boolean }) {
  const t = useT()
  const ready = useHydrated()
  const s = useOwnedArmors()
  const [mode, setMode] = useState<'sets' | 'pieces'>('sets')
  const [sure, setSure] = useState(false)

  const have = useMemo(() => new Set(s.owned), [s.owned])
  const ownedItems = useMemo(() => items.filter((i) => have.has(i.slug)), [items, have])
  const itemsBySet = useMemo(() => {
    const map = new Map<string, OwnedArmorItem[]>()
    for (const it of ownedItems) {
      if (!it.setSlug) continue
      const arr = map.get(it.setSlug) ?? []
      arr.push(it)
      map.set(it.setSlug, arr)
    }
    return map
  }, [ownedItems])
  const ownedSets = useMemo(() => sets.filter((st) => (itemsBySet.get(st.slug)?.length ?? 0) > 0), [sets, itemsBySet])

  if (!ready) {
    return (
      <div className="bpm-loading" aria-busy="true">
        <Loader size="lg" label={t('Ouverture de tes armures…')} />
      </div>
    )
  }

  const share = total ? (have.size / total) * 100 : 0
  const pct = share && share < 10 ? Math.round(share * 10) / 10 : Math.round(share)

  return (
    <div className="bpm">
      <section className="panel bpm-sum" aria-label={t('Ma collection')}>
        <div className="arm-my-head">
          <div className="bpm-sum-head">
            <b>{nb(have.size, 'pièce d’armure possédée', 'pièces d’armure possédées')}</b>
            <span className="muted">
              {t('sur {n}', { n: total })} · {pct.toLocaleString(document.documentElement.lang || undefined)} %
            </span>
          </div>
          {ownedItems.length > 0 ? (
            <div className="arm-my-modes" role="tablist" aria-label={t('Affichage')}>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'sets'}
                className={mode === 'sets' ? 'is-on' : undefined}
                onClick={() => setMode('sets')}
              >
                {t('Par set')} <em>{ownedSets.length}</em>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'pieces'}
                className={mode === 'pieces' ? 'is-on' : undefined}
                onClick={() => setMode('pieces')}
              >
                {t('Toutes les pièces')} <em>{ownedItems.length}</em>
              </button>
            </div>
          ) : null}
        </div>
        <div className="bpm-bar" style={{ '--r': pct / 100 }} aria-hidden="true" />
      </section>

      {ownedItems.length ? (
        <>
          {filtered ? <p className="muted">{nb(ownedItems.length, 'pièce possédée parmi ces filtres', 'pièces possédées parmi ces filtres')}</p> : null}
          {mode === 'sets' ? (
            <div className="bpm">
              {ownedSets.map((st) => {
                const mine = itemsBySet.get(st.slug) ?? []
                return (
                  <section key={st.slug} className="panel arm-my-set">
                    <div className="arm-my-set-hd">
                      <h3>
                        <Link href={`/gear/set/${st.slug}`}>{st.family}</Link>
                      </h3>
                      <span className="muted">{t('{n} / {total} possédées', { n: mine.length, total: st.allSlugs.length })}</span>
                    </div>
                    <div className="arm-my-pieces">
                      {mine.map((it) => (
                        <span key={it.slug} className="arm-my-piece">
                          <Link href={`/gear/${it.slug}`}>
                            <b>{it.pieceLabel}</b>
                            {it.variant ? <small> · {it.variant}</small> : null}
                          </Link>
                          <button
                            type="button"
                            className="arm-my-piece-x"
                            aria-label={t('Retirer {name}', { name: it.name })}
                            title={t('Retirer de mes armures')}
                            onClick={() => setArmorOwned(it.slug, false)}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>
          ) : (
            <div className="arm-my-pieces">
              {ownedItems.map((it) => (
                <span key={it.slug} className="arm-my-piece">
                  <Link href={`/gear/${it.slug}`}>
                    <b>{it.name}</b>
                    <small> · {it.pieceLabel}</small>
                  </Link>
                  <button
                    type="button"
                    className="arm-my-piece-x"
                    aria-label={t('Retirer {name}', { name: it.name })}
                    title={t('Retirer de mes armures')}
                    onClick={() => setArmorOwned(it.slug, false)}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="panel bpm-empty">
          <Icon name="i-helmet" size={22} />
          <p>
            {filtered
              ? t('Aucune de tes armures possédées ne correspond à ces filtres.')
              : t(
                  'Pas encore d’armure cochée ici. Coche « Je l’ai ? » sur une pièce ou « J’ai le set » sur un set dans l’onglet « Toutes les armures » pour suivre ta collection.',
                )}
          </p>
          <Link href="/gear" className="btn btn--ghost">
            {t('Voir toutes les armures')} →
          </Link>
        </div>
      )}

      {s.owned.length ? (
        <div className="bpm-foot">
          <button type="button" className="btn btn--ghost" onClick={() => setSure(true)}>
            <Icon name="i-trash" size={13} /> {t('Vider ma liste d’armures')}
          </button>
        </div>
      ) : null}

      <ConfirmDialog
        open={sure}
        title={t('Vider ma liste d’armures ?')}
        text={t('Toutes les pièces et sets d’armure cochés seront retirés de ta collection.')}
        yes={t('Oui, tout retirer')}
        onYes={() => {
          clearOwnedArmors()
          setSure(false)
        }}
        onClose={() => setSure(false)}
      />
    </div>
  )
}
