import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { autoProfile, profilesFor, score } from '../src/lib/compare/score'
import type { CompareItem, CompareStat } from '../src/lib/compare/types'

const ship = (key: string, stats: Partial<CompareStat>[]): CompareItem => ({
  key: `ship:${key}`,
  kind: 'ship',
  family: 'ship',
  familyLabel: 'Vaisseaux',
  name: key,
  image: null,
  href: '',
  sub: null,
  cart: null,
  groups: [{ id: 'all', label: '', icon: '', stats: stats.map((s) => ({ id: '', label: '', v: 1, better: 'high', ...s }) as CompareStat) }],
})

const vulture = ship('vulture', [
  { id: 'salvRate', v: 300, pct: 0.9 },
  { id: 'cargo', v: 12, pct: 0.2 },
])
const fortune = ship('fortune', [
  { id: 'salvRate', v: 135, pct: 0.5 },
  { id: 'cargo', v: 16, pct: 0.3 },
])
const fighter = ship('fighter', [
  { id: 'dps', v: 2000, pct: 0.8 },
  { id: 'cargo', v: 64, pct: 0.9 },
])

describe('compare score', () => {
  it('opens salvage ships on the salvage use', () => {
    const list = profilesFor('ship', 'ship')
    assert.equal(autoProfile([vulture, fortune], list).id, 'salvage')
    assert.equal(autoProfile([vulture, fighter], list).id, list[0].id)
  })
  it('ranks the better salvager first', () => {
    const w = profilesFor('ship', 'ship').find((p) => p.id === 'salvage')!.weights
    const items = [vulture, fortune, fighter]
    const s = (it: CompareItem) => score(it, w, items)!
    assert.ok(s(vulture) > s(fortune))
    // a ship that cannot salvage does not win on its hold alone
    assert.ok(s(fortune) > s(fighter))
  })
})
