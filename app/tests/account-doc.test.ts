import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanDoc, mergeValue } from '../src/lib/account/doc'
import { mergeFlat } from '../src/lib/account/sync'

const ok = (k: string) => k.startsWith('citadelle.')

describe('account document', () => {
  it('keeps only the allowed keys and the well formed entries', () => {
    const d = cleanDoc(
      {
        v: 1,
        local: { 'citadelle.fleet.v1': { value: '{}', at: 'x' }, evil: { value: '1', at: 'x' }, 'citadelle.bad': 3 },
        cookies: { a: { value: 'b', at: 'x' } },
      },
      ok,
      () => false,
    )
    assert.deepEqual(Object.keys(d.local), ['citadelle.fleet.v1'])
    assert.deepEqual(d.cookies, {})
    assert.deepEqual(cleanDoc('nope', ok, ok), { v: 1, local: {}, cookies: {} })
  })

  it('adds up two fleets and keeps the leading side for a ship on both', () => {
    const a = JSON.stringify({ v: 1, ships: [{ id: 'a', nickname: 'mine' }, { id: 'b' }] })
    const b = JSON.stringify({ v: 1, ships: [{ id: 'a', nickname: 'theirs' }, { id: 'c' }] })
    const m = JSON.parse(mergeValue('citadelle.fleet.v1', a, b, true))
    assert.deepEqual(
      m.ships.map((s: { id: string }) => s.id),
      ['a', 'b', 'c'],
    )
    assert.equal(m.ships[0].nickname, 'mine')
    assert.equal(JSON.parse(mergeValue('citadelle.fleet.v1', a, b, false)).ships[0].nickname, 'theirs')
  })

  it('adds up ccu chains and wikelo progress', () => {
    const c = JSON.parse(mergeValue('citadelle.ccu.v1', JSON.stringify({ v: 1, chains: [{ id: '1' }] }), JSON.stringify({ v: 1, chains: [{ id: '2' }] }), true))
    assert.equal(c.chains.length, 2)
    const l = JSON.stringify({ v: 1, inv: { x: 5, y: 1 }, tracked: ['a'], done: { k: '2026-02-01' } })
    const r = JSON.stringify({ v: 1, inv: { x: 2, z: 9 }, tracked: ['b', 'a'], done: { k: '2026-01-01', j: '2026-03-01' } })
    const w = JSON.parse(mergeValue('citadelle.wikelo.v1', l, r, true))
    assert.deepEqual(w.inv, { x: 5, z: 9, y: 1 })
    assert.deepEqual(w.tracked, ['a', 'b'])
    assert.deepEqual(w.done, { k: '2026-01-01', j: '2026-03-01' })
  })

  it('lets the newer side win for any other key, and for a value that is not json', () => {
    assert.equal(mergeValue('lc-theme', 'dark', 'light', true), 'dark')
    assert.equal(mergeValue('lc-theme', 'dark', 'light', false), 'light')
    assert.equal(mergeValue('citadelle.fleet.v1', 'oops', '{"ships":[]}', true), 'oops')
  })

  const L = (base: Record<string, string>, dirty: Record<string, string>) => ({ base, seen: base, dirty, version: 1 })
  const E = (value: string, at: string) => ({ value, at })

  it("first sync: the fleets are added up, the account's preference wins over a fresh device", () => {
    const fleetA = JSON.stringify({ v: 1, ships: [{ id: 'a' }] })
    const fleetB = JSON.stringify({ v: 1, ships: [{ id: 'b' }] })
    const out = mergeFlat(
      { 'citadelle.fleet.v1': fleetA, 'lc-theme': 'dark' },
      { 'citadelle.fleet.v1': E(fleetB, '2026-01-01'), 'lc-theme': E('light', '2026-01-01') },
      L({}, { 'citadelle.fleet.v1': 'n', 'lc-theme': 'n' }),
      'n',
    )
    assert.equal(JSON.parse(out['citadelle.fleet.v1'].value).ships.length, 2)
    assert.equal(out['lc-theme'].value, 'light')
  })

  it('later syncs: a change on one side only goes through, both sides changed merges', () => {
    const base = { 'lc-theme': 'dark', 'lc-mode': 'guide' }
    // nothing changed here, the account changed the theme
    assert.equal(mergeFlat(base, { 'lc-theme': E('light', '2'), 'lc-mode': E('guide', '1') }, L(base, {}), 'n')['lc-theme'].value, 'light')
    // changed here only
    const here = mergeFlat({ ...base, 'lc-theme': 'sepia' }, { 'lc-theme': E('dark', '1'), 'lc-mode': E('guide', '1') }, L(base, { 'lc-theme': '5' }), 'n')
    assert.deepEqual(here['lc-theme'], E('sepia', '5'))
    // both changed: the newer one
    assert.equal(
      mergeFlat({ ...base, 'lc-theme': 'sepia' }, { 'lc-theme': E('light', '9'), 'lc-mode': E('guide', '1') }, L(base, { 'lc-theme': '5' }), 'n')['lc-theme']
        .value,
      'light',
    )
    // a key only here goes up
    assert.equal(
      mergeFlat({ ...base, 'lc-pins': '[]' }, { 'lc-theme': E('dark', '1'), 'lc-mode': E('guide', '1') }, L(base, { 'lc-pins': '5' }), 'n')['lc-pins'].value,
      '[]',
    )
  })
})
