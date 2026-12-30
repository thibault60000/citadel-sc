import { SearchInput } from './search-input'
import Link from '@/components/link'
import type { CSSProperties, ReactNode } from 'react'
import { Icon, type IconName } from './icon'
import { SizeBars } from './tags'
import { ViewSwitch } from './view-switch'
import { localePath } from '@/i18n/config'
import { currentLang, t } from '@/i18n/runtime'

// listing filters as on the ships page; active ones are listed below, with the cards / lines switch

// a glyph or size bars in the chip's colour, which also tints the selection (as the ship roles)
export interface ChipLook {
  icon?: IconName
  color?: string
  bars?: number
}

interface FilterChip {
  id: string
  label: ReactNode
  href: string
  on?: boolean
  // results the chip leads to with the rest of the selection (see lib/filters/facets)
  n?: number
  look?: ChipLook
}

// dimmed and inert when it would lead nowhere; an active chip stays a link to switch it off
export function FilterLink({
  href,
  on,
  n,
  className,
  style,
  look,
  children,
}: {
  href: string
  on?: boolean
  n?: number
  className?: string
  style?: CSSProperties
  look?: ChipLook
  children: ReactNode
}) {
  const cls = [className, look?.color && 'sf-chip--tag', on && 'is-on', n === 0 && 'is-empty'].filter(Boolean).join(' ') || undefined
  if (look?.color) style = { ...style, '--tag': look.color }
  const body = (
    <>
      {look?.bars ? <SizeBars n={look.bars} /> : look?.icon ? <Icon name={look.icon} size={13} /> : null}
      {children}
      {n != null ? <span>{n}</span> : null}
    </>
  )
  return n === 0 && !on ? (
    <a className={cls} style={style} aria-disabled="true" title={t('Aucun résultat avec les autres filtres')}>
      {body}
    </a>
  ) : (
    <Link href={href} className={cls} style={style}>
      {body}
    </Link>
  )
}

interface FilterGroup {
  title: string
  icon?: IconName
  chips: FilterChip[]
  // a scrolling box for many chips (makers, materials)
  long?: boolean
}

export function FilterPanel({
  action,
  keep,
  q,
  placeholder,
  label,
  groups,
  active,
}: {
  action: string
  // params the search form carries along, the search itself excluded
  keep: Record<string, string | undefined>
  q?: string
  placeholder: string
  label: string
  groups: FilterGroup[]
  active: number
  // passed by some pages, never shown in the panel
  note?: ReactNode
}) {
  return (
    <div className="sf">
      <form className="sf-search" action={localePath(currentLang(), action)}>
        {Object.entries(keep).map(([k, v]) => (v && k !== 'q' ? <input key={k} type="hidden" name={k} value={v} /> : null))}
        <Icon name="i-search" size={16} />
        <SearchInput name="q" defaultValue={q} placeholder={placeholder} aria-label={label} />
      </form>

      <details className="sf-panel">
        <summary>
          <Icon name="i-filter" size={16} />
          {t('Filtres')}
          {active ? <span className="sf-count">{active}</span> : null}
        </summary>
        <div className="sf-body">
          {/* a chip that would lead nowhere along the other filters is dimmed; a group with no chip at all is left out */}
          {groups
            .filter((g) => g.chips.length)
            .map((g) => (
              <div key={g.title} className="sf-group">
                <p className="sf-title">
                  {g.icon ? <Icon name={g.icon} size={13} /> : null}
                  {g.title}
                </p>
                <div className={`sf-chips${g.long ? ' sf-chips--makers' : ''}`}>
                  {g.chips.map((c) => (
                    <FilterLink key={c.id} href={c.href} on={c.on} n={c.n} look={c.look}>
                      {c.on && !c.look ? <Icon name="i-check" size={13} /> : null}
                      {c.label}
                    </FilterLink>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </details>
    </div>
  )
}

export function ActiveFilters({
  count,
  active,
  clear,
  compact,
  three,
  noView,
  tools,
}: {
  count: string
  active: { label: string; href: string }[]
  clear: string
  compact?: boolean
  three?: boolean
  // cards only, no view switch
  noView?: boolean
  // extra controls before the view switch (the route sort)
  tools?: ReactNode
}) {
  return (
    <div className="sf-active">
      <span className="muted">{count}</span>
      {active.map((a) => (
        <Link key={a.label} href={a.href} className="sf-pill">
          {a.label} <span aria-hidden="true">×</span>
        </Link>
      ))}
      {active.length > 1 ? (
        <Link href={clear} className="sf-clear">
          {t('Tout effacer')}
        </Link>
      ) : null}
      {noView && !tools ? null : (
        <span className="sf-right">
          {tools}
          {noView ? null : <ViewSwitch compact={compact} three={three} />}
        </span>
      )}
    </div>
  )
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  return (
    <nav className="pager" aria-label={t('Pages')}>
      {page > 1 ? (
        <Link className="btn btn--ghost" href={href(page - 1)}>
          ← {t('Précédent')}
        </Link>
      ) : null}
      <span className="chip" style={{ alignSelf: 'center' }}>
        {page} / {pages}
      </span>
      {page < pages ? (
        <Link className="btn btn--ghost" href={href(page + 1)}>
          {t('Suivant')} →
        </Link>
      ) : null}
    </nav>
  )
}
