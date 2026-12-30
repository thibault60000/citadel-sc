// each chip shows how many results picking it would give with the rest of the selection. In a single-choice group,
// picking a chip replaces the group's choice, so that group's filter is set aside; an on/off switch (group null)
// adds to everything active

export type Test<T> = (item: T) => boolean
// one entry per group, falsy when the group picks nothing
export type Filters<T> = Record<string, Test<T> | false | null | undefined | '' | 0>
type Key = string | number | null | undefined

interface Facets<T> {
  // items every active filter keeps
  list: T[]
  count: (group: string | null, test: Test<T>) => number
  // count for every value of a key at once (makers, systems…); a missing value is 0
  tally: (group: string | null, key: (item: T) => Key | readonly Key[]) => Map<string, number>
  // ignores every filter, so chips that can never match are left out
  any: (test: Test<T>) => boolean
}

/**
 * @param filters a search is a group like the others, one no chip counts against
 * @param unit    counts distinct units instead of items (sets of pieces, routes by commodity and pickup); an item
 *                with no unit counts for nothing
 */
export function facets<T>(items: readonly T[], filters: Filters<T>, unit?: (item: T) => string | null | undefined): Facets<T> {
  const tests = Object.entries(filters).filter((e): e is [string, Test<T>] => typeof e[1] === 'function')
  // one pass: items that pass everything, and for each group the items only it turns away
  const list: T[] = []
  const near = new Map<string, T[]>()
  for (const it of items) {
    let miss: string | null = null
    let out = false
    for (const [g, t] of tests) {
      if (t(it)) continue
      if (miss !== null) {
        out = true
        break
      }
      miss = g
    }
    if (out) continue
    if (miss === null) list.push(it)
    else {
      const l = near.get(miss)
      if (l) l.push(it)
      else near.set(miss, [it])
    }
  }
  const pools = (group: string | null) => (group && near.has(group) ? [list, near.get(group)!] : [list])

  return {
    list,
    count(group, test) {
      const seen = unit ? new Set<string>() : null
      let n = 0
      for (const pool of pools(group))
        for (const it of pool) {
          if (!test(it)) continue
          if (!seen) n++
          else {
            const u = unit!(it)
            if (u != null) seen.add(u)
          }
        }
      return seen ? seen.size : n
    },
    tally(group, key) {
      const n = new Map<string, number>()
      const seen = new Map<string, Set<string>>()
      for (const pool of pools(group))
        for (const it of pool) {
          const k = key(it)
          const ks = new Set((Array.isArray(k) ? k : [k]).filter((x): x is string | number => x != null && x !== '').map(String))
          const u = unit ? unit(it) : null
          if (unit && u == null) continue
          for (const v of ks) {
            if (!unit) n.set(v, (n.get(v) ?? 0) + 1)
            else {
              const s = seen.get(v) ?? new Set<string>()
              s.add(u!)
              seen.set(v, s)
            }
          }
        }
      if (unit) for (const [v, s] of seen) n.set(v, s.size)
      return n
    },
    any: (test) => items.some(test),
  }
}
