import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildEntries, fleetStats, paintKey, roster, viewMetres, type ArmadaShip, type ShipMedia } from '../src/lib/armada/entries'
import { around, cornerAt, holds, legendBox, onEdge, reshaped, resized } from '../src/lib/armada/frames'
import { fitText, freeze, layoutScene, reformat, roughMeasure, rulerMetres } from '../src/lib/armada/layout'
import { cleanArmada, cleanScene, defaultScene, FORMATS, type Scene } from '../src/lib/armada/model'
import { decodeScene, encodeScene } from '../src/lib/armada/share'
import type { FleetShip } from '../src/lib/fleet/model'

const ship = (slug: string, length: number, beam: number, maker = 'Aegis', role = 'Combat', size = 2): ArmadaShip => ({
  slug,
  name: slug,
  maker,
  role,
  size,
  sizeLabel: `T${size}`,
  length,
  beam,
  height: 5,
  drawn: true,
})
const CATALOG = new Map(
  [
    ship('snub', 6, 4, 'Kruger', 'Combat', 1),
    ship('fighter', 22, 16),
    ship('hauler', 70, 40, 'Drake', 'Fret', 3),
    ship('capital', 240, 100, 'Aegis', 'Combat', 6),
    ship('ghost', 30, 20),
  ].map((s) => [s.slug, s]),
)
const media = (iso: number | null, length: number, beam: number, paints = false): ShipMedia => ({
  dims: { length, beam, iso },
  flight: { angled: ['/img/pa', 0.7], side: ['/img/ps', 0.25], top: ['/img/pt', 0.7], front: ['/img/pf', 0.4] },
  landed: { side: ['/img/pl', 0.3] },
  model: paints ? '/mockups/m' : null,
  paints: paints ? [{ slug: 'red', name: 'Red', image: null, base: '/mockups/b', orm: null, stencil: null }] : [],
})
const MEDIA = new Map<string, ShipMedia>([
  ['snub', media(5, 6, 4)],
  ['fighter', media(18, 22, 16, true)],
  ['hauler', media(60, 70, 40)],
  ['capital', media(190, 240, 100)],
  // « ghost » has no render at all
])
const f = (id: string, slug: string, extra: Partial<FleetShip> = {}): FleetShip => ({ id, slug, nickname: '', origin: null, build: null, added: '', ...extra })
const FLEET = [f('a', 'snub'), f('b', 'fighter'), f('c', 'fighter'), f('d', 'hauler'), f('e', 'capital'), f('g', 'ghost')]
const TEXT = { metres: (n: number) => `${n} m`, other: 'Autres' }
const build = (scene: Scene, fleet = FLEET, painted = new Map()) => buildEntries(fleet, scene, CATALOG, MEDIA, TEXT, painted)
const scene = (over: Partial<Scene> = {}): Scene => ({ ...defaultScene('t'), ...over })

test('armada: duplicates share one drawing, a ship without a render is reported', () => {
  const { entries, missing } = build(scene())
  assert.deepEqual(
    entries.map((e) => [e.ship.slug, e.count]),
    [
      ['capital', 1],
      ['hauler', 1],
      ['fighter', 2],
      ['snub', 1],
    ],
  )
  assert.deepEqual(
    missing.map((m) => m.slug),
    ['ghost'],
  )
  assert.equal(build(scene({ merge: false })).entries.length, 5)
  assert.deepEqual(fleetStats(entries), { ships: 5, makers: 3 })
})

test('armada: the width in metres follows the view (length, beam or isometric)', () => {
  const s = { length: 20, beam: 10, iso: 14 }
  assert.equal(viewMetres('side', s), 20)
  assert.equal(viewMetres('top', s), 20)
  assert.equal(viewMetres('front', s), 10)
  assert.equal(viewMetres('angled', s), 14)
  // without the measure, a share of the box, never the full length plus the full beam
  const rough = viewMetres('angledRear', { length: 20, beam: 10 })!
  assert.ok(rough > 10 && rough < 20)
  assert.equal(viewMetres('rear', { length: 20, beam: null }), null)
})

