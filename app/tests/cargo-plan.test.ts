import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CRATE_SIZES } from '../src/lib/ships/cargo'
import { countOf, planBays, scuOf, splitScu, type Bay, type Load, type Put } from '../src/lib/cargo-plan/place'

const ALL = [...CRATE_SIZES]
// two cubes wide, two high, eight long: 32 SCU
const bay = (w = 2, h = 2, l = 8, box: number | null = null): Bay => ({ w, h, l, box })

// no two crates share a cube and every one stays inside its bay
function check(bays: Bay[], put: Put[]) {
  const seen = new Set<string>()
  for (const p of put) {
    const b = bays[p.bay]
    assert.ok(p.x >= 0 && p.y >= 0 && p.z >= 0 && p.x + p.w <= b.w && p.y + p.h <= b.h && p.z + p.l <= b.l, 'inside the bay')
    for (let x = p.x; x < p.x + p.w; x += 1)
      for (let y = p.y; y < p.y + p.h; y += 1)
        for (let z = p.z; z < p.z + p.l; z += 1) {
          const k = `${p.bay}:${x}:${y}:${z}`
          assert.ok(!seen.has(k), `cube ${k} used twice`)
          seen.add(k)
        }
  }
}

test('crates are placed without overlap and the SCU add up', () => {
  const bays = [bay(), bay(4, 2, 4)]
  const loads: Load[] = [
    { id: 'a', crates: { 16: 1, 8: 2 }, bay: null },
    { id: 'b', crates: { 4: 3, 1: 5 }, bay: null },
  ]
  const plan = planBays(bays, ALL, loads)
  assert.equal(plan.left.length, 0)
  assert.equal(
    plan.put.reduce((s, p) => s + p.size, 0),
    scuOf(loads[0].crates) + scuOf(loads[1].crates),
  )
  check(bays, plan.put)
})

test('a full bay fits exactly its volume in 1 SCU crates, none more', () => {
  const bays = [bay(2, 2, 3)]
  const plan = planBays(bays, ALL, [{ id: 'a', crates: { 1: 14 }, bay: null }])
  assert.equal(plan.put.length, 12)
  assert.equal(plan.left.length, 2)
  assert.ok(plan.left.every((l) => l.why === 'room'))
  check(bays, plan.put)
})

test('a crate the game keeps out of a bay goes to the next one, or is left with the reason', () => {
  const bays = [bay(2, 2, 8, 8), bay(2, 2, 8)]
  const a = planBays(bays, ALL, [{ id: 'a', crates: { 32: 1 }, bay: null }])
  assert.equal(a.put[0].bay, 1)
  const b = planBays([bay(2, 2, 8, 8)], ALL, [{ id: 'a', crates: { 32: 1 }, bay: null }])
  assert.deepEqual(b.left, [{ load: 'a', size: 32, why: 'size' }])
})

test('the sizes the ship does not take are never placed', () => {
  const plan = planBays([bay()], [1, 2, 4], [{ id: 'a', crates: { 8: 1, 4: 1 }, bay: null }])
  assert.deepEqual(plan.left, [{ load: 'a', size: 8, why: 'size' }])
  assert.equal(plan.put.length, 1)
})

test('a delivery pinned to a bay stays in it', () => {
  const bays = [bay(), bay()]
  const plan = planBays(bays, ALL, [{ id: 'a', crates: { 8: 2 }, bay: 1 }])
  assert.ok(plan.put.every((p) => p.bay === 1))
  assert.deepEqual(plan.used, [0, 16])
})

test('the crates of one delivery stay together while they fit', () => {
  const bays = [bay(), bay()]
  const plan = planBays(bays, ALL, [
    { id: 'a', crates: { 4: 2 }, bay: null },
    { id: 'b', crates: { 4: 2 }, bay: null },
  ])
  const where = (id: string) => new Set(plan.put.filter((p) => p.load === id).map((p) => p.bay))
  assert.equal(where('a').size, 1)
  assert.equal(where('b').size, 1)
})

test('a big crate is turned on the floor when it fits that way only', () => {
  // 8 cubes wide, 2 long: a 32 SCU crate (2 × 8) has to lie across
  const bays = [bay(8, 2, 2)]
  const plan = planBays(bays, ALL, [{ id: 'a', crates: { 32: 1 }, bay: null }])
  assert.equal(plan.put.length, 1)
  assert.deepEqual([plan.put[0].w, plan.put[0].l], [8, 2])
})

test('splitScu cuts a quantity into the biggest crates allowed', () => {
  assert.deepEqual(splitScu(100, 32, ALL), { 32: 3, 4: 1 })
  assert.deepEqual(splitScu(100, 8, ALL), { 8: 12, 4: 1 })
  assert.deepEqual(splitScu(7, 32, [1, 2, 4]), { 4: 1, 2: 1, 1: 1 })
  assert.equal(countOf(splitScu(100, 32, ALL)), 4)
  assert.deepEqual(splitScu(-5, 32, ALL), {})
})

test('a hand-edited cargo plan is cleaned, not trusted', async () => {
  const { cleanCargo } = await import('../src/lib/cargo-plan/store')
  const c = cleanCargo({
    ship: 'drak-caterpillar',
    deliveries: [
      { id: 'x', name: '  Livraison   A ', from: 'Area18', to: 'Lorville', crates: { 8: 3, 7: 9, 32: -2, 1: 'a' }, reward: 1500.6, status: 'loaded', bay: 2 },
      null,
      { crates: 'oops', status: 'weird', bay: -3 },
    ],
  })
  assert.equal(c.ship, 'drak-caterpillar')
  assert.equal(c.deliveries.length, 2)
  assert.deepEqual(c.deliveries[0].crates, { 8: 3 })
  assert.equal(c.deliveries[0].name, 'Livraison A')
  assert.equal(c.deliveries[0].reward, 1501)
  assert.equal(c.deliveries[1].status, 'todo')
  assert.equal(c.deliveries[1].bay, null)
  assert.deepEqual(cleanCargo('garbage'), { v: 1, ship: null, deliveries: [] })
})
