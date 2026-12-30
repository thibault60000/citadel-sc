import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  commodityValues,
  itemValues,
  mergeHistory,
  parseHistory,
  record,
  roundPrice,
  serializeHistory,
  terminalKey,
  trimHistory,
  type HistoryFile,
} from '../src/lib/prices/history'

describe('record', () => {
  it('keeps a point only when the price moves, the last day seen moves on', () => {
    let s = record(undefined, 10, [100])
    s = record(s, 11, [100])
    s = record(s, 12, [120])
    s = record(s, 13, [120])
    assert.deepEqual(s, {
      l: 13,
      p: [
        [10, 100],
        [12, 120],
      ],
    })
  })
  it('rewrites the same day, and drops it when it comes back to the price before', () => {
    let s = record(undefined, 10, [100])
    s = record(s, 11, [110])
    assert.deepEqual(s.p.at(-1), [11, 110])
    s = record(s, 11, [105])
    assert.deepEqual(s.p.at(-1), [11, 105])
    s = record(s, 11, [100])
    assert.deepEqual(s, { l: 11, p: [[10, 100]] })
  })
  it('never lets an older snapshot rewrite the past', () => {
    const s = record(record(undefined, 10, [100]), 12, [120])
    assert.equal(record(s, 11, [90]), s)
  })
  it('rounds the prices and keeps the days without one', () => {
    assert.deepEqual(record(undefined, 5, [1234.4, 12.345, 1.2345, null]).p, [[5, 1234, 12.3, 1.23, null]])
    assert.equal(roundPrice(Number.NaN), null)
  })
})

describe('day values', () => {
  it('sums up a commodity: cheapest buy, average buy, best sell, average sell', () => {
    assert.deepEqual(commodityValues([{ price: 10 }, { price: 20 }], [{ price: 30 }, { price: 50 }]), [10, 15, 50, 40])
    assert.deepEqual(commodityValues([], [{ price: 30 }]), [null, null, 30, 30])
  })
  it('sums up an item from its shops, the free ones aside', () => {
    assert.deepEqual(itemValues([300, 100, 0, 200]), [100, 200])
    assert.deepEqual(itemValues([]), [null, null])
    // one report ten times too low does not become the cheapest shop
    assert.deepEqual(itemValues([20155, 21000, 2120, 22000]), [20155, 21051.666666666668])
  })
  it('keys a terminal by its name and its place', () => {
    assert.equal(terminalKey('steel', 'buy', 'Everus Harbor', 'Everus Harbor'), 'steel.buy.everus-harbor')
    assert.equal(terminalKey('copper', 'sell', 'Stanton Gateway', 'Stanton Gateway (Pyro)'), 'copper.sell.stanton-gateway-stanton-gateway-pyro')
  })
})

describe('trimHistory', () => {
  it('drops the series not seen in the window and folds an older start into its first day', () => {
    const f: HistoryFile = {
      seen: 1,
      series: {
        gone: { l: 5, p: [[1, 10]] },
        kept: {
          l: 30,
          p: [
            [2, 10],
            [8, 12],
            [25, 14],
          ],
        },
        exact: {
          l: 30,
          p: [
            [8, 12],
            [21, 13],
          ],
        },
      },
    }
    const t = trimHistory(f, 30, 10)
    assert.deepEqual(Object.keys(t.series).sort(), ['exact', 'kept'])
    assert.deepEqual(t.series.kept.p, [
      [21, 12],
      [25, 14],
    ])
    assert.deepEqual(t.series.exact.p, [[21, 13]])
  })
})

describe('mergeHistory', () => {
  it('keeps every series and day of main and of the data branch, the newest copy winning a shared day', () => {
    const main: HistoryFile = {
      seen: 100,
      series: {
        a: {
          l: 12,
          p: [
            [10, 1],
            [12, 2],
          ],
        },
        onlyMain: { l: 3, p: [[3, 9]] },
      },
    }
    const branch: HistoryFile = {
      seen: 200,
      series: {
        a: {
          l: 14,
          p: [
            [10, 1],
            [12, 3],
            [14, 4],
          ],
        },
        onlyBranch: { l: 4, p: [[4, 7]] },
      },
    }
    const m = mergeHistory(main, branch)
    assert.equal(m.seen, 200)
    assert.deepEqual(m.series.a, {
      l: 14,
      p: [
        [10, 1],
        [12, 3],
        [14, 4],
      ],
    })
    assert.deepEqual(Object.keys(m.series).sort(), ['a', 'onlyBranch', 'onlyMain'])
    // the order of the arguments does not matter, the seen dates decide
    assert.deepEqual(mergeHistory(branch, main), m)
  })
  it('drops the points a merge makes redundant', () => {
    const a: HistoryFile = { seen: 1, series: { x: { l: 5, p: [[1, 10]] } } }
    const b: HistoryFile = {
      seen: 2,
      series: {
        x: {
          l: 6,
          p: [
            [3, 10],
            [6, 11],
          ],
        },
      },
    }
    assert.deepEqual(mergeHistory(a, b).series.x.p, [
      [1, 10],
      [6, 11],
    ])
  })
})

describe('file', () => {
  it('writes one line per series and reads it back', () => {
    const f: HistoryFile = { seen: 42, series: { b: { l: 2, p: [[2, 5]] }, a: { l: 1, p: [[1, null, 3]] } } }
    const text = serializeHistory(f)
    assert.equal(text.split('\n').filter((l) => l.startsWith('    "')).length, 2)
    assert.ok(text.indexOf('"a"') < text.indexOf('"b"'))
    assert.deepEqual(parseHistory(text), f)
    assert.deepEqual(parseHistory(serializeHistory({ seen: 0, series: {} })), { seen: 0, series: {} })
    assert.equal(parseHistory('{broken'), null)
    assert.equal(parseHistory('{"seen": 1}'), null)
  })
})
