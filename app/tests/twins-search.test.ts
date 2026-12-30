import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { foldTwins } from '../src/lib/gear/twins'
import type { Gear } from '../src/lib/gear/types'
import { prepare, search, type Entry } from '../src/lib/search/match'

const piece = (slug: string, over: Partial<Gear> = {}): Gear => ({
  slug,
  uuid: slug,
  name: 'Argus Helmet',
  nameFr: null,
  kind: 'armor',
  piece: 'helmet',
  weight: 'light',
  family: 'Argus',
  variant: null,
  rarity: 'Common',
  manufacturer: 'Virgil',
  image: null,
  thumb: null,
  lootable: false,
  craftable: false,
  event: [],
  shops: [],
  stats: [],
  description: null,
  armor: { reduction: 20, tempMin: -38, tempMax: 68, radiation: 26000, capacity: null },
  weapon: null,
  blueprintFrom: [],
  loot: null,
  ...over,
})

describe('gear twins', () => {
  it('folds the copies of one piece into the one sold, with what each copy knows', () => {
    const { list, alias } = foldTwins([
      piece('argus-helmet', { lootable: true }),
      piece('argus-helmet-2', {
        shops: [{ place: 'A', system: 'Stanton', price: 900 }],
        armor: { reduction: null, tempMin: -38, tempMax: 68, radiation: 26000, capacity: 4 },
      }),
    ])
    assert.equal(list.length, 1)
    assert.equal(list[0].slug, 'argus-helmet-2')
    assert.equal(list[0].lootable, true)
    assert.equal(list[0].armor?.reduction, 20)
    assert.equal(list[0].armor?.capacity, 4)
    assert.equal(alias.get('argus-helmet'), 'argus-helmet-2')
  })

  it('keeps apart namesakes whose figures differ', () => {
    const { list } = foldTwins([
      piece('a'),
      piece('b', { armor: { reduction: 20, tempMin: -31, tempMax: 61, radiation: 26000, capacity: null } }),
      piece('c', { piece: 'core' }),
    ])
    assert.equal(list.length, 3)
  })
})

describe('search ranking', () => {
  const e = (kind: Entry[0], title: string, weight: number): Entry => [kind, title, '', `/${title}`, null, '', weight]
  it('puts a ship typed by its model name before a gun of that exact name', () => {
    const list = [e('part', 'Liberator', 7), e('part', 'Liberator Prime', 7), e('ship', 'Anvil Liberator', 22)].map(prepare)
    assert.equal(search(list, 'libérator')[0].e[1], 'Anvil Liberator')
  })
})
