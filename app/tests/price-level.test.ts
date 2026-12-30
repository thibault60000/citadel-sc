import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { itemPriceNote, priceAgeDays, staleItemPrice } from '../src/lib/quality/price-age'
import { crossReading, priceLevel, priceLevelLabel, stale, worstPriceLevel } from '../src/lib/trade/plan'
import type { TradeSpot } from '../src/lib/trade/types'

const DAY = 86400
const NOW = 1_800_000_000
const spot = (o: Partial<TradeSpot> = {}): TradeSpot => ({ terminal: 't', place: 'p', system: 'Stanton', price: 100, scu: 10, ...o })

describe('priceLevel', () => {
  it('a recent price close to its average is fine', () => {
    assert.equal(priceLevel(spot({ avg: 105, seen: NOW - DAY }), NOW), 'ok')
    assert.equal(priceLevel(spot(), NOW), 'ok')
  })
  it('flags a gap to the recent average: notable past 15 %, suspect past 35 %', () => {
    assert.equal(priceLevel(spot({ avg: 120 }), NOW), 'notable')
    assert.equal(priceLevel(spot({ avg: 200 }), NOW), 'suspect')
  })
  it('a price nobody confirmed for 10 days is to be checked in game', () => {
    assert.equal(stale(spot({ seen: NOW - 11 * DAY }), NOW), true)
    assert.equal(priceLevel(spot({ seen: NOW - 11 * DAY, avg: 100 }), NOW), 'suspect')
    assert.equal(stale(spot({ seen: NOW - 9 * DAY }), NOW), false)
  })
  it('labels and ranks the levels', () => {
    assert.equal(priceLevelLabel('ok'), null)
    assert.equal(priceLevelLabel('suspect'), 'Prix à vérifier en jeu')
    assert.equal(worstPriceLevel('notable', 'ok'), 'notable')
    assert.equal(worstPriceLevel('notable', 'suspect'), 'suspect')
  })
})

describe('crossReading (SC Trade Tools)', () => {
  it('a recent same price confirms, even an old or off-average one', () => {
    const s = spot({ seen: NOW - 20 * DAY, avg: 200, check: { price: 104, at: NOW - DAY } })
    assert.equal(crossReading(s, NOW), 'agree')
    assert.equal(priceLevel(s, NOW), 'ok')
  })
  it('a newer different price says it moved: notable past 15 %, suspect past 35 %', () => {
    assert.equal(crossReading(spot({ seen: NOW - 3 * DAY, check: { price: 120, at: NOW - DAY } }), NOW), 'moved')
    assert.equal(priceLevel(spot({ seen: NOW - 3 * DAY, check: { price: 120, at: NOW - DAY } }), NOW), 'notable')
    assert.equal(priceLevel(spot({ seen: NOW - 3 * DAY, check: { price: 150, at: NOW - DAY } }), NOW), 'suspect')
  })
  it('ignores an older reading, an old one and an ocr slip', () => {
    assert.equal(crossReading(spot({ seen: NOW - DAY, check: { price: 130, at: NOW - 2 * DAY } }), NOW), null)
    assert.equal(crossReading(spot({ check: { price: 100, at: NOW - 20 * DAY } }), NOW), null)
    assert.equal(crossReading(spot({ seen: NOW - 3 * DAY, check: { price: 640, at: NOW - DAY } }), NOW), null)
    assert.equal(priceLevel(spot({ seen: NOW - DAY, check: { price: 640, at: NOW } }), NOW), 'ok')
  })
})

describe('component and armour price age', () => {
  it('warns past 30 days, says nothing without a date', () => {
    assert.equal(priceAgeDays(NOW - 45 * DAY, NOW), 45)
    assert.equal(staleItemPrice(NOW - 45 * DAY, NOW), true)
    assert.equal(staleItemPrice(NOW - 20 * DAY, NOW), false)
    assert.equal(itemPriceNote(undefined, NOW), null)
    assert.equal(itemPriceNote(NOW - 45 * DAY, NOW), 'Prix relevé il y a 45 jours : à vérifier en jeu')
  })
})