test('armada: everything fits in the scene at one scale, in every format', () => {
  for (const format of Object.keys(FORMATS) as (keyof typeof FORMATS)[]) {
    for (const view of ['angled', 'side', 'top', 'front'] as const) {
      const sc = scene({ format, view, title: 'Flotte' })
      const { entries } = build(sc)
      const l = layoutScene(entries, sc)
      assert.equal(l.ships.length, 4, `${format} ${view}`)
      for (const p of l.ships) {
        assert.ok(p.box.x >= 0 && p.box.x + p.box.w <= l.W + 0.01, `${format} ${view} ${p.id} déborde en largeur`)
        assert.ok(p.box.y >= l.area.y - 0.01 && p.box.y + p.box.h <= l.H, `${format} ${view} ${p.id} déborde en hauteur`)
      }
      const by = new Map(l.ships.map((p) => [p.id, p]))
      const cap = entries.find((e) => e.ship.slug === 'capital')!
      const hau = entries.find((e) => e.ship.slug === 'hauler')!
      assert.ok(Math.abs(by.get(cap.id)!.box.w / by.get(hau.id)!.box.w - cap.mw / hau.mw) < 0.01, `${format} ${view} échelle`)
    }
  }
})

test('armada: no drawing covers another', () => {
  const sc = scene({ groupBy: 'maker', view: 'side' })
  const l = layoutScene(build(sc).entries, sc)
  for (const a of l.ships)
    for (const b of l.ships) {
      if (a.id >= b.id) continue
      const apart =
        a.box.x + a.box.w <= b.box.x + 0.01 || b.box.x + b.box.w <= a.box.x + 0.01 || a.box.y + a.box.h <= b.box.y + 0.01 || b.box.y + b.box.h <= a.box.y + 0.01
      assert.ok(apart, `${a.id} et ${b.id} se recouvrent`)
    }
  assert.deepEqual(l.headers.map((h) => h.text).sort(), ['Aegis', 'Drake', 'Kruger'])
})

test('armada: nose up, the drawing is turned and keeps its size', () => {
  const flat = scene({ view: 'top' })
  const up = scene({ view: 'top', noseUp: true })
  const a = build(flat).entries.find((e) => e.ship.slug === 'hauler')!
  const b = build(up).entries.find((e) => e.ship.slug === 'hauler')!
  assert.equal(b.rot, true)
  // the length runs along the height: 70 m high, 49 m across
  assert.ok(Math.abs(b.mw - a.mw * a.ar) < 1e-9 && Math.abs(b.mw * b.ar - a.mw) < 1e-9)
})

test('armada: softened scale enlarges the small ones, equal scale gives them all one width', () => {
  const ratio = (s: Scene) => {
    const l = layoutScene(build(s).entries, s)
    const w = (slug: string) => l.ships.find((p) => p.id === build(s).entries.find((e) => e.ship.slug === slug)!.id)!.box.w
    return w('capital') / w('fighter')
  }
  const real = ratio(scene({ view: 'side' }))
  const soft = ratio(scene({ view: 'side', scale: 'soft' }))
  assert.ok(Math.abs(real - 240 / 22) < 0.05)
  assert.ok(soft < real && soft > 1)
  assert.ok(Math.abs(ratio(scene({ view: 'side', scale: 'equal' })) - 1) < 0.01)
})

test('armada: a rendered paint replaces the render, with its own size', () => {
  const fleet = [f('b', 'fighter', { paint: 'red' }), f('d', 'hauler', { paint: 'red' })]
  const sc = scene()
  const before = build(sc, fleet).entries
  assert.equal(before.find((e) => e.id === 'b')!.paint, 'red')
  assert.equal(before.find((e) => e.id === 'b')!.src, '/img/pa')
  // the hauler has no textured model: no paint
  assert.equal(before.find((e) => e.id === 'd')!.paint, null)
  const painted = new Map([[paintKey('fighter', 'red', 'angled'), { url: 'blob:x', aspect: 0.5, across: 17 }]])
  const after = build(sc, fleet, painted).entries.find((e) => e.id === 'b')!
  assert.deepEqual([after.src, after.mw, after.ar], ['blob:x', 17, 0.5])
})

