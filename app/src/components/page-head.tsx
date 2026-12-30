import type { ComponentProps, ReactNode } from 'react'

export function PageHead({
  eyebrow,
  amber,
  title,
  className,
  children,
  ...rest
}: Omit<ComponentProps<'header'>, 'title'> & { eyebrow: ReactNode; amber?: boolean; title: ReactNode }) {
  return (
    <header className={className ? `page-head ${className}` : 'page-head'} {...rest}>
      <p className={amber ? 'eyebrow eyebrow--amber' : 'eyebrow'}>{eyebrow}</p>
      <h1>{title}</h1>
      {children}
    </header>
  )
}
