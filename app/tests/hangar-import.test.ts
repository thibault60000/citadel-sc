import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseHangar } from '../src/lib/fleet/import'
import type { FleetCatShip } from '../src/lib/fleet/catalog'

const ship = (slug: string, name: string, maker: string) => ({ slug, name, maker }) as unknown as FleetCatShip
const ships = [ship('anvil-arrow', 'Anvil Arrow', 'Anvil'), ship('aegis-gladius', 'Aegis Gladius', 'Aegis'), ship('drake-corsair', 'Drake Corsair', 'Drake')]

describe('import du hangar (Hangar Transfer Format)', () => {
  const htf = JSON.stringify([
    { name: 'Arrow', entity_type: 'ship', ship_name: 'Mon Gladius', pledge_id: '1' },
    { name: 'Corsair', pledge_id: '2' },
    { name: 'Corsair', pledge_id: '3' },
    { name: 'Gladius', entity_type: 'ship', pledge_id: '4' },
    { name: 'Self-Land Hangar', entity_type: 'decoration' },
  ])
  const r = parseHangar(htf, ships)
  it('lit le nom du vaisseau, pas le surnom', () => {
    assert.deepEqual(r.found.map((f) => [f.ship.slug, f.n]).sort(), [
      ['aegis-gladius', 1],
      ['anvil-arrow', 1],
      ['drake-corsair', 2],
    ])
  })
  it('ignore décorations et composants', () => assert.equal(r.unknown.length, 0))
  it('refuse du texte brut', () => assert.equal(parseHangar('Aegis Gladius', ships).found.length, 0))
})
