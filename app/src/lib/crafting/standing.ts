import type { Blueprint } from './types'

// ranks a blueprint's item stat by stat among plans of the same kind, and the same size when there are enough of them.
// Skins of one item share their figures, so each set of figures counts once

const LOWER_BETTER = new Set(['Signature EM', 'Signature IR', 'Mise en route', 'Recharge', 'Consommation'])

interface StatStanding {
  label: string
  // share of the plans this one beats, 0 to 1 (ties count half)
  bar: number
  // plans compared, this one included
  of: number
  // compared to the same size only
  sized: boolean
}

type Pick_ = Pick<Blueprint, 'slug' | 'kind' | 'size' | 'stats'>

export function statStandings(b: Pick_, all: Pick_[], minPeers = 4): Map<string, StatStanding> {
  const out = new Map<string, StatStanding>()
  if (!b.stats.length) return out
  const kin = all.filter((x) => x.kind === b.kind && x.stats.length)
  const sameSize = b.size != null ? kin.filter((x) => x.size === b.size) : []
  const pool = sameSize.length >= minPeers ? sameSize : kin
  // one entry per set of figures, excluding this plan's set
  const sign = (x: Pick_) => x.stats.map((s) => `${s.label}=${s.value}`).join('|')
  const mine = sign(b)
  const peers = [...new Map(pool.filter((x) => x.slug !== b.slug && sign(x) !== mine).map((x) => [sign(x), x])).values()]
  if (peers.length + 1 < minPeers) return out
  for (const s of b.stats) {
    const values = peers.map((x) => x.stats.find((y) => y.label === s.label)?.value).filter((v): v is number => v != null)
    if (values.length + 1 < minPeers) continue
    const lower = LOWER_BETTER.has(s.label)
    const beat = values.filter((v) => (lower ? v > s.value : v < s.value)).length
    const tie = values.filter((v) => v === s.value).length
    out.set(s.label, { label: s.label, bar: (beat + tie / 2) / values.length, of: values.length + 1, sized: pool === sameSize })
  }
  return out
}
