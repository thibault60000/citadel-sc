import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  crossCheckShip,
  crossCheckStats,
  findMatrixRow,
  type FleetyardsShipRow,
  type ScunpackedShipRow,
  type ShipMatrixRow,
  type ShownStats,
} from '../src/lib/ships/crosscheck'

const shown = (o: Partial<ShownStats> = {}): ShownStats => ({
  className: 'DRAK_Cutlass_Black',
  makerCode: 'DRAK',
  nameEn: 'Drake Cutlass Black',
  scmSpeed: 210,
  maxSpeed: 1180,
  length: 38,
  beam: 26,
  height: 10,
  mass: 100_000,
  cargo: 46,
  crew: 2,
  ...o,
})
const fy = (o: Partial<FleetyardsShipRow> = {}): FleetyardsShipRow => ({
  className: 'drak_cutlass_black',
  slug: 'drak-cutlass-black',
  name: 'Cutlass Black',
  makerCode: 'DRAK',
  inGame: true,
  ground: false,
  cargo: 46,
  crew: 2,
  scmSpeed: 210,
  maxSpeed: 1180,
  mass: 101_000,
  length: 38,
  beam: 26,
  height: 10,
  updatedAt: null,
  ...o,
})
const rsi = (o: Partial<ShipMatrixRow> = {}): ShipMatrixRow => ({
  makerCode: 'DRAK',
  name: 'Cutlass Black',
  scmSpeed: 210,
  afterburnerSpeed: 1180,
  beam: 26,
  length: 38,
  height: 10,
  mass: 100_000,
  cargoCapacity: 46,
  crewMin: 1,
  crewMax: 2,
  productionStatus: null,
  timeModified: null,
  ...o,
})
const game = (o: Partial<ScunpackedShipRow> = {}): ScunpackedShipRow => ({
  className: 'DRAK_Cutlass_Black',
  makerCode: 'DRAK',
  name: 'Drake Cutlass Black',
  scmSpeed: 210,
  maxSpeed: 1180,
  width: 26,
  length: 38,
  height: 10,
  mass: 100_000,
  cargo: 46,
  crew: 2,
  ...o,
})

describe('ships cross-check', () => {
  it('joins FleetYards and the game reading by class name, whatever the case', () => {
    const c = crossCheckShip(shown(), { matrix: [], scunpacked: [game()], fleetyards: [fy()] })!
    assert.deepEqual(c.matched, { fleetyards: true, rsi: false, game: true })
    assert.equal(c.verdict, 'recoupe')
  })
  it('never joins the game reading by a name suffix', () => {
    const other = game({ className: 'DRAK_Cutlass_Black_PIR', name: 'Drake Cutlass Black' })
    const c = crossCheckShip(shown(), { matrix: [], scunpacked: [other], fleetyards: [] })
    assert.equal(c, null)
  })
  it('the maker sheet repeating the game box confirms no size', () => {
    const c = crossCheckShip(shown(), { matrix: [rsi()], scunpacked: [game()], fleetyards: [] })!
    for (const f of ['length', 'beam', 'height'] as const) assert.ok(!c.confirmed.includes(f))
    assert.ok(c.confirmed.includes('scmSpeed'))
  })
  it('the game reading alone confirms nothing: same origin as the shown values', () => {
    const c = crossCheckShip(shown(), { matrix: [], scunpacked: [game()], fleetyards: [] })!
    assert.equal(c.agree, 0)
    assert.equal(c.verdict, null)
    assert.deepEqual(c.tally.game, [8, 8])
  })
  it('applies the field tolerances: mass 2 %, dims 5 %, speeds 1 %, cargo exact', () => {
    const src = (o: Partial<FleetyardsShipRow>) => ({ matrix: [], scunpacked: [], fleetyards: [fy(o)] })
    assert.ok(crossCheckShip(shown(), src({ mass: 101_900 }))!.confirmed.includes('mass'))
    assert.equal(crossCheckShip(shown(), src({ mass: 103_000 }))!.fields.mass?.status, 'diverge')
    assert.ok(crossCheckShip(shown(), src({ length: 39.5 }))!.confirmed.includes('length'))
    // the game's hangar box and a measure in flight part on sound ships: known, never held against the ship
    assert.equal(crossCheckShip(shown(), src({ length: 41 }))!.fields.length?.status, 'known')
    assert.equal(crossCheckShip(shown(), src({ length: 41 }))!.verdict, 'recoupe')
    assert.equal(crossCheckShip(shown(), src({ scmSpeed: 214 }))!.fields.scmSpeed?.status, 'diverge')
    assert.equal(crossCheckShip(shown(), src({ cargo: 47 }))!.fields.cargo?.status, 'diverge')
    assert.equal(crossCheckShip(shown(), src({ cargo: 47 }))!.verdict, 'a-verifier')
  })
  it('one independent reading agreeing is enough, and crew gaps are known, not held against the ship', () => {
    const c = crossCheckShip(shown(), { matrix: [rsi({ mass: 48_552, crewMax: 3 })], scunpacked: [], fleetyards: [fy({ crew: 4 })] })!
    assert.ok(c.confirmed.includes('mass'))
    assert.equal(c.fields.crew?.status, 'known')
    assert.equal(c.verdict, 'recoupe')
  })
  it('accepts dimensions with swapped axes (small vehicles on the maker sheet)', () => {
    const c = crossCheckShip(shown({ length: 3.2, beam: 1.6, height: 1.6 }), {
      matrix: [rsi({ length: 1.6, beam: 3.2, height: 1.6 })],
      scunpacked: [],
      fleetyards: [],
    })!
    assert.ok(['length', 'beam', 'height'].every((f) => c.confirmed.includes(f as 'length')))
  })
  it('treats a zero on the maker sheet as no figure', () => {
    const c = crossCheckShip(shown({ cargo: 0 }), { matrix: [rsi({ mass: 0, cargoCapacity: 0 })], scunpacked: [], fleetyards: [] })!
    assert.equal(c.fields.mass, undefined)
    assert.ok(c.confirmed.includes('cargo'))
  })
  it('matches the maker sheet by exact name before a suffix', () => {
    const rows = [rsi({ name: 'F7C' }), rsi({ name: 'Hornet F7C Mk II' })].map((r) => ({ ...r, makerCode: 'ANVL' }))
    assert.equal(findMatrixRow('ANVL', 'Anvil Hornet F7C Mk II', rows)?.name, 'Hornet F7C Mk II')
    assert.equal(findMatrixRow('ANVL', 'Anvil Lightning', rows), undefined)
  })
  it('sums agreement over the fleet', () => {
    const a = crossCheckShip(shown(), { matrix: [rsi()], scunpacked: [game()], fleetyards: [fy({ cargo: 50 })] })
    const st = crossCheckStats([{ crossCheck: a }, { crossCheck: null }])
    assert.equal(st.ships, 2)
    assert.equal(st.checked, 1)
    assert.equal(st.byReference.fleetyards.ships, 1)
    assert.equal(st.byReference.fleetyards.compared, 8)
    assert.equal(st.byReference.fleetyards.agree, 7)
    assert.equal(st.byField.cargo?.agree, 1)
  })
})
