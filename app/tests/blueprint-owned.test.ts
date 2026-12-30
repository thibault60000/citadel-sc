import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LogScanner, matchNames, namesFromText, parseLine } from '../src/lib/crafting/owned-log'
import { cleanOwned } from '../src/lib/crafting/owned-store'
import { mergeValue } from '../src/lib/account/doc'

const line = (name: string, ts = '2026-03-26T17:15:41.684Z') =>
  `<${ts}> [Notice] <SHUDEvent_OnNotification> Added notification "Received Blueprint: ${name}: " [23] to queue. [Team_CoreGameplayFeatures][Missions][Comms]`

test('reads a received blueprint line, quotes in the name included', () => {
  assert.deepEqual(parseLine(line('Defiance Helmet Tactical')), { name: 'Defiance Helmet Tactical', at: Date.parse('2026-03-26T17:15:41.684Z') })
  assert.equal(parseLine(line('Demeco "Purgatory Camo" LMG'))?.name, 'Demeco "Purgatory Camo" LMG')
})

test('reads the line of a translated game, markup and [BP] mark included', () => {
  const tr = (msg: string) =>
    `<2026-11-09T21:20:00.000Z> [Notice] <SHUDEvent_OnNotification> Added notification "${msg}: " [23] to queue. [Team_CoreGameplayFeatures][Missions][Comms]`
  assert.equal(parseLine(tr('<EM4>Plan Reçu : Casque Defiance Tactical [BP]</EM4>'))?.name, 'Casque Defiance Tactical')
  assert.equal(parseLine(tr('Plan Reçu : Casque Defiance Tactical'))?.name, 'Casque Defiance Tactical')
  assert.equal(parseLine(tr('Bauplan erhalten: Defiance Helm Tactical'))?.name, 'Defiance Helm Tactical')
  assert.equal(parseLine(tr('Progetto Ricevuto: Defiance Helmet Tactical'))?.name, 'Defiance Helmet Tactical')
  assert.equal(parseLine(tr('Contract Accepted: Bounty')), null)
  // « ç » read in the wrong encoding, other french wordings
  assert.equal(parseLine(tr('Plan ReÃ§u : Casque Defiance Tactical'))?.name, 'Casque Defiance Tactical')
  assert.equal(parseLine(tr('Plan obtenu : Casque Defiance Tactical'))?.name, 'Casque Defiance Tactical')
  assert.equal(parseLine(tr('Blueprint Received: Defiance Helmet Tactical'))?.name, 'Defiance Helmet Tactical')
})

test('keeps a few lines about blueprints it could not read, to report them', () => {
  const s = new LogScanner()
  const tip = (ts: string, n: number) =>
    `<${ts}> [Notice] <SHUDEvent_OnNotification> Added notification "Maps: From your mobiGlas Map you can set destinations, place markers, and plan routes." [${n}] to queue.`
  s.push(
    [
      tip('2026-11-05T20:24:02.671Z', 68),
      '<2026-11-09T21:20:00.000Z> [Notice] <CraftingBlueprintUnlocked> Blueprint unlocked: Defiance Helmet Tactical',
      '<2026-11-09T21:21:00.000Z> [Notice] <CraftingBlueprintUnlocked> Blueprint unlocked: Defiance Helmet Tactical',
      tip('2026-11-11T14:06:39.370Z', 48),
      'Blueprint without stamp',
    ].join('\n'),
  )
  s.end()
  assert.equal(s.names.size, 0)
  // the line without time is kept too: it may continue a notification
  assert.equal(s.hints.length, 2)
  assert.equal(s.mentions, 3)
  assert.equal(s.notices, 2)
  assert.equal(s.first, Date.parse('2026-11-05T20:24:02.671Z'))
  assert.equal(s.last, Date.parse('2026-11-11T14:06:39.370Z'))
})

test('tells the lines of the game from a file that is no log', () => {
  const s = new LogScanner()
  s.push('<2026-11-09T21:15:50.000Z> Log started on Mon Nov 09\nnoise\n')
  s.end()
  assert.equal(s.stamped, 1)
  assert.equal(s.names.size, 0)
})

