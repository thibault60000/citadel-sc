// the pieces the board's blocks are staged with: a picture carrying a name and a figure, big figures side by side, rows
// with a thumbnail, the ten-notch gauge. Drawn by the server's blocks and the browser's alike, so no hook in here
import type { ReactNode } from 'react'
import Link from '@/components/link'
import { Icon, type IconName } from '../icon'
import { Pic } from '../pic'
import '@/styles/dash-blocks.css'

// a page of the site, the store in a new tab, or nothing to open
function Go({ href, className, children }: { href?: string | null; className: string; children: ReactNode }) {
  if (!href) return <div className={className}>{children}</div>
  if (href.startsWith('http'))
    return (
      <a className={className} href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    )
  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  )
}

export function Feature({
  href,
  image,
  icon,
  kicker,
  live,
  title,
  sub,
  fig,
  unit,
  small,
  width = 640,
}: {
  href?: string | null
  image: string | null | undefined
  icon: IconName
  kicker?: ReactNode
  // happening now: the hatch (design/HANGAR.md, rule 5)
  live?: boolean
  title: ReactNode
  sub?: ReactNode
  fig?: ReactNode
  unit?: ReactNode
  // beside a bigger one
  small?: boolean
  width?: number
}) {
  return (
    <Go href={href} className={`df${small ? ' df--small' : ''}${live ? ' is-live' : ''}`}>
      <span className="df-pic">
        <Pic src={image} alt="" icon={icon} width={width} />
      </span>
      {kicker ? <span className="df-kicker">{kicker}</span> : null}
      <span className="df-foot">
        <span className="df-text">
          <b>{title}</b>
          {sub ? <small>{sub}</small> : null}
        </span>
        {fig != null ? (
          <span className="df-fig">
            <b>{fig}</b>
            {unit ? <small>{unit}</small> : null}
          </span>
        ) : null}
      </span>
    </Go>
  )
}

export function Figs({ items }: { items: { value: ReactNode; label: ReactNode; good?: boolean }[] }) {
  return (
    <dl className="dg">
      {items.map((x, i) => (
        <div key={i} className={x.good ? 'is-good' : undefined}>
          <dt>{x.label}</dt>
          <dd>{x.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export const Rows = ({ children, cols }: { children: ReactNode; cols?: boolean }) => <ul className={`dr${cols ? ' is-cols' : ''}`}>{children}</ul>

export function Row({
  href,
  image,
  icon,
  lead,
  name,
  sub,
  fig,
  unit,
  good,
  progress,
}: {
  href?: string | null
  // undefined: no thumbnail in this list; null: one is missing
  image?: string | null
  icon?: IconName
  // in place of the thumbnail (a day of the calendar)
  lead?: ReactNode
  name: ReactNode
  sub?: ReactNode
  fig?: ReactNode
  unit?: ReactNode
  good?: boolean
  // 0 to 1, drawn along the foot of the row
  progress?: number
}) {
  return (
    <li>
      <Go href={href} className="dr-row">
        {lead ??
          (image !== undefined ? (
            <span className="dr-pic">
              <Pic src={image} alt="" icon={icon} width={160} />
            </span>
          ) : null)}
        <span className="dr-what">
          <b>{name}</b>
          {sub ? <small>{sub}</small> : null}
        </span>
        {fig != null ? (
          <span className={`dr-fig${good ? ' is-good' : ''}`}>
            <b>{fig}</b>
            {unit ? <small>{unit}</small> : null}
          </span>
        ) : null}
        {progress != null ? <span className="dr-bar" style={{ '--r': progress }} aria-hidden="true" /> : null}
      </Go>
    </li>
  )
}

export const Day = ({ day, month }: { day: ReactNode; month: ReactNode }) => (
  <span className="dr-day">
    <b>{day}</b>
    <small>{month}</small>
  </span>
)

// `of` notches (ten for a share, one per step for a chain), at least one lit for any value above zero
export function Notches({ r, of = 10 }: { r: number; of?: number }) {
  const lit = r > 0 ? Math.max(1, Math.floor(r * of + 1e-6)) : 0
  return (
    <span className="dn" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={i < lit ? 'is-on' : undefined} />
      ))}
    </span>
  )
}

// a goal under way: its picture, its name, its gauge, what comes next and the figure that sums it up
export function Goal({
  href,
  image,
  icon,
  name,
  gauge,
  note,
  fig,
  unit,
  ready,
}: {
  href: string
  image: string | null | undefined
  icon: IconName
  name: ReactNode
  gauge: ReactNode
  note?: ReactNode
  fig: ReactNode
  unit?: ReactNode
  ready?: boolean
}) {
  return (
    <li>
      <Link href={href} className={`dgo${ready ? ' is-ready' : ''}`}>
        <span className="dgo-pic">
          <Pic src={image} alt="" icon={icon} width={320} />
        </span>
        <span className="dgo-body">
          <span className="dgo-top">
            <b>{name}</b>
            <span className="dgo-fig">
              {ready ? <Icon name="i-check" size={16} /> : null}
              <b>{fig}</b>
              {unit ? <small>{unit}</small> : null}
            </span>
          </span>
          {gauge}
          {note ? <small className="dgo-note">{note}</small> : null}
        </span>
      </Link>
    </li>
  )
}
