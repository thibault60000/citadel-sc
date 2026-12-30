'use client'

import Link from '@/components/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { famKey, groupOf, groupsForPath, refHref, shortLabel, type CompareFamily, type CompareLot } from '@/lib/compare/families'
import { addCompare, clearCompare, compareHref, COMPARE_MAX, lotOf, removeCompare, setCompareScope, useCompare, useCompareScope } from '@/lib/compare/store'
import type { CompareRef } from '@/lib/compare/types'
import { ComparePicker } from './compare-picker'
import { Fab, FabHead, InlineConfirm, useFabOpen } from './floating'
import { Icon } from './icon'
import { Pic } from './pic'
import { useT } from '@/i18n/client'
import { stripLang } from '@/i18n/config'

// `icon` keeps only the glyph, for table rows; the big one (not `small`) is the page's own item
// and opens the floating comparator on its family
export function CompareToggle({ cref, small, icon }: { cref: CompareRef; small?: boolean; icon?: boolean }) {
  const t = useT()
  const refs = useCompare()
  const inside = refs.some((r) => r.key === cref.key)
  const fam = famKey(cref)
  const lot = lotOf(refs, fam)
  const cls = `cmp-toggle${small ? ' cmp-toggle--small' : ''}${icon ? ' cmp-toggle--icon' : ''}`
  useEffect(() => {
    if (small) return
    setCompareScope({ focus: fam, current: cref.key })
    return () => setCompareScope(null)
  }, [small, fam, cref.key])
  // on cards and rows the button shows pressed; pressing again takes the item out
  if (inside && small)
    return (
      <button
        type="button"
        className={`${cls} is-on`}
        aria-pressed="true"
        onClick={() => removeCompare(cref.key)}
        title={t('Retirer du comparateur')}
        aria-label={icon ? t('Comparer {name}', { name: cref.name }) : undefined}
      >
        <Icon name="i-check" size={14} />
        {icon ? null : t('Comparer')}
      </button>
    )
  if (inside)
    return (
      <span className={`${cls} is-in`}>
        <Link href={compareHref(lot.map((r) => r.key))} title={t('Ouvrir le comparateur')}>
          <Icon name="i-check" size={14} />
          {icon ? null : (
            <>
              {t('Comparé')}
              {lot.length > 1 ? ` · ${lot.length}` : ''}
            </>
          )}
        </Link>
        <button type="button" onClick={() => removeCompare(cref.key)} aria-label={t('Retirer du comparateur')} title={t('Retirer du comparateur')}>
          ×
        </button>
      </span>
    )
  return (
    <button
      type="button"
      className={cls}
      onClick={() => addCompare(cref)}
      title={t('Comparer avec d’autres {family}', { family: t(cref.familyLabel).toLowerCase() })}
      aria-label={icon ? t('Comparer {name}', { name: cref.name }) : undefined}
    >
      <Icon name="i-swap" size={14} />
      {icon ? null : t('Comparer')}
    </button>
  )
}

// the compare button sits over the card, beside its link rather than inside it
// shell: the positioned wrapper without a button, for a card that sets its own
export function CompareCard({ cref, shell, children }: { cref: CompareRef | null; shell?: boolean; children: React.ReactNode }) {
  if (!cref) return shell ? <div className="card-shell">{children}</div> : <>{children}</>
  return (
    <div className="card-shell">
      {children}
      <span className="card-cmp">
        <CompareToggle cref={cref} small />
      </span>
    </div>
  )
}

// compare what a station sells, in the page and in the floating comparator
export function StationCompare({ lots, place, families }: { lots: CompareLot[]; place: string; families: CompareFamily[] }) {
  useEffect(() => {
    setCompareScope({ lots, place })
    return () => setCompareScope(null)
  }, [lots, place])
  return (
    <div className="panel cmp-station">
      <ComparePicker families={families} lots={lots} place={place} />
    </div>
  )
}

