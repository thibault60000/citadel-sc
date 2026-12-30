'use client'

import type { MouseEvent } from 'react'
import type { Sector } from '@/lib/apps'
import { useT } from '@/i18n/client'
import { PageRow } from './page-row'

// a category's pages by group, each with its sub-pages under it
export function PageGroups({ sector, here, onGo }: { sector: Sector; here: string | undefined; onGo?: (e: MouseEvent) => void }) {
  const t = useT()
  return sector.groups.map((g) => (
    <section key={g.label} className="nv-group">
      <h3>{t(g.label)}</h3>
      {g.apps.flatMap((a) => [
        <PageRow key={a.href} app={a} tone={sector.tone} here={here === a.href} onGo={onGo} />,
        ...(a.subs ?? []).map((s) => <PageRow key={s.href} app={s} tone={sector.tone} here={here === s.href} sub onGo={onGo} />),
      ])}
    </section>
  ))
}
