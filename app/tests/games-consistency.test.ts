import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dailyPick, STABLE_FROM } from '../src/lib/games/pick'
import { roleClue } from '../src/lib/games/role'
import { sameCareer, sameMakers } from '../src/lib/ships/same-names'
import crypto from 'node:crypto'

const hash = (t: string) => crypto.createHmac('sha256', 'test').update(t).digest('base64url')
const pool = (n: number) => Array.from({ length: n }, (_, i) => ({ slug: `ship-${i}` }))
const days = (from: string, n: number) =>
  Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10))

describe('daily pick', () => {
  it('keeps the day’s answer when a ship joins or leaves the pool', () => {
    const base = pool(200)
    const day = days(STABLE_FROM, 40)[39]
    const before = dailyPick(base, day, hash).slug
    let moved = 0
    for (let i = 0; i < 50; i++) {
      const more = [...base, { slug: `new-${i}` }]
      if (dailyPick(more, day, hash).slug !== before) moved++
    }
    // a pick by position moved every time
    assert.ok(moved <= 5, `moved ${moved} times out of 50`)
    const fewer = base.filter((s) => s.slug !== (before === 'ship-0' ? 'ship-1' : 'ship-0'))
    assert.equal(dailyPick(fewer, day, hash).slug, before)
  })

  it('brings no ship back within two thirds of the pool', () => {
    const p = pool(30)
    const picks = days(STABLE_FROM, 60).map((d) => dailyPick(p, d, hash).slug)
    for (let i = 0; i < picks.length; i++) assert.ok(!picks.slice(Math.max(0, i - 20), i).includes(picks[i]))
  })

  it('keeps the old pick before the switch', () => {
    const p = pool(10)
    const index = Math.round(Date.parse('2026-12-01T00:00:00Z') / 86_400_000)
    const round = Math.floor(index / p.length)
    const order = [...p].sort((a, b) => hash(`${round}|${a.slug}`).localeCompare(hash(`${round}|${b.slug}`)))
    assert.equal(dailyPick(p, '2026-12-01', hash).slug, order[index % p.length].slug)
  })
})

describe('role clue', () => {
  it('needs a word of the trade, not a weight', () => {
    assert.equal(roleClue('Chasseur léger', 'Chasseur lourd'), 'near')
    assert.equal(roleClue('Chasseur léger', 'Fret léger'), 'miss')
    assert.equal(roleClue('Minage moyen', 'Salvage moyen'), 'miss')
    assert.equal(roleClue('Fret / Minage', 'Minage / Fret'), 'hit')
  })
})

describe('same names', () => {
  it('reads one career for two spellings', () => {
    assert.equal(sameCareer('Multi'), 'Multi-Role')
    assert.equal(sameCareer('Ground Vehicle'), 'Ground')
    assert.equal(sameCareer('Combat'), 'Combat')
  })

  it('gives one maker one name, and keeps apart makers that share a code', () => {
    const all = [
      { manufacturer: 'Crusader Industries', makerCode: 'CRUS' },
      { manufacturer: 'Crusader Industries', makerCode: 'CRUS' },
      { manufacturer: 'Crusader', makerCode: 'CRUS' },
      { manufacturer: 'crusader  industries ', makerCode: null },
      { manufacturer: 'Roberts Space Industries', makerCode: 'RSI' },
      { manufacturer: 'RSI', makerCode: 'RSI' },
      { manufacturer: 'Vanduul', makerCode: 'VNCL' },
      { manufacturer: 'Vanduul', makerCode: 'VNCL' },
      { manufacturer: 'Esperia', makerCode: 'VNCL' },
    ]
    sameMakers(all)
    assert.deepEqual(
      all.map((s) => s.manufacturer),
      [
        'Crusader Industries',
        'Crusader Industries',
        'Crusader Industries',
        'Crusader Industries',
        'Roberts Space Industries',
        'Roberts Space Industries',
        'Vanduul',
        'Vanduul',
        'Esperia',
      ],
    )
  })
})