// floating above the cart: the comparison for the page on screen, or a picker to start one
export function CompareFab({ families }: { families: CompareFamily[] }) {
  const t = useT()
  const refs = useCompare()
  const scope = useCompareScope()
  // /en/compare -> /compare
  const path = stripLang(usePathname())
  const open = useFabOpen('cmp')
  const [tab, setTab] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)

  const groups = groupsForPath(path)
  const fits = (r: CompareRef) =>
    scope.lots ? scope.lots.some((l) => l.family.id === famKey(r)) : !groups.length || groups.includes(groupOf(r.kind, r.family))
  // families in the comparator, the page's own first, then the latest added
  const recent = [...new Set([...refs].reverse().map(famKey))]
  const own = recent.filter((f) => fits(refs.find((r) => famKey(r) === f)!))
  if (scope.focus && own.includes(scope.focus)) own.unshift(...own.splice(own.indexOf(scope.focus), 1))
  const elsewhere = recent.filter((f) => !own.includes(f))
  const active = tab && recent.includes(tab) ? tab : (own[0] ?? null)
  const lot = active ? lotOf(refs, active) : []
  // today's names (an item saved long ago keeps its old label)
  const nameOf = (f: string) => t(families.find((x) => x.id === f)?.label ?? lotOf(refs, f)[0]?.familyLabel ?? '')
  const label = active ? nameOf(active) : ''
  const tabs = [...own, ...elsewhere]
  // the picker is kept while the panel is open, so the first items can go in one after the other
  useEffect(() => {
    if (!open) setPicking(false)
    else if (!active) setPicking(true)
  }, [open, active])
  // a new page starts on its own family
  useEffect(() => setTab(null), [path])

  if (path === '/compare') return null
  const start = picking && active ? active : (scope.focus ?? null)

  return (
    <Fab
      id="cmp"
      tone="violet"
      icon="i-swap"
      count={lot.length}
      label={t('Comparateur')}
      value={lot.length > 1 ? `${lot.length} ${shortLabel(label).toLowerCase()}` : t('1 élément')}
      title={lot.length ? t('Comparateur : {n} {what}', { n: lot.length, what: shortLabel(label).toLowerCase() }) : t('Comparer')}
      name={t('Comparateur')}
    >
      {picking || !active ? (
        <>
          <FabHead
            icon="i-swap"
            title={t('Comparateur')}
            sub={scope.place ? t('Ce qui est en vente à {place}', { place: scope.place }) : t('Choisis quoi comparer')}
            onBack={active ? () => setPicking(false) : undefined}
          />
          <div className="fab-body">
            <ComparePicker key={path} families={families} lots={scope.lots} place={scope.place} groups={groups} start={start} current={scope.current} />
            {!active && elsewhere.length ? (
              <p className="fab-also">
                {t('Déjà choisis :')}{' '}
                {elsewhere.map((f) => {
                  const l = lotOf(refs, f)
                  return (
                    <button
                      key={f}
                      type="button"
                      className="chip chip--link"
                      onClick={() => {
                        setTab(f)
                        setPicking(false)
                      }}
                    >
                      {l.length} · {shortLabel(nameOf(f)).toLowerCase()}
                    </button>
                  )
                })}
              </p>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <FabHead icon="i-swap" title={t('Comparateur')} sub={t('{label} · {n} sur {max}', { label, n: lot.length, max: COMPARE_MAX })} />
          {tabs.length > 1 ? (
            <div className="fab-tabs" role="tablist" aria-label={t('Catégories choisies')}>
              {tabs.map((f) => {
                const l = lotOf(refs, f)
                return (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={f === active}
                    className={`${f === active ? 'is-on' : ''}${own.includes(f) ? '' : ' is-far'}`}
                    onClick={() => setTab(f)}
                  >
                    {shortLabel(nameOf(f))} <em>{l.length}</em>
                  </button>
                )
              })}
            </div>
          ) : null}
          <ul className="fab-list">
            {lot.map((r) => {
              const href = refHref(r)
              const body = (
                <>
                  <b>{r.name}</b>
                  <span>{shortLabel(label)}</span>
                </>
              )
              return (
                <li key={r.key} className="fab-row">
                  <span className="fab-row-pic">
                    <Pic src={r.image} alt="" icon="i-swap" width={52} />
                  </span>
                  {href ? (
                    <Link href={href} className="fab-row-main">
                      {body}
                    </Link>
                  ) : (
                    <span className="fab-row-main">{body}</span>
                  )}
                  <button
                    type="button"
                    className="fab-row-x"
                    onClick={() => removeCompare(r.key)}
                    aria-label={t('Retirer {name}', { name: r.name })}
                    title={t('Retirer du comparateur')}
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="fab-foot">
            {lot.length >= 2 ? (
              <Link href={compareHref(lot.map((r) => r.key))} className="fab-go">
                <Icon name="i-swap" size={16} />
                {t('Comparer ({n})', { n: lot.length })}
              </Link>
            ) : (
              <span className="fab-need">{t('Encore un élément pour comparer')}</span>
            )}
            {lot.length < COMPARE_MAX ? (
              <button type="button" className="fab-more" onClick={() => setPicking(true)}>
                {t('+ Ajouter')}
              </button>
            ) : null}
            <InlineConfirm
              label={t('Tout retirer')}
              question={lot.length > 1 ? t('Retirer les {n} ?', { n: lot.length }) : t('Retirer celui-ci ?')}
              yes={t('Retirer')}
              onConfirm={() => {
                clearCompare(active)
                setTab(null)
              }}
            />
          </div>
        </>
      )}
    </Fab>
  )
}
