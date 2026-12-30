import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fits } from '../src/lib/ships/upgrades'
import type { Ship, LoadoutItem } from '../src/lib/ships/types'
import type { ShipComponent } from '../src/lib/play/types'

const gun = (over: Partial<ShipComponent>) => ({ type: 'gun', size: 2, slug: 'g', ...over }) as ShipComponent
const ship = (portTags?: string[]) => ({ portTags }) as unknown as Ship
const port = (need?: string[]) => ({ size: 2, count: 1, need }) as unknown as LoadoutItem

describe('compatibilité des pièces réservées', () => {
  const gvsr = gun({ tags: ['VanguardNose'], req: ['AEGS_Vanguard_Base', 'VanguardNose'] })
  it('GVSR refusé sur une Reliant, accepté sur le nez d’un Vanguard', () => {
    assert.equal(fits(gvsr, 'gun', port(), ship(['MISC_Reliant_Base']), undefined), false)
    assert.equal(fits(gvsr, 'gun', port(['VanguardNose']), ship(['AEGS_Vanguard_Base']), undefined), true)
  })
  it('une arme libre va partout', () => {
    assert.equal(fits(gun({}), 'gun', port(), ship(['MISC_Reliant_Base']), undefined), true)
  })
  it('un port qui exige un tag refuse les pièces sans ce tag', () => {
    assert.equal(fits(gun({}), 'gun', port(['PDC']), ship(), undefined), false)
    assert.equal(fits(gun({ tags: ['PDC'] }), 'gun', port(['PDC']), ship(), undefined), true)
  })
})
