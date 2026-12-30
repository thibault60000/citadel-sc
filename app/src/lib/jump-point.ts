// the issues of Jump Point, the studio's magazine for its subscribers (jump-point.json): what each is about, and where
// it was announced. Never its pictures, texts or files
import { msg } from '@/i18n/runtime'

export type JumpPointKind = 'ship' | 'portfolio' | 'behind' | 'system' | 'story' | 'other'
export interface JumpPointIssue {
  // « 05-11 »: the year of the magazine, then the issue
  id: string
  n: number
  date: string
  title: string
  pages: number | null
  url: string | null
  articles: [JumpPointKind, string][]
}

export const JUMP_POINT_KINDS: Record<JumpPointKind, string> = {
  ship: msg('En chantier'),
  behind: msg('Coulisses'),
  portfolio: msg('Portfolio'),
  system: msg('Systèmes'),
  story: msg('Récits'),
  other: msg('Divers'),
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

// every word asked for, in the title, the number or the contents
export function findIssues(list: JumpPointIssue[], q: string, year: string, kind: JumpPointKind | ''): JumpPointIssue[] {
  const words = fold(q).split(/\s+/).filter(Boolean)
  return list.filter((i) => {
    if (year && !i.date.startsWith(year)) return false
    if (kind && !i.articles.some(([k]) => k === kind)) return false
    const text = fold([i.title, i.id, `n${i.n}`, ...i.articles.map(([, a]) => a)].join(' '))
    return words.every((w) => text.includes(w))
  })
}
