import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fixPieceNames, makerBrands, pieceName, sameItemName, withBrand, withWeaponType, wrongPieceWord } from '../src/lib/item-names'

describe('item names', () => {
  it('says what a gun named by its model only is', () => {
    assert.equal(withWeaponType('Liberator', 'Rocket Pod'), 'Liberator Rocket Pod')
    assert.equal(withWeaponType('SF7B', 'Ballistic Gatling'), 'SF7B Ballistic Gatling')
    assert.equal(withWeaponType('M9A Cannon', 'Laser Cannon'), 'M9A Cannon')
    assert.equal(withWeaponType('Liberator', null), 'Liberator')
  })

  it('tells one item under two names from two items', () => {
    assert.ok(sameItemName('Singe-1', 'Singe Cannon (S1)'))
    assert.ok(sameItemName('SW16BR1', 'SW16BR1 “Buzzsaw” Repeater'))
    assert.ok(sameItemName("'WASP'", "'WASP' Repeater"))
    assert.ok(!sameItemName('Axiom L-22 Repeater', 'ATVS Repeater'))
    assert.ok(!sameItemName('Exodus-10 Laser Beam', 'Deadbolt VI Cannon'))
  })

  it('names an armour piece after the piece it is', () => {
    assert.equal(pieceName('ADP-mk4 Core Justified', 'helmet'), 'ADP-mk4 Helmet Justified')
    assert.equal(pieceName('Argus Helmet', 'helmet'), 'Argus Helmet')
    assert.ok(wrongPieceWord('Antium Core Jet', 'helmet'))
    assert.ok(!wrongPieceWord('Pembroke Exploration Suit', 'undersuit'))
    const helmet = { name: 'Antium Helmet Maroon', piece: 'helmet' }
    const arms = { name: 'Antium Helmet Jet', piece: 'arms' }
    const fixed = fixPieceNames([
      { item: helmet, cls: 'qrt_specialist_heavy_helmet_01_01_13' },
      { item: arms, cls: 'qrt_specialist_heavy_arms_01_01_13' },
    ])
    assert.equal(fixed.get(arms), 'Antium Arms Maroon')
    assert.equal(fixed.has(helmet), false)
  })
})

describe('ship names', () => {
  const brands = new Map([
    ['Drake Interplanetary', 'Drake'],
    ['Argo Astronautics', 'Argo'],
    ['Consolidated Outland', 'C.O.'],
  ])
  const all = new Set([...brands.values(), 'Esperia'])
  it('puts the maker in front, in its usual spelling', () => {
    assert.equal(withBrand('Cutlass Black PYAM Exec', 'Drake', all), 'Drake Cutlass Black PYAM Exec')
    assert.equal(withBrand('ARGO MOLE Alliance', 'Argo', all), 'Argo MOLE Alliance')
    assert.equal(withBrand('C.O. Nomad', 'C.O.', all), 'C.O. Nomad')
    assert.equal(withBrand('Module de commande Drake', 'Drake', all), 'Module de commande Drake')
    assert.equal(withBrand('Esperia Glaive', 'Vanduul', all), 'Esperia Glaive')
  })
  it('finds the name each maker goes by', () => {
    const b = makerBrands([
      { maker: 'Banu Souli', code: 'BANU', name: 'Argo ATLS IKTI' },
      { maker: 'Banu Souli', code: 'BANU', name: 'Argo ATLS GEO IKTI' },
      { maker: 'Banu Souli', code: 'BANU', name: 'Banu Defender' },
      { maker: 'Musashi Industrial and Starflight Concern', code: 'MISC', name: 'MISC Freelancer' },
      { maker: 'Drake Interplanetary', name: 'Drake Cutlass Black' },
      { maker: 'Drake Interplanetary', name: 'Drake Vulture' },
      { maker: 'Drake Interplanetary', name: 'Corsair PYAM Exec' },
    ])
    assert.equal(b.get('Drake Interplanetary'), 'Drake')
    assert.equal(b.get('Banu Souli'), 'Banu')
    assert.equal(b.get('Musashi Industrial and Starflight Concern'), 'MISC')
  })
})
