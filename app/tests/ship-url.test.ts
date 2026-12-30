import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ship, ships } from '../src/lib/data'
import { newShipPath, shipUrlSlug } from '../src/lib/ships/url'

describe('ship addresses', () => {
  it('shows the maker’s name instead of its game code', () => {
    assert.equal(shipUrlSlug('anvl-arrow'), 'anvil-arrow')
    assert.equal(shipUrlSlug('drak-clipper'), 'drake-clipper')
    assert.equal(shipUrlSlug('misc-prospector'), 'misc-prospector')
    assert.equal(shipUrlSlug('rsi-constellation-andromeda'), 'rsi-constellation-andromeda')
  })
  it('sends the old addresses to the new ones, and only them', () => {
    assert.equal(newShipPath('/ships/anvl-arrow'), '/ships/anvil-arrow')
    assert.equal(newShipPath('/ships/drak-cutlass-black'), '/ships/drake-cutlass-black')
    assert.equal(newShipPath('/ships/anvil-arrow'), null)
    // a ship the game renamed, by its old address or its old slug
    assert.equal(newShipPath('/ships/aegis-hammerhead'), '/ships/aegis-hammerhead-gs')
    assert.equal(newShipPath('/ships/rsi-constellation-phoenix-emerald'), '/ships/rsi-constellation-phoenix')
    assert.equal(newShipPath('/ships/aegis-hammerhead-gs'), null)
    assert.equal(newShipPath('/ships/misc-prospector'), null)
    assert.equal(newShipPath('/ships/anvl-arrow/extra'), null)
  })
  it('gives every ship its own address, found back from it', () => {
    const all = ships()
    const urls = new Set(all.map((s) => shipUrlSlug(s.slug)))
    assert.equal(urls.size, all.length)
    for (const s of all) assert.equal(ship(shipUrlSlug(s.slug))?.slug, s.slug)
  })
})
