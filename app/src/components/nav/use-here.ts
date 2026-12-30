import { usePathname, useSearchParams } from 'next/navigation'
import { useMemo } from 'react'
import { stripLang } from '@/i18n/config'
import { appOf } from '@/lib/apps'

// the page of the catalogue the player is on, and the address without its language
export function useHere(kind: string | null) {
  const path = stripLang(usePathname() ?? '/')
  return { path, current: useMemo(() => appOf(path, kind), [path, kind]) }
}
export const useKind = () => useSearchParams().get('kind')
