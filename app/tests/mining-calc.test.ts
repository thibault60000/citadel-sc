import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { MiningGadget, MiningLaser, MiningModule } from '../src/lib/mining/gear-types'
import { breakCheck, laserStats, setupStats } from '../src/lib/mining/loadout'
import { compareMethods, METHODS } from '../src/lib/mining/refining'
import { decodeSplit, encodeSplit, splitHaul } from '../src/lib/mining/split'

const laser = (p: Partial<MiningLaser>): MiningLaser =>
  ({
    slug: 'l',
    name: 'L',
    size: 0,
    manufacturer: null,
    image: null,
    powerMin: 100,
    powerMax: 1000,
    extractPower: null,
    optimalRange: null,
    maxRange: null,
    resistance: null,
    instability: null,
    optimalWindow: null,
    optimalRate: null,
    shatter: null,
    inert: null,
    moduleSlots: 2,
    price: 1000,
    shops: [],
    ...p,
  }) as MiningLaser
const mod = (p: Partial<MiningModule>): MiningModule =>
  ({
    slug: 'm',
    name: 'M',
    kind: 'passive',
    manufacturer: null,
    image: null,
    power: null,
    extractPower: null,
    resistance: null,
    instability: null,
    optimalWindow: null,
    optimalRate: null,
    shatter: null,
    inert: null,
    overcharge: null,
    uses: null,
    duration: null,
    price: 100,
    shops: [],
    ...p,
  }) as MiningModule
const gadget = (p: Partial<MiningGadget>): MiningGadget =>
  ({
    slug: 'g',
    name: 'G',
    manufacturer: null,
    image: null,
    resistance: null,
    instability: null,
    optimalWindow: null,
    optimalRate: null,
    shatter: null,
    cluster: null,
    price: 500,
    shops: [],
    ...p,
  }) as MiningGadget

describe('mining setups', () => {
  it('adds up the modules of one laser, then multiplies by the laser', () => {
    const l = laserStats(laser({ resistance: 25 }), [mod({ resistance: -15.5 }), mod({ resistance: -15.5 })])
    assert.equal(Math.round(l.resistance * 1000) / 1000, Math.round(1.25 * 0.69 * 1000) / 1000)
    const p = laserStats(laser({}), [mod({ power: 35 }), mod({ power: 15 })])
    assert.equal(p.powerMax, 1500)
  })
  it('adds the lasers’ power, multiplies their modifiers and the gadget’s', () => {
    const a = laserStats(laser({ resistance: -30 }), [])
    const b = laserStats(laser({ resistance: -30 }), [])
    const s = setupStats([a, b], gadget({ resistance: -50 }))
    assert.equal(s.powerMax, 2000)
    assert.equal(Math.round(s.resistance * 1000), Math.round(0.7 * 0.7 * 0.5 * 1000))
  })
  it('tells whether a rock breaks', () => {
    const s = setupStats([laserStats(laser({ powerMax: 3000, powerMin: 100 }), [])], null)
    // 8000 kg at 20 %: 8000 / 0.8 / 5 = 2000
    const c = breakCheck(s, { mass: 8000, resistance: 20, instability: 50 }, null)
    assert.equal(c.required, 2000)
    assert.equal(c.verdict, 'ok')
    assert.equal(c.band, 'stable')
    assert.equal(breakCheck(s, { mass: 20000, resistance: 20, instability: 50 }, null).verdict, 'no')
    assert.equal(breakCheck(s, { mass: 1000, resistance: 100, instability: 50 }, null).required, null)
  })
  it('does not count twice a gadget the scan already saw', () => {
    const g = gadget({ resistance: -50 })
    const s = setupStats([laserStats(laser({}), [])], g)
    assert.equal(breakCheck(s, { mass: 1000, resistance: 40, instability: 0 }, g).resistance, 20)
    assert.equal(breakCheck(s, { mass: 1000, resistance: 40, instability: 0, gadgetScanned: true }, g).resistance, 40)
  })
})

describe('refining methods', () => {
  it('ranks the high yield methods first when time does not count', () => {
    const rows = compareMethods(32, 200_000).sort((a, b) => b.net - a.net)
    assert.ok(['dinyx', 'ferron', 'pyrometric'].includes(rows[0].m.id))
    assert.equal(rows[0].vsBest, 0)
    assert.equal(METHODS.length, 9)
  })
  it('scales time and fee with the batch, and takes the refinery bonus', () => {
    const [a] = compareMethods(64, 1000).filter((r) => r.m.id === 'xcr')
    assert.equal(a.minutes, 96)
    const plain = compareMethods(32, 1000).find((r) => r.m.id === 'dinyx')!
    const bonus = compareMethods(32, 1000, 10).find((r) => r.m.id === 'dinyx')!
    assert.equal(Math.round((bonus.refined / plain.refined) * 100), 110)
  })
})

describe('crew split', () => {
  it('pays back the costs, then fixed, percent and shares, and spreads the transfer fee', () => {
    const r = splitHaul(
      1_000_000,
      [
        { name: 'A', kind: 'share', value: 1, expenses: 100_000 },
        { name: 'B', kind: 'share', value: 1, expenses: 0 },
      ],
      0,
      0,
    )
    assert.deepEqual(
      r.lines.map((l) => [l.earned, l.back, l.send]),
      [
        [450_000, 100_000, 0],
        [450_000, 0, 450_000],
      ],
    )
    const fixed = splitHaul(
      1000,
      [
        { name: 'A', kind: 'fixed', value: 100, expenses: 0 },
        { name: 'B', kind: 'percent', value: 50, expenses: 0 },
        { name: 'C', kind: 'share', value: 1, expenses: 0 },
      ],
      0,
      0,
    )
    assert.deepEqual(
      fixed.lines.map((l) => l.earned),
      [100, 450, 450],
    )
    const fee = splitHaul(1_000_000, [
      { name: 'A', kind: 'share', value: 1, expenses: 0 },
      { name: 'B', kind: 'share', value: 1, expenses: 0 },
    ])
    assert.ok(fee.fees > 2000 && fee.fees < 2600)
    assert.equal(fee.lines[0].earned, fee.lines[1].earned)
  })
  it('fits in a link and reads back', () => {
    const members = [
      { name: 'Équipe & co', kind: 'percent' as const, value: 10, expenses: 500 },
      { name: 'B', kind: 'share' as const, value: 2, expenses: 0 },
    ]
    const back = decodeSplit(encodeSplit(123456, members, 1))
    assert.deepEqual(back, { total: 123456, seller: 1, members })
    assert.equal(decodeSplit('x!y'), null)
  })
})
