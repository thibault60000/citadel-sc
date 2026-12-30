'use client'

import { useEffect } from 'react'
import { PhoneNav } from './phone-nav'
import { readList, RECENT, writeList } from './pins'
import { SideNav } from './side-nav'
import { useHere, useKind } from './use-here'

export { HeaderHere, HeaderHereFallback, PhoneHere, PhoneHereFallback } from './here'

// the site's navigation (design/HANGAR.md §5): on a computer a rail of categories and the panel of their pages, on a
// phone the bar at the bottom and its menu. The stylesheet (styles/side-nav.css) shows one or the other
export const Nav = () => <Both kind={useKind()} />
export const NavFallback = () => <Both kind={null} />

function Both({ kind }: { kind: string | null }) {
  const { path, current } = useHere(kind)
  // recent pages, latest first
  useEffect(() => {
    if (current) writeList(RECENT, [current.href, ...readList(RECENT, []).filter((h) => h !== current.href)].slice(0, 8))
  }, [current])
  return (
    <>
      <SideNav path={path} current={current} />
      <PhoneNav path={path} current={current} />
    </>
  )
}