test('ignores the echoes of the notification and anything older than the blueprints', () => {
  assert.equal(parseLine('<2026-03-26T17:15:41.684Z> [Notice] <UpdateNotificationItem> "Received Blueprint: Defiance Helmet Tactical: " [23]'), null)
  assert.equal(parseLine(line('Old', '2025-01-01T00:00:00.000Z')), null)
  assert.equal(parseLine('nothing here'), null)
})

test('a line cut by a chunk is read once finished, a name met twice counts once', () => {
  const text = [line('A One'), 'noise', line('B Two'), line('A One', '2026-04-01T00:00:00.000Z')].join('\r\n')
  const s = new LogScanner()
  for (let i = 0; i < text.length; i += 37) s.push(text.slice(i, i + 37))
  s.end()
  assert.deepEqual([...s.names.keys()].sort(), ['A One', 'B Two'])
  assert.equal(s.names.get('A One'), Date.parse('2026-04-01T00:00:00.000Z'))
})

const bps = [
  { slug: 'defiance-helmet-tactical', name: 'Defiance Helmet Tactical' },
  { slug: 'demeco-purgatory', name: 'Demeco “Purgatory Camo” LMG' },
]

test('a translated name finds its plan, never in place of an english name', () => {
  const m = matchNames(
    ['Casque Defiance Tactical', 'Other'],
    [
      { slug: 'defiance-helmet-tactical', name: 'Defiance Helmet Tactical', aliases: ['Casque Defiance Tactical', 'Other'] },
      { slug: 'other', name: 'Other' },
    ],
  )
  assert.deepEqual(m.slugs, ['defiance-helmet-tactical', 'other'])
})

test('matches names whatever the quotes, accents or case', () => {
  const m = matchNames(['defiance helmet  tactical', 'Demeco "Purgatory Camo" LMG', 'Unknown Thing'], bps)
  assert.deepEqual(m.slugs, ['defiance-helmet-tactical', 'demeco-purgatory'])
  assert.deepEqual(m.unknown, ['Unknown Thing'])
})

test('names from log lines, a json list, a csv or plain lines', () => {
  assert.deepEqual(namesFromText(line('A One')), ['A One'])
  assert.deepEqual(namesFromText('["A", "Bcd"]'), ['A', 'Bcd'])
  assert.deepEqual(namesFromText('{"owned":[{"name":"Defiance Helmet Tactical"}]}'), ['Defiance Helmet Tactical'])
  assert.deepEqual(namesFromText('name,grade\nDefiance Helmet Tactical,A\n- P4-AR Rifle'), ['Defiance Helmet Tactical', 'P4-AR Rifle'])
  assert.deepEqual(namesFromText('  '), [])
})

test('cleans what was stored', () => {
  assert.deepEqual(cleanOwned({ owned: ['a', 'a', 3, 'b'], imported: 4 }), { v: 1, owned: ['a', 'b'], imported: null })
  assert.deepEqual(cleanOwned('oops'), { v: 1, owned: [], imported: null })
})

test('two devices add their blueprints up', () => {
  const l = JSON.stringify({ v: 1, owned: ['a', 'b'], imported: '2026-05-01' })
  const r = JSON.stringify({ v: 1, owned: ['b', 'c'], imported: '2026-06-01' })
  const m = JSON.parse(mergeValue('citadelle.blueprints.v1', l, r, true))
  assert.deepEqual(m.owned, ['a', 'b', 'c'])
  assert.equal(m.imported, '2026-06-01')
})

test('reads the names of the StarStrings mod and decorated names', () => {
  const list = [
    { slug: 'quadracell', name: 'QuadraCell MT' },
    { slug: 'defiance-helmet-tactical', name: 'Defiance Helmet Tactical' },
    { slug: 'defiance-helmet', name: 'Defiance Helmet' },
  ]
  assert.deepEqual(matchNames(['Mil/2/A QuadraCell MT'], list).slugs, ['quadracell'])
  assert.deepEqual(matchNames(['Defiance Helmet Tactical [BP]'], list).slugs, ['defiance-helmet-tactical'])
  assert.deepEqual(matchNames(['Something else'], list).unknown, ['Something else'])
})
