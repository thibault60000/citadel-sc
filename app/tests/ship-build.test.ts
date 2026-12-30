import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { totals, type BuildData, type BuildPart } from '../src/lib/ships/build'
import { isTheme, partTag, readQuery, shareQuery } from '../src/lib/ships/build-link'
import { advisedTheme, gunKinds, themeFit, themePicks } from '../src/lib/ships/build-themes'

const part = (slug: string, type: BuildPart['type'], stats: BuildPart['stats'], sold = true): BuildPart => ({
  slug,
  name: slug,
  type,
  size: 2,
  maker: null,
  grade: null,
  class: null,
  image: null,
  stats,
  offers: sold ? [{ at: 'stanton/orison', name: 'Orison', system: 'Stanton', pos: { system: 'Stanton' }, href: null, price: 1000 }] : [],
})

const d: BuildData = {
  slug: 'test',
  name: 'Test',
  image: null,
  ship: { size: 3, cargo: 46, career: 'Combat', role: 'Chasseur' },
  shipOffers: [],
  slots: [
    { type: 'gun', size: 2, count: 2, stock: 'g-stock', options: ['g-loot', 'g-best', 'g-stock', 'g-short'] },
    { type: 'shield', size: 2, count: 1, stock: 's-stock', options: ['s-big', 's-stock', 's-quiet'] },
    { type: 'quantum', size: 2, count: 1, stock: 'q-stock', options: ['q-fast', 'q-stock'] },
  ],
  parts: Object.fromEntries(
    [
      part('g-stock', 'gun', { dps: 500, alpha: 50, range: 2000, em: 100, damage: 'Laser Repeater · energy' }),
      part('g-best', 'gun', { dps: 700, alpha: 60, range: 2000, em: 100, damage: 'Ballistic Cannon · physical' }),
      part('g-loot', 'gun', { dps: 2000, alpha: 300, range: 2000 }, false),
      part('g-short', 'gun', { dps: 900, alpha: 900, range: 900 }),
      part('s-stock', 'shield', { hp: 5000, regen: 500, em: 1000 }),
      part('s-big', 'shield', { hp: 8000, regen: 600, em: 3000 }),
      part('s-quiet', 'shield', { hp: 4000, regen: 400, em: 200 }),
      part('q-stock', 'quantum', { qSpeed: 200, qSpool: 5, qFuel: 0.01 }),
      part('q-fast', 'quantum', { qSpeed: 300, qSpool: 6, qFuel: 0.02 }),
    ].map((p) => [p.slug, p]),
  ),
}

describe('ship build', () => {
  it('adds guns and shields per unit, keeps one quantum drive', () => {
    const t = totals(d, {})
    assert.equal(t.dps, 1000)
    assert.equal(t.shieldHp, 5000)
    assert.equal(t.qSpeed, 200)
    assert.equal(t.aim, null)
    assert.equal(totals(d, { 0: 'g-best' }).dps, 1400)
  })

  it('shares a profile as one word, and a retouched one with a few letters', () => {
    const read = (q: string) => readQuery(d, new URLSearchParams(q))
    assert.equal(shareQuery(d, {}, null), '')
    const combat = themePicks(d, 'combat')
    assert.equal(shareQuery(d, combat, 'combat'), 'p=combat')
    assert.deepEqual(read('p=combat'), { picks: combat, base: 'combat' })
    // back to the stock gun on top of the combat build
    const retouched = { ...combat }
    delete retouched[0]
    const q = shareQuery(d, retouched, 'combat')
    assert.equal(q, `p=combat&b=0${partTag('g-stock')}`)
    assert.deepEqual(read(q), { picks: retouched, base: 'combat' })
    assert.equal(isTheme(d, retouched, 'combat'), false)
    // changes on the stock ship, and the parts that no longer fit are dropped
    const mine = { 0: 'g-loot', 2: 'q-fast' }
    assert.deepEqual(read(shareQuery(d, mine, null)).picks, mine)
    assert.deepEqual(read('b=9zzzz.0zzzz').picks, {})
  })

  it('still reads the first links, with whole slugs', () => {
    assert.deepEqual(readQuery(d, new URLSearchParams('b=0.g-best,1.s-big&t=combat')), { picks: { 0: 'g-best', 1: 's-big' }, base: 'combat' })
    assert.deepEqual(readQuery(d, new URLSearchParams('b=0.g-best,2.q-fast,1.q-fast&t=combat')), { picks: { 0: 'g-best', 2: 'q-fast' }, base: null })
  })

  it('narrows a combat build to one kind of gun, and shares it', () => {
    assert.deepEqual(gunKinds(d), ['energy', 'physical'])
    // no ballistic: the strongest sold energy gun is the stock one, nothing to change
    assert.equal(themePicks(d, 'combat', 'energy')[0], undefined)
    assert.equal(themePicks(d, 'combat', 'physical')[0], 'g-best')
    assert.equal(shareQuery(d, themePicks(d, 'combat', 'physical'), 'combat', 'physical'), 'p=combat&w=physical')
    assert.deepEqual(readQuery(d, new URLSearchParams('p=combat&w=physical')), {
      picks: themePicks(d, 'combat', 'physical'),
      base: 'combat',
      weapon: 'physical',
    })
    assert.equal(isTheme(d, themePicks(d, 'combat', 'physical'), 'combat', 'physical'), true)
    // a kind the ship cannot take is left out
    assert.equal(readQuery(d, new URLSearchParams('p=combat&w=distortion')).weapon, undefined)
  })

  it('combat takes the strongest sold gun at good range, furtif the quietest parts and leaves the guns', () => {
    const combat = themePicks(d, 'combat')
    assert.equal(combat[0], 'g-best')
    assert.equal(combat[1], 's-big')
    assert.equal(combat[2], undefined)
    assert.deepEqual(themePicks(d, 'furtif'), { 1: 's-quiet' })
    assert.equal(themePicks(d, 'transport')[2], 'q-fast')
  })

  it('offers only the profiles that fit the ship', () => {
    const fighter = { ...d, ship: { size: 2, cargo: 0, career: 'Combat', role: 'Chasseur léger' } }
    assert.deepEqual(themeFit(fighter, 'transport'), { ok: false, why: 'Pas de soute' })
    assert.equal(themeFit({ ...d, ship: { size: 2, cargo: 12, career: 'Combat', role: null } }, 'transport').ok, false)
    assert.equal(themeFit({ ...d, ship: { size: 2, cargo: 8, career: 'Transporter', role: null } }, 'transport').ok, true)
    assert.equal(themeFit({ ...d, ship: { size: 6, cargo: 900, career: 'Combat', role: null } }, 'furtif').ok, false)
    assert.equal(themeFit({ ...d, slots: d.slots.filter((s) => s.type !== 'quantum') }, 'exploration').ok, false)
    assert.equal(themeFit({ ...d, slots: d.slots.filter((s) => s.type !== 'gun') }, 'combat').ok, false)
    assert.equal(advisedTheme(d), 'combat')
    assert.equal(advisedTheme({ ...d, ship: { size: 2, cargo: 0, career: 'Combat', role: 'Chasseur furtif' } }), 'furtif')
    // a hand-made link with a profile that does not fit: the profile is left out
    assert.equal(readQuery(fighter, new URLSearchParams('p=transport')).base, null)
  })
})
