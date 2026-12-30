import type { ComponentProps, ReactNode } from 'react'

// a page block under its heading line (eyebrow, title, a sentence, something at its end, most often a link)
export function Section({
  title,
  titleId,
  eyebrow,
  amber,
  intro,
  aside,
  stacked,
  className,
  children,
  ...rest
}: Omit<ComponentProps<'section'>, 'title'> & {
  title: ReactNode
  titleId?: string
  eyebrow?: ReactNode
  amber?: boolean
  intro?: ReactNode
  aside?: ReactNode
  // keep the title in its own div even with no eyebrow or intro
  stacked?: boolean
}) {
  const h2 = <h2 id={titleId}>{title}</h2>
  return (
    <section className={className ? `section ${className}` : 'section'} {...rest}>
      <div className="section-head">
        {stacked || eyebrow != null || intro != null ? (
          <div>
            {eyebrow != null ? <p className={amber ? 'eyebrow eyebrow--amber' : 'eyebrow'}>{eyebrow}</p> : null}
            {h2}
            {intro != null ? <p>{intro}</p> : null}
          </div>
        ) : (
          h2
        )}
        {aside}
      </div>
      {children}
    </section>
  )
}