test('armada: free layout keeps every ship where it was put, even in another format', () => {
  const sc = scene({ groupBy: 'maker' })
  const { entries } = build(sc)
  const tidy = layoutScene(entries, sc)
  const free: Scene = { ...sc, ...freeze(sc, tidy, () => 'tx') }
  assert.equal(free.arrange, 'free')
  // the titles of the groups become free texts
  assert.equal(free.texts.length, tidy.headers.length)
  const l = layoutScene(build(free).entries, free)
  for (const p of tidy.ships) {
    const q = l.ships.find((x) => x.id === p.id)!
    assert.ok(Math.abs(q.box.x - p.box.x) < 0.2 && Math.abs(q.box.y - p.box.y) < 0.2 && Math.abs(q.box.w - p.box.w) < 0.2, p.id)
  }
  const square = reformat(free, 'square')
  const ls = layoutScene(build(square).entries, square)
  for (const p of ls.ships) assert.ok(p.box.x >= -1 && p.box.x + p.box.w <= ls.W + 1 && p.box.y >= -1 && p.box.y + p.box.h <= ls.H + 1, `${p.id} sort du carré`)
  // the captions shrink with the ships
  assert.ok(ls.font.name < l.font.name)
  assert.equal(reformat(sc, 'story').format, 'story')
})

test('armada: captions are cut cleanly, the ruler uses round metres', () => {
  assert.equal(fitText('Aegis', 500, 20, 700, roughMeasure), 'Aegis')
  const cut = fitText('Crusader C2 Hercules Starlifter', 120, 20, 700, roughMeasure)
  assert.ok(cut.endsWith('…') && roughMeasure(cut, 20, 700) <= 120)
  assert.equal(rulerMetres(3, 2000), 100)
  assert.equal(rulerMetres(0, 2000), 0)
})

test('armada: a damaged or old scene falls back to safe values', () => {
  const s = cleanScene({
    id: 'x',
    format: 'nope',
    view: 'side',
    zoom: 1e9,
    title: 'a'.repeat(200),
    ships: { a: { x: 10, y: 'no', hidden: true, view: 'bad' }, '<bad id>': { hidden: true } },
    texts: [{ id: 't', text: 'ok', x: 1, y: 2, size: 9999 }, { nope: 1 }],
  })
  assert.equal(s.format, 'wide')
  assert.equal(s.view, 'side')
  assert.equal(s.zoom, 400)
  assert.equal(s.title.length, 60)
  assert.deepEqual(s.ships, { a: { hidden: true } })
  assert.deepEqual(s.texts, [{ id: 't', text: 'ok', x: 1, y: 2, size: 160 }])
  const a = cleanArmada({ scenes: [{ id: 'one' }, { id: 'one' }, { id: 'two' }], current: 'gone' })
  assert.deepEqual([a.scenes.map((x) => x.id), a.current], [['one', 'two'], 'one'])
  assert.deepEqual(cleanArmada(null), { v: 1, scenes: [], current: '' })
})

