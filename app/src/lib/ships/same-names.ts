// the game data spells some careers and makers two ways; the site shows them alike ("Multi" and "Multi-Role" both read
// « Polyvalent ») so the filters, the comparisons and the games (Citadle's « Faux » under two equal words) must treat
// them as one

// the spellings concepts.ts and the ship filters use
const CAREER: Record<string, string> = {
  Multi: 'Multi-Role',
  Multirole: 'Multi-Role',
  'Multi Role': 'Multi-Role',
  Transport: 'Transporter',
  'Ground Vehicle': 'Ground',
}

export function sameCareer(c: string | null): string | null {
  if (!c) return c
  const v = c.trim().replace(/\s+/g, ' ')
  return CAREER[v] ?? v
}

const makerKey = (m: string) =>
  m
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

const words = (m: string) =>
  m
    .split(/[\s-]+/)
    .map(makerKey)
    .filter(Boolean)
// "Crusader" / "Crusader Industries", "RSI" / "Roberts Space Industries"; the maker code alone is not enough, the
// Esperia Glaive keeps the Vanduul code of the hull it copies
function sameMaker(a: string, b: string): boolean {
  if (makerKey(a) === makerKey(b)) return true
  const [wa, wb] = [words(a), words(b)]
  const initials = (w: string[]) => w.map((x) => x[0]).join('')
  return wa[0] === wb[0] || (wa.length > 1 && initials(wa) === makerKey(b)) || (wb.length > 1 && initials(wb) === makerKey(a))
}

// one name per maker, the one most ships carry: names alike without case, accents or signs, and short and long forms
// of one name under one maker code
export function sameMakers<T extends { manufacturer: string | null; makerCode: string | null }>(all: T[]): void {
  const count = new Map<string, number>()
  const codes = new Map<string, Set<string>>()
  for (const s of all) {
    if (!s.manufacturer) continue
    s.manufacturer = s.manufacturer.trim().replace(/\s+/g, ' ')
    count.set(s.manufacturer, (count.get(s.manufacturer) ?? 0) + 1)
    const code = s.makerCode?.trim().toUpperCase() ?? ''
    codes.set(s.manufacturer, (codes.get(s.manufacturer) ?? new Set<string>()).add(code))
  }
  const shared = (a: string, b: string) => [...codes.get(a)!].some((c) => c && codes.get(b)!.has(c))
  // most carried first, so each name joins the most carried of its kind
  const names = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n)
  const to = new Map<string, string>()
  for (const n of names) {
    const head = names.find((m) => m !== n && !to.has(m) && (makerKey(m) === makerKey(n) || (shared(m, n) && sameMaker(m, n))))
    if (head && names.indexOf(head) < names.indexOf(n)) to.set(n, head)
  }
  for (const s of all) if (s.manufacturer && to.has(s.manufacturer)) s.manufacturer = to.get(s.manufacturer)!
}
