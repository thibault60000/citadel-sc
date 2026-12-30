import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeShare, encodeShare } from '../src/lib/fleet/share'
import { cleanFleet } from '../src/lib/fleet/store'

const fleet = cleanFleet({
  ships: [
    { id: 'a', slug: 'cutlass-black', nickname: 'Écume', origin: 'pledge', build: { q: 'p=combat&b=3k2f0', label: 'Combat', changes: 2 } },
    { id: 'b', slug: 'carrack', nickname: '', origin: null, build: null },
  ],
})

test('a shared fleet reads back as it was sent', () => {
  const d = encodeShare(fleet, '  Alex  ')
  assert.match(d, /^[\w-]+$/)
  const back = decodeShare(d)!
  assert.equal(back.owner, 'Alex')
  assert.deepEqual(back.ships, [
    { slug: 'cutlass-black', nickname: 'Écume', origin: 'pledge', build: { q: 'p=combat&b=3k2f0', label: 'Combat', changes: 0 } },
    { slug: 'carrack', nickname: '', origin: null, build: null },
  ])
})

test('a cut or forged link reads as nothing', () => {
  assert.equal(decodeShare(undefined), null)
  assert.equal(decodeShare('n0t*base64'), null)
  assert.equal(decodeShare(encodeShare(fleet).slice(0, 12)), null)
  assert.equal(decodeShare(encodeShare(cleanFleet({ ships: [] }))), null)
})

test('a forged build query is dropped', () => {
  const d = Buffer.from(JSON.stringify({ v: 1, s: [['carrack', '', '', 'p=x"><script>']] })).toString('base64url')
  assert.equal(decodeShare(d)!.ships[0].build, null)
})
