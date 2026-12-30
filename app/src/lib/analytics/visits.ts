// number of distinct days of the last seven this browser visited, sent with events (never an identifier)
// the cookieless daily counter cannot spot returning visitors, so the dates are kept in this browser
const KEY = 'lc-visit-days'
const WEEK = 7

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function visitDays(now = new Date()): number {
  try {
    const from = new Date(now)
    from.setDate(from.getDate() - (WEEK - 1))
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    const days = new Set((Array.isArray(list) ? list : []).filter((d): d is string => typeof d === 'string' && d >= day(from)))
    days.add(day(now))
    localStorage.setItem(KEY, JSON.stringify([...days].sort()))
    return days.size
  } catch {
    // storage blocked, so count a first visit
    return 1
  }
}
