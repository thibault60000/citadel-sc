import type { CSSProperties, ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { Pic } from '@/components/pic'
import { t } from '@/i18n/runtime'
import '@/styles/sheet-hero.css'

// item sheet header (weapon, armour, component, mining gear, Wikelo item) in the ship sheet's look
// the picture fills the right and melts into the page; key figures follow in <ItemGlance>

export interface HeroPrice {
  label: ReactNode
  value: ReactNode
  unit?: string
  // small control beside the figure (the price chart)
  extra?: ReactNode
  title?: string
}

// shrinks sooner than the ship sheet's, since item names run long without spaces
const titleSize = (name: string) => (name.length > 20 ? 'is-longer' : name.length > 9 ? 'is-long' : undefined)

// facts joined by a dot, first letter capitalised
export const metaLine = (parts: (string | null | undefined | false)[]) => {
  const line = parts.filter(Boolean).join(' · ')
  return line.charAt(0).toUpperCase() + line.slice(1)
}

export function ItemHero({
  edge = 'var(--violet)',
  image,
  alt,
  icon,
  art,
  focus,
  plate,
  maker,
  title,
  sub,
  meta,
  prices,
  actions,
  fine,
  children,
}: {
  // the sheet's section colour (design/HANGAR.md, rule 2)
  edge?: string
  image?: string | null
  alt: string
  icon?: IconName
  // drawn when the picture is missing
  art?: ReactNode
  // object-position; a portrait keeps its top
  focus?: string
  plate?: ReactNode
  maker?: ReactNode
  title: string
  // second name under the title (English or full name)
  sub?: ReactNode
  meta?: ReactNode
  prices?: HeroPrice[]
  actions?: ReactNode
  fine?: ReactNode
  children?: ReactNode
}) {
  const style: CSSProperties = { '--shx-edge': edge, ...(focus ? { '--shx-focus': focus } : {}) }
  return (
    <section className="shx shx--item" style={style} aria-labelledby="item-title">
      <div className={`shx-img${image ? '' : ' shx-img--art'}`}>{image || !art ? <Pic src={image} alt={alt} icon={icon} eager /> : art}</div>
      <div className="shx-body">
        {plate || maker ? (
          <p className="shx-maker">
            {plate ? <span className="shx-career">{plate}</span> : null}
            {maker ? <span>{maker}</span> : null}
          </p>
        ) : null}
        <h1 id="item-title" className={titleSize(title)}>
          {title}
        </h1>
        {sub ? <p className="shx-sub">{sub}</p> : null}
        {meta ? <p className="shx-meta">{meta}</p> : null}
        {prices?.length ? (
          <dl className="shx-prices">
            {prices.map((p, i) => (
              <div key={i} title={p.title}>
                <dt>{p.label}</dt>
                <dd>
                  <b>{p.value}</b>
                  {p.unit ? <small> {p.unit}</small> : null}
                  {p.extra}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {children}
        {actions ? <div className="shx-acts">{actions}</div> : null}
        {fine ? <div className="shx-fine">{fine}</div> : null}
      </div>
    </section>
  )
}

export interface GlanceTile {
  key: string
  label: string
  icon?: IconName
  value: ReactNode
  unit?: string
  detail?: ReactNode
  // words or a range, in a smaller font so it holds on a phone
  text?: boolean
  tone?: 'red' | 'amber' | 'green' | 'blue' | 'violet'
}

// big numbers on plates joined by a 2 px seam, like the ship's « En un coup d'œil »
export function ItemGlance({ tiles, title = t('En un coup d’œil') }: { tiles: GlanceTile[]; title?: string }) {
  if (!tiles.length) return null
  const n = tiles.length
  return (
    <section className="panel glance glance--item" aria-labelledby="item-glance-title">
      <div className="glance-head">
        <h2 id="item-glance-title">{title}</h2>
      </div>
      {/* one row up to five plates, then rows of three or four that leave no hole */}
      <ul className="glance-grid" style={{ '--n': n <= 5 ? n : n % 3 === 0 ? 3 : 4, '--nw': Math.min(6, n) }}>
        {tiles.map((x) => (
          <li key={x.key} className={`gl${x.text ? ' gl--text' : ''}${x.tone ? ` gl--${x.tone}` : ''}`}>
            <p className="gl-label">
              {x.icon ? <Icon name={x.icon} size={16} /> : null}
              {x.label}
            </p>
            <p className="gl-value">
              <b>{x.value}</b>
              {x.unit ? <small>{x.unit}</small> : null}
            </p>
            {x.detail ? <p className="gl-detail">{x.detail}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