test('armada: hand-drawn frames, square or round, with or without a caption', () => {
  const s = cleanScene({
    frames: [
      { id: 'a', shape: 'round', x: 100, y: 100, w: 400, h: 200, label: '  Escorte  ', size: 999, color: 'violet', dashed: true },
      { id: 'b', shape: 'hex', x: 0, y: 0, w: 50, h: 50, label: 12, color: 'pink' },
      { id: 'c', x: 0, y: 0, w: 5, h: 50 },
      { id: '<bad>', x: 0, y: 0, w: 50, h: 50 },
    ],
  })
  assert.deepEqual(s.frames, [
    { id: 'a', shape: 'round', x: 100, y: 100, w: 400, h: 200, label: ' Escorte ', size: 160, color: 'violet', dashed: true },
    { id: 'b', shape: 'rect', x: 0, y: 0, w: 50, h: 50, label: '', size: 32 },
  ])
  assert.deepEqual(defaultScene().frames, [])
  // what a frame holds: the round leaves its corners out
  const [round, rect] = s.frames
  assert.ok(holds(round, 300, 200) && !holds(round, 110, 110) && holds(rect, 49, 49))
  // its line and not its inside is what the pointer takes
  assert.ok(onEdge(rect, 0, 25, 4) && !onEdge(rect, 25, 25, 4) && onEdge(round, 300, 100, 4) && !onEdge(round, 300, 200, 4))
  // the caption sits on the top edge: centred on a round, at the left of a rectangle
  const leg = legendBox(round, 100)
  assert.ok(Math.abs(leg.x + leg.w / 2 - 300) < 0.01 && leg.y < 100 && leg.y + leg.h > 100)
  assert.ok(legendBox({ ...rect, w: 400 }, 100).x > rect.x)
  // around ships: a rectangle holds their boxes, a round their corners too
  const boxes = [
    { x: 100, y: 100, w: 200, h: 80 },
    { x: 400, y: 150, w: 100, h: 50 },
  ]
  for (const shape of ['rect', 'round'] as const) {
    const f = { ...around(boxes, shape, 30, 20), shape }
    for (const b of boxes)
      for (const [x, y] of [
        [b.x, b.y],
        [b.x + b.w, b.y + b.h],
        [b.x + b.w, b.y],
      ])
        assert.ok(holds(f, x, y), `${shape} ${x},${y}`)
  }
  // a rectangle made round keeps its corners inside, and back it is the same rectangle
  const r2 = reshaped(rect, 'round')
  assert.ok(holds(r2, 0.5, 0.5) && holds(r2, 49.5, 49.5))
  const back = reshaped(r2, 'rect')
  assert.equal(back.shape, 'rect')
  for (const k of ['x', 'y', 'w', 'h'] as const) assert.ok(Math.abs(back[k] - rect[k]) <= 0.2, k)
  // pulled by its bottom right corner, the top left stays; Maj makes it square
  assert.equal(cornerAt(rect, 50, 50, 5), 2)
  assert.equal(cornerAt(rect, 25, 25, 5), null)
  assert.deepEqual(resized({ x: 0, y: 0, w: 50, h: 50 }, 2, 120, 80, false, 40), { x: 0, y: 0, w: 120, h: 80 })
  assert.deepEqual(resized({ x: 0, y: 0, w: 50, h: 50 }, 0, 20, -30, true, 40), { x: -30, y: -30, w: 80, h: 80 })
  // a new format takes the frames along, like the ships
  const free = { ...scene({ arrange: 'free' }), frames: s.frames }
  const sq = reformat(free, 'square')
  assert.equal(sq.frames[0].w, 320)
  for (const f of sq.frames) assert.ok(f.x >= 0 && f.x + f.w <= FORMATS.square.w && f.y >= 0 && f.y + f.h <= FORMATS.square.h)
})

