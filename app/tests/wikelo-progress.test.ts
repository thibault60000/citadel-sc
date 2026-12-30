import assert from 'node:assert/strict'
import { test } from 'node:test'
import { consume, demand, shareOut } from '../src/lib/wikelo/progress'
import { cleanWikelo } from '../src/lib/wikelo/store'
import { cleanFleet } from '../src/lib/fleet/store'

const a = {
  id: 'a',
  orders: [
    { id: 'favor', quantity: 50, unit: 'x' as const },
    { id: 'helmet', quantity: 1, unit: 'x' as const },
  ],
}
const b = { id: 'b', orders: [{ id: 'favor', quantity: 20, unit: 'x' as const }] }

test('shares the inventory out in priority order', () => {
  const [pa, pb] = shareOut([a, b], { favor: 60, helmet: 1 })
  assert.equal(pa.ready, true)
  assert.equal(pa.ratio, 1)
  assert.deepEqual(
    pb.lines.map((l) => [l.got, l.need, l.have]),
    [[10, 20, 60]],
  )
  assert.equal(pb.ready, false)
  assert.equal(pb.ratio, 0.5)
})

test('each item weighs the same in the progress', () => {
  const [p] = shareOut([a], { helmet: 1 })
  assert.equal(p.ratio, 0.5)
  assert.equal(p.done, 1)
})

test('sums what the followed contracts ask for', () => {
  const d = demand([a, b], { favor: 30 })
  const favor = d.find((x) => x.id === 'favor')!
  assert.deepEqual([favor.need, favor.have, favor.missing, favor.for], [70, 30, 40, ['a', 'b']])
  assert.equal(d.find((x) => x.id === 'helmet')!.missing, 1)
})

test('handing in takes the items out', () => {
  assert.deepEqual(consume({ favor: 60, helmet: 1, other: 2 }, a.orders), { favor: 10, other: 2 })
})

test('reads back a damaged or old store', () => {
  assert.deepEqual(cleanWikelo({ inv: { x: '3', y: -2, z: 1.6 }, tracked: ['a', 'a', 4], done: { a: 'd', b: 1 } }), {
    v: 1,
    inv: { x: 3, z: 2 },
    tracked: ['a'],
    done: { a: 'd' },
  })
  assert.deepEqual(cleanWikelo('nope'), { v: 1, inv: {}, tracked: [], done: {} })
  const f = cleanFleet({ ships: [{ slug: 'aegs-gladius', origin: 'x', build: { q: 'p=combat' } }, { nope: 1 }] })
  assert.equal(f.ships.length, 1)
  assert.equal(f.ships[0].origin, null)
  assert.deepEqual(f.ships[0].build, { q: 'p=combat', label: 'Personnalisée', changes: 0 })
})
