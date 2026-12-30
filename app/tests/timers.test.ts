import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PAGE_TIMERS, TIMERS, timerDef } from '../src/lib/timers/catalog'
import { allDefs, customDef, withOverride } from '../src/lib/timers/custom'
import { clock, globalRun, phasesOf, timerState } from '../src/lib/timers/store'

const MIN = 60_000

describe('timer catalogue', () => {
  it('has unique ids, sources for every real timer and pages that exist', () => {
    const ids = TIMERS.map((t) => t.id)
    assert.equal(new Set(ids).size, ids.length)
    for (const t of TIMERS) {
      assert.ok(t.s || t.phases?.length, `${t.id} has a length`)
      if (t.id !== 'free') assert.ok(t.sources.length >= 2, `${t.id} has two sources`)
    }
    for (const list of Object.values(PAGE_TIMERS)) for (const id of list) assert.ok(timerDef(id), id)
  })
})

describe('executive hangar', () => {
  const def = timerDef('exec-hangar')!
  const run = globalRun(def, {})
  it('turns in 185 min and 350 ms', () => {
    assert.equal(Math.round(phasesOf(def).reduce((n, p) => n + p.s, 0) * 1000), 185 * MIN + 350)
  })
  it('opens when the reference tools say (exec.xyxyll.com, cztimer.com)', () => {
    // their next opening after noon UTC on 24 October 2026: 14:27:49
    const noon = Date.UTC(2026, 9, 24, 12)
    const st = timerState(def, run, noon)
    assert.equal(new Date(noon + st.left * 1000).toISOString().slice(0, 19), '2026-10-24T14:27:49')
  })
  it('reads the lights phase by phase', () => {
    const open = Date.UTC(2026, 9, 17, 15, 57, 30, 419)
    assert.equal(timerState(def, run, open + 1000).phase?.label, 'Ouvert · 5 voyants verts')
    assert.equal(timerState(def, run, open + 13 * MIN).phase?.label, 'Ouvert · 4 voyants verts')
    assert.equal(timerState(def, run, open + 62 * MIN).phase?.label, 'Coupure · alarme')
    assert.equal(timerState(def, run, open + 66 * MIN).phase?.label, 'Fermé · 5 voyants rouges')
    assert.equal(timerState(def, run, open + 184 * MIN).phase?.label, 'Fermé · 4 verts, 1 rouge')
  })
})

describe('player timers', () => {
  it('counts a single countdown down to ready', () => {
    const def = timerDef('printer-red')!
    const run = { key: 'k', def: def.id, at: 0 }
    assert.equal(timerState(def, run, 10 * MIN).left, 20 * 60)
    assert.equal(timerState(def, run, 30 * MIN).done, true)
  })
  it('keeps the duration the player gave', () => {
    const def = timerDef('refinery')!
    const run = { key: 'k', def: def.id, at: 0, s: 3600 }
    assert.equal(timerState(def, run, 30 * MIN).left, 1800)
  })
  it('loops the vault door: open 1 min, shut 20', () => {
    const def = timerDef('ruin-vault')!
    const run = { key: 'k', def: def.id, at: 0 }
    assert.equal(timerState(def, run, 30_000).phase?.label, 'Porte ouverte')
    assert.equal(timerState(def, run, 5 * MIN).phase?.label, 'Porte fermée')
    assert.equal(timerState(def, run, 20 * MIN + 45_000).phase?.label, 'Lumières bleues')
    assert.equal(timerState(def, run, 21 * MIN + 10_000).phase?.label, 'Porte ouverte')
  })
  it('writes the time', () => {
    assert.equal(clock(95), '1:35')
    assert.equal(clock(3725), '1:02:05')
  })
})

describe('the player’s own timers', () => {
  it('turns a countdown or steps into a timer of the « Mes minuteurs » group', () => {
    const one = customDef({ id: 'u-abcd', name: 'Ma boucle', s: 900 })
    assert.equal(one.group, 'mine')
    assert.equal(one.own, true)
    assert.equal(timerState(one, { key: 'k', def: one.id, at: 0, s: 900 }, 5 * MIN).left, 600)
    const loop = customDef({
      id: 'u-efgh',
      name: 'Porte',
      phases: [
        { label: 'Ouverte', s: 60 },
        { label: 'Fermée', s: 600 },
      ],
      loop: true,
    })
    assert.equal(timerState(loop, { key: 'k', def: loop.id, at: 0 }, 11 * MIN + 30_000).phase?.label, 'Ouverte')
  })
  it('lays the player’s durations over a site timer, never over the shared hangar', () => {
    const blue = withOverride(timerDef('printer-blue')!, { s: 15 * 60 })
    assert.equal(blue.s, 900)
    assert.equal(blue.edited, true)
    const vault = withOverride(timerDef('ruin-vault')!, { phases: [90, 1200, 30] })
    assert.deepEqual(
      vault.phases?.map((p) => p.s),
      [90, 1200, 30],
    )
    const hangar = timerDef('exec-hangar')!
    assert.equal(withOverride(hangar, { phases: hangar.phases!.map(() => 60) }), hangar)
  })
  it('lists the player’s timers first', () => {
    const defs = allDefs([{ id: 'u-abcd', name: 'Ma boucle', s: 900 }], {})
    assert.equal(defs[0].id, 'u-abcd')
    assert.equal(defs.length, TIMERS.length + 1)
  })
})