test('armada: a scene survives a round trip through a link', async () => {
  const sc = scene({
    view: 'side',
    bg: 'hangar',
    title: 'Flotte « Ω »',
    arrange: 'free',
    zoom: 3.25,
    ships: { a: { hidden: true }, b: { x: 100, y: 200, z: 2, flip: true } },
    texts: [{ id: 't1', text: 'Escadron', x: 5, y: 6, size: 40 }],
    frames: [{ id: 'f1', shape: 'round', x: 10, y: 20, w: 300, h: 200, label: 'Escorte', size: 32, color: 'amber' }],
  })
  // the ships of the scene: two of the fleet (one hidden), one added to the scene only
  const mine = [f('a', 'snub'), f('b', 'fighter', { nickname: 'Éclair', paint: 'red' })]
  const all = roster(mine, { fleet: true, extra: [{ id: 'd', slug: 'hauler', nickname: '' }] })
  const code = await encodeScene(all, { ...sc, extra: [{ id: 'd', slug: 'hauler', nickname: '' }] }, '  Alex  ')
  assert.match(code, /^[\w-]+$/)
  const back = (await decodeScene(code))!
  assert.equal(back.owner, 'Alex')
  // the hidden ship stays out of the link
  // the scene opened carries its ships itself, whoever's fleet they came from
  assert.equal(back.scene.fleet, false)
  assert.deepEqual(back.scene.extra, [
    { id: 'i0', slug: 'fighter', nickname: 'Éclair', paint: 'red' },
    { id: 'i1', slug: 'hauler', nickname: '' },
  ])
  assert.deepEqual(back.scene.ships, { i0: { x: 100, y: 200, z: 2, flip: true } })
  const { id: _i, name: _n, ships: _s, extra: _e, fleet: _f, ...rest } = back.scene
  const { id: _i2, name: _n2, ships: _s2, extra: _e2, fleet: _f2, ...want } = sc
  assert.deepEqual(rest, want)
  assert.equal(await decodeScene('pas-un-lien'), null)
  assert.equal(await decodeScene(code.slice(0, 20)), null)
  assert.equal(await decodeScene(''), null)
})

test('armada: the ships of a scene: the fleet and those added', () => {
  const extra = [{ id: 'x1', slug: 'capital', nickname: 'Amiral', paint: 'red' }]
  assert.deepEqual(
    roster(FLEET, { fleet: true, extra }).map((s) => s.id),
    ['a', 'b', 'c', 'd', 'e', 'g', 'x1'],
  )
  assert.deepEqual(
    roster(FLEET, { fleet: false, extra }).map((s) => [s.id, s.slug, s.nickname, s.paint]),
    [['x1', 'capital', 'Amiral', 'red']],
  )
  const sc = scene({
    fleet: false,
    extra: [
      { id: 'x1', slug: 'snub', nickname: '' },
      { id: 'x2', slug: 'snub', nickname: '' },
    ],
  })
  const { entries } = buildEntries(roster(FLEET, sc), sc, CATALOG, MEDIA, TEXT)
  assert.deepEqual(
    entries.map((e) => [e.ship.slug, e.count]),
    [['snub', 2]],
  )
  // a scene read back keeps only well formed ships
  assert.deepEqual(cleanScene({ extra: [{ id: 'ok', slug: 'snub' }, { id: 'bad id!', slug: 'snub' }, { slug: 'snub' }, { id: 'x', slug: '../etc' }] }).extra, [
    { id: 'ok', slug: 'snub', nickname: '' },
  ])
})

test('armada: landed ships have their ground size (wings folded)', () => {
  // a ship that spans 40 m in flight, 22 m landed; its landed renders exist for the angled view only
  const wide: ShipMedia = {
    dims: { length: 27, beam: 49, iso: 40 },
    landedDims: { length: 27, beam: 21, iso: 22 },
    flight: { angled: ['/img/fa', 0.56], side: ['/img/fs', 0.3] },
    landed: { angled: ['/img/la', 0.8] },
    model: null,
    paints: [],
  }
  const media = new Map([['fighter', wide]])
  const one = (sc: Scene) => buildEntries([f('b', 'fighter')], sc, CATALOG, media, TEXT).entries[0]
  assert.equal(one(scene()).mw, 40)
  assert.equal(one(scene({ landed: true })).mw, 22)
  assert.equal(one(scene({ landed: true })).src, '/img/la')
  // no landed render from the side: the flight one, at its flight size
  assert.deepEqual([one(scene({ landed: true, view: 'side' })).src, one(scene({ landed: true, view: 'side' })).mw], ['/img/fs', 27])
  // a scene saved with a staging that is no more opens as a plain chart
  assert.equal('stage' in cleanScene({ stage: 'jump' }), false)
})
