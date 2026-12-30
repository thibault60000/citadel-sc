// the answer of a daily game. The pool changes with the data, which ships with every deploy (several a day): a pick
// by position in the pool (day % pool size) then turned into another ship mid-day, under the rows already played.
// Each day now takes, among what was not picked lately, the lowest hash of the day: a ship that joins or leaves the
// pool moves today's answer only when it is that very ship (about one chance in the pool size)

const dayIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
const dayOf = (index: number) => new Date(index * 86_400_000).toISOString().slice(0, 10)

// the days before the switch keep the old way, so yesterday stays what was played
export const STABLE_FROM = '2026-12-17'

// a fresh order of the pool each round, by position (before STABLE_FROM)
function byPosition<T extends { slug: string }>(pool: T[], index: number, hash: (text: string) => string): T {
  const round = Math.floor(index / pool.length)
  const order = [...pool].sort((a, b) => hash(`${round}|${a.slug}`).localeCompare(hash(`${round}|${b.slug}`)))
  return order[((index % pool.length) + pool.length) % pool.length]
}

// picks from STABLE_FROM on, by game (its hash) and salt, grown day after day; started over when the pool changes
const chains = new Map<(text: string) => string, Map<string, { pool: string; picks: string[] }>>()

export function dailyPick<T extends { slug: string }>(pool: T[], day: string, hash: (text: string) => string, salt = ''): T {
  const index = dayIndex(day)
  const start = dayIndex(STABLE_FROM)
  if (index < start) return byPosition(pool, index, (t) => hash(salt ? `${salt}|${t}` : t))
  const bySlug = new Map(pool.map((s) => [s.slug, s]))
  const sig = pool.map((s) => s.slug).join(',')
  const game = chains.get(hash) ?? new Map<string, { pool: string; picks: string[] }>()
  chains.set(hash, game)
  let chain = game.get(salt)
  if (!chain || chain.pool !== sig) {
    chain = { pool: sig, picks: [] }
    game.set(salt, chain)
  }
  // no ship comes back within two thirds of the pool's size in days
  const gap = Math.floor((pool.length * 2) / 3)
  for (let i = start + chain.picks.length; i <= index; i++) {
    const recent = new Set(chain.picks.slice(-gap))
    const day = dayOf(i)
    let best: string | null = null
    let low = ''
    for (const s of pool) {
      if (recent.has(s.slug)) continue
      const h = hash(`day|${salt}|${day}|${s.slug}`)
      if (best == null || h < low) {
        best = s.slug
        low = h
      }
    }
    chain.picks.push(best ?? pool[0].slug)
  }
  return bySlug.get(chain.picks[index - start])!
}
