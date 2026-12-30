import assert from 'node:assert/strict'
import { test } from 'node:test'
import { moveTo, resizeTo, step } from '../src/lib/dashboard/layout'
import { DASH_MAX, decodeDash, encodeDash, type DashBlock } from '../src/lib/dashboard/model'

const board: DashBlock[] = [
  { key: 'a1', kind: 'events', x: 0, y: 0, w: 8, h: 12 },
  { key: 'b2', kind: 'ore', id: 'gold-ore', x: 8, y: 0, w: 4, h: 6 },
  { key: 'd4', kind: 'ship', id: 'drak-corsair__hold', x: 8, y: 6, w: 4, h: 6, c: true },
  { key: 'c3', kind: 'zone', id: 'checkmate', x: 0, y: 12, w: 12, h: 9 },
]
const places = (list: DashBlock[]) => Object.fromEntries(list.map((b) => [b.key, [b.x, b.y, b.w, b.h]]))

test('a board reads back from its cookie as it was', () => {
  const raw = encodeDash(board)
  assert.match(raw, /^[\w.~-]+$/)
  assert.deepEqual(places(decodeDash(raw)), places(board))
  assert.equal(decodeDash(raw).find((b) => b.key === 'd4')?.c, true)
})

test('a board from before the grid keeps its order and its widths', () => {
  assert.deepEqual(places(decodeDash('a1.events..f~b2.ore.gold-ore.h~c3.zone.checkmate.hc~d4.servers..h')), {
    a1: [0, 0, 12, 0],
    b2: [0, 10, 6, 0],
    c3: [6, 10, 6, 0],
    d4: [0, 20, 6, 0],
  })
})

test('a hand-made or broken cookie keeps only what is sound', () => {
  assert.deepEqual(decodeDash(undefined), [])
  assert.deepEqual(
    decodeDash('a1.events..0-0-12-8~a1.servers..0-0-6-8~x"y.ore.gold.0-0-6-8~b2.ore.<script>.0-0-6-8').map((b) => b.key),
    ['a1'],
  )
  // out of the grid: brought back in, overlaps pushed down
  assert.deepEqual(places(decodeDash('a1.events..10-0-40-1~b2.servers..0-0-6-8')), { a1: [0, 0, 12, 3], b2: [0, 3, 6, 8] })
  const many = Array.from({ length: 40 }, (_, i) => `k${i}.events..h`).join('~')
  assert.equal(decodeDash(many).length, DASH_MAX)
})

test('a block dragged onto another takes its place, the other makes way', () => {
  // the zone dragged to the top: over the two columns, everything else goes under it
  assert.deepEqual(places(moveTo(board, 'c3', 0, 0)), { c3: [0, 0, 12, 9], a1: [0, 9, 8, 12], b2: [8, 9, 4, 6], d4: [8, 15, 4, 6] })
  // the ore dragged left onto the events: it goes first there, the events under it
  assert.equal(places(moveTo(board, 'b2', 0, 0)).a1[1], 6)
  // nothing is ever left floating: dropped far down, the hold rises right under the zone
  assert.deepEqual(places(moveTo(board, 'd4', 8, 40)).d4, [8, 21, 4, 6])
})

test('a block grown pushes what it now covers, the keyboard steps past whole blocks', () => {
  const wide = resizeTo(board, 'a1', 10, 12)
  assert.deepEqual(places(wide).a1, [0, 0, 10, 12])
  assert.ok(places(wide).b2[1] >= 12)
  // the full-width zone steps up above both columns at once
  assert.equal(places(step(board, 'c3', -1)).c3[1], 0)
  assert.deepEqual(step(board, 'c3', 1), board)
})

test('every block kind belongs to a module and kinds are unique', async () => {
  const { DASH_KINDS, DASH_MODULES } = await import('../src/lib/dashboard/kinds')
  const modules = new Set(DASH_MODULES.map((m) => m.id))
  assert.ok(DASH_KINDS.every((k) => modules.has(k.module)))
  assert.equal(new Set(DASH_KINDS.map((k) => k.kind)).size, DASH_KINDS.length)
  for (const m of ['ccu', 'promos']) assert.ok(DASH_KINDS.some((k) => k.module === m))
})
