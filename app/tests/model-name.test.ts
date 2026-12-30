import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { modelName } from '../src/lib/ships/model-name'

describe('nom de modèle pour la recherche RSI', () => {
  it('retire le constructeur', () => {
    assert.equal(modelName('Aegis Gladius'), 'Gladius')
    assert.equal(modelName('Anvil F7C-M Super Hornet'), 'F7C-M Super Hornet')
    assert.equal(modelName('RSI Constellation Andromeda'), 'Constellation Andromeda')
    assert.equal(modelName('Drake Cutlass Black'), 'Cutlass Black')
  })
  it('garde un nom sans constructeur', () => {
    assert.equal(modelName('Pitbull'), 'Pitbull')
    assert.equal(modelName('Origin'), 'Origin')
  })
})
