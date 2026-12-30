import assert from 'node:assert/strict'
import { test } from 'node:test'
import { statStandings } from '../src/lib/crafting/standing'
import type { Blueprint } from '../src/lib/crafting/types'

const bp = (slug: string, size: number | null, stats: [string, number][], kind: Blueprint['kind'] = 'ship-weapon') => ({
  slug,
  kind,
  size,
  stats: stats.map(([label, value]) => ({ label, value, unit: '' })),
})

test('places a plan among the plans of its kind and size', () => {
  const me = bp('me', 2, [['DPS', 300]])
  const all = [me, bp('a', 2, [['DPS', 100]]), bp('b', 2, [['DPS', 200]]), bp('c', 2, [['DPS', 400]]), bp('d', 3, [['DPS', 900]])]
  const s = statStandings(me, all).get('DPS')
  assert.ok(s)
  assert.equal(s.of, 4)
  assert.equal(s.sized, true)
  assert.equal(s.bar, 2 / 3)
})

test('a lower figure wins where less is better', () => {
  const me = bp('me', 1, [['Signature EM', 100]], 'cooler')
  const all = [me, bp('a', 1, [['Signature EM', 200]], 'cooler'), bp('b', 1, [['Signature EM', 300]], 'cooler'), bp('c', 1, [['Signature EM', 50]], 'cooler')]
  assert.equal(statStandings(me, all).get('Signature EM')?.bar, 2 / 3)
})

test('skins sharing the same figures count once, and too few peers give nothing', () => {
  const me = bp('me', 2, [['DPS', 300]])
  const skins = [bp('s1', 2, [['DPS', 100]]), bp('s2', 2, [['DPS', 100]]), bp('s3', 2, [['DPS', 100]]), bp('me-skin', 2, [['DPS', 300]])]
  assert.equal(statStandings(me, [me, ...skins]).size, 0)
})

test('falls back to the whole kind when the size has too few plans', () => {
  const me = bp('me', 5, [['DPS', 300]])
  const all = [me, bp('a', 1, [['DPS', 100]]), bp('b', 2, [['DPS', 200]]), bp('c', 3, [['DPS', 400]])]
  const s = statStandings(me, all).get('DPS')
  assert.equal(s?.sized, false)
  assert.equal(s?.of, 4)
})
