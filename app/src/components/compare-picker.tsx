'use client'

import { currentLang } from '@/i18n/runtime'
import Link from '@/components/link'
import { useEffect, useMemo, useState } from 'react'
import { useT } from '@/i18n/client'
import { COMPARE_GROUPS, shortLabel, type CompareFamily, type CompareGroupId, type CompareLot, type CompareOption } from '@/lib/compare/families'
import { addCompare, compareHref, lotOf, removeCompare, useCompare } from '@/lib/compare/store'
import { CompareList } from './compare-list'
import { Loader } from './loader'
import { Icon } from './icon'
import { nb } from '@/lib/ui'

// a category first, then the items; a station narrows it to what it sells

// the colour of the section a group leads to (design/HANGAR.md rule 2): ships B blue, the rest C Équipement violet
const GROUP_TONE: Record<CompareGroupId, 'blue' | 'violet'> = { ships: 'blue', weapons: 'violet', armor: 'violet', parts: 'violet', mining: 'violet' }

// each family is fetched once per visit
const cache = new Map<string, Promise<CompareOption[]>>()
function load(id: string) {
  let p = cache.get(id)
  if (!p) {
    p = fetch(`/api/${currentLang()}/compare/${encodeURIComponent(id)}`)
      .then((r) => {
        if (r.ok) return r.json() as Promise<CompareOption[]>
        // a passing refusal (429, 500) is not cached: the next opening asks again
        cache.delete(id)
        return []
      })
      .catch(() => {
        cache.delete(id)
        return []
      })
    cache.set(id, p)
  }
  return p
}

export function ComparePicker({
  families,
  lots,
  place,
  groups = [],
  start = null,
  current,
  onGo,
}: {
  families: CompareFamily[]
  lots?: CompareLot[]
  place?: string
  // groups of the page on screen, shown first
  groups?: CompareGroupId[]
  start?: string | null
  // first in its family
  current?: string
  // called when the comparison opens, so a panel holding the picker can close
  onGo?: () => void
}) {
  const t = useT()
  const refs = useCompare()
  const [fam, setFam] = useState<string | null>(start)
  const [here, setHere] = useState(Boolean(lots?.length))
  const [list, setList] = useState<{ id: string; items: CompareOption[] } | null>(null)
  const local = here && lots ? lots.find((l) => l.family.id === fam) : undefined

  useEffect(() => {
    if (!fam) return
    let live = true
    load(fam).then((items) => (live ? setList({ id: fam, items }) : null))
    return () => {
      live = false
    }
  }, [fam])

  // for a station only what it sells, cheapest first; elsewhere the page's own item first
  const options = useMemo((): (CompareOption & { price?: number })[] | null => {
    if (!fam || list?.id !== fam) return null
    const prices = local?.prices
    if (prices)
      return list.items
        .filter((o) => o.key in prices)
        .map((o) => ({ ...o, price: prices[o.key] }))
        .sort((a, b) => a.price - b.price)
    const own = list.items.find((o) => o.key === current)
    return own ? [own, ...list.items.filter((o) => o !== own)] : list.items
  }, [fam, list, local, current])
  const family = local?.family ?? families.find((f) => f.id === fam) ?? null

  const switcher = lots?.length ? (
    <div className="cpk-scope" role="group" aria-label={t('Où chercher')}>
      <button type="button" className={here ? 'is-on' : ''} aria-pressed={here} onClick={() => setHere(true)}>
        <Icon name="i-pin" size={13} /> {place ? t('À {place}', { place }) : t('À cette station')}
      </button>
      <button type="button" className={here ? '' : 'is-on'} aria-pressed={!here} onClick={() => setHere(false)}>
        <Icon name="i-grid" size={13} /> {t('Tout le catalogue')}
      </button>
    </div>
  ) : null

  if (!fam || !family) {
    const fams = here && lots ? lots.map((l) => l.family) : families
    const order = [...groups, ...COMPARE_GROUPS.map((g) => g.id).filter((g) => !groups.includes(g))]
    const sections = order.map((id) => ({ g: COMPARE_GROUPS.find((x) => x.id === id)!, fams: fams.filter((f) => f.group === id) })).filter((s) => s.fams.length)
    return (
      <div className="cpk">
        {switcher}
        {here && lots ? <p className="cpk-hint">{t('Ce qui est en vente ici, par catégorie :')}</p> : null}
        {sections.map(({ g, fams: list }) => (
          <div key={g.id} className="cpk-group" style={{ '--tint': `var(--${GROUP_TONE[g.id]})` }}>
            <p className="cpk-group-title">
              <i aria-hidden="true" />
              {t(g.label)}
            </p>
            <div className="cpk-fams">
              {list.map((f) => {
                const n = lotOf(refs, f.id).length
                return (
                  <button key={f.id} type="button" className={`cpk-fam${n ? ' is-in' : ''}`} onClick={() => setFam(f.id)}>
                    <span>{t(shortLabel(f.label))}</span>
                    <em>{n ? nb(n, 'choisi') : f.count}</em>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    )
  }

  const lot = lotOf(refs, family.id)
  return (
    <div className="cpk">
      <div className="cpk-top">
        <button type="button" className="cpk-back" onClick={() => setFam(null)}>
          <Icon name="i-chevron" size={14} /> {t('Catégories')}
        </button>
        <b>{t(family.label)}</b>
        {local ? <span className="muted">{place ? t('à {place}', { place }) : t('ici')}</span> : null}
      </div>
      {options == null ? (
        <div className="cpk-wait" aria-busy="true">
          <Loader size="sm" />
        </div>
      ) : (
        <CompareList
          key={family.id}
          options={options}
          chosen={lot.map((r) => r.key)}
          current={current}
          label={t(family.label)}
          onToggle={(o, on) =>
            on ? removeCompare(o.key) : addCompare({ key: o.key, kind: o.kind, family: o.family, familyLabel: o.familyLabel, name: o.name, image: o.image })
          }
        />
      )}
      <div className="cpk-foot">
        {lot.length >= 2 ? (
          <Link href={compareHref(lot.map((r) => r.key))} className="fab-go" onClick={onGo}>
            <Icon name="i-swap" size={16} />
            {t('Comparer ({n})', { n: lot.length })}
          </Link>
        ) : (
          <span className="muted">{lot.length ? t('Encore un élément pour comparer') : t('Choisis au moins deux éléments')}</span>
        )}
      </div>
    </div>
  )
}
