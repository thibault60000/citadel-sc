import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desktopBundle, desktopPlaces } from '../src/lib/desktop/bundle'

test('every place of the star map reaches the app with its kind', () => {
  const all = desktopPlaces()
  assert.ok(all.every((p) => p.kind))
  assert.ok(all.some((p) => p.kind === 'system'))
})

test('ships carry the path of their 3D hologram', () => {
  const ships = desktopBundle().ships ?? []
  const holo = ships.filter((s) => s.holo)
  assert.ok(holo.length > 0)
  for (const s of holo) assert.match(s.holo!, /^\/mockups\/[0-9a-f]{16}$/)
  assert.ok(ships.find((s) => s.cls === 'AEGS_Avenger_Titan')?.holo)
})
