// checks the hull stats a ship page shows against two independent readings, FleetYards and the RSI ship matrix (the
// maker's sheet). `game` shares the shown values' origin, so it only gives crew counts and spots a broken read, never a
// confirmation

export interface ShipMatrixRow {
  makerCode: string | null
  name: string
  scmSpeed: number | null
  afterburnerSpeed: number | null
  beam: number | null
  length: number | null
  height: number | null
  mass: number | null
  cargoCapacity: number | null
  crewMin: number | null
  crewMax: number | null
  productionStatus: string | null
  timeModified: string | null
  // store picture, a fallback when the game data has none
  image?: string | null
}

export interface ScunpackedShipRow {
  className: string
  makerCode: string | null
  name: string
  scmSpeed: number | null
  maxSpeed: number | null
  width: number | null
  length: number | null
  height: number | null
  mass: number | null
  cargo: number | null
  crew: number | null
}

export interface FleetyardsShipRow {
  // game class name in lower case (orig_100i)
  className: string
  slug: string
  name: string
  makerCode: string | null
  inGame: boolean
  ground: boolean
  cargo: number | null
  crew: number | null
  scmSpeed: number | null
  maxSpeed: number | null
  mass: number | null
  length: number | null
  beam: number | null
  height: number | null
  updatedAt: string | null
  // store price, USD
  pledge?: number | null
  // image and buy are fallbacks for the ship pages
  image?: string | null
  // RSI holoviewer model as glTF (Draco compressed, plain colours, no texture), served by FleetYards with CORS
  holo?: string | null
  // render cut out for fleet charts (transparent, to a common scale)
  chart?: string | null
  views?: { top: string | null; side: string | null; front: string | null; angled: string | null }
  // height over width of the renders
  aspects?: { chart: number | null; side: number | null; front: number | null; angled: number | null }
  buy?: { place: string; price: number; at: string | null }[]
  // ships not in the game yet (concepts.ts)
  concept?: {
    maker: string | null
    classification: string | null
    size: string | null
    dock: string | null
    // store price, USD
    price: number | null
    // names of the ships lent to owners meanwhile
    loaners: string[]
    store: string | null
    sales: string | null
    images: string[]
  }
}

export type CrossCheckField = 'scmSpeed' | 'maxSpeed' | 'length' | 'beam' | 'height' | 'mass' | 'cargo' | 'crew'
export const CROSS_FIELDS: CrossCheckField[] = ['scmSpeed', 'maxSpeed', 'length', 'beam', 'height', 'mass', 'cargo', 'crew']
// only these independent readings can confirm or contradict a value
export type Reference = 'fleetyards' | 'rsi'
const REFERENCES: Reference[] = ['fleetyards', 'rsi']

// how far a reading may stray and still confirm (share of the larger value, 0 = exact)
const TOLERANCE: Record<CrossCheckField, number> = {
  scmSpeed: 0.01,
  maxSpeed: 0.01,
  length: 0.05,
  beam: 0.05,
  height: 0.05,
  mass: 0.02,
  cargo: 0,
  crew: 0,
}
// crew is compared on the low end of the range shown (the high end counts crew stations, which no other reading lists).
// readings still count it differently now and then (seats, the maker's "max crew"), so a gap there shows on the back
// office but is never held against the ship; same for sizes
// sizes: the game gives the hangar box (clearance and gear included, rounded), FleetYards measures the model in flight
// (the Reliant's wings stand up), so they part by 10 to 40 % on sound ships
const BOX = 'le jeu donne le gabarit de hangar (marges comprises), l’autre relevé mesure le vaisseau en vol'
const KNOWN_DIVERGENCE: Partial<Record<CrossCheckField, string>> = {
  crew: 'les relevés ne comptent pas toujours l’équipage de la même façon (sièges, postes, équipage maximal)',
  length: BOX,
  beam: BOX,
  height: BOX,
}

type FieldStatus = 'agree' | 'diverge' | 'known' | 'unknown'
export interface FieldCheck {
  shown: number | null
  fleetyards?: number | null
  rsi?: number | null
  // same origin as the shown value, never a confirmation
  game?: number | null
  // smallest gap to an independent reading, share of the larger value
  gapPct: number | null
  status: FieldStatus
}
// kept small in ships.json: confirmed fields by name, the others in full (the page explains them on hover)
export interface ShipCrossCheck {
  // by an independent reading
  confirmed: CrossCheckField[]
  // unconfirmed fields (diverge, known) with every reading
  fields: Partial<Record<CrossCheckField, FieldCheck>>
  agree: number
  diverge: number
  // recoupe: at least three fields confirmed and none contradicted; a-verifier: at least one contradicted
  verdict: 'recoupe' | 'a-verifier' | null
  // which reading had the ship (by class name, RSI by name)
  matched: { fleetyards: boolean; rsi: boolean; game: boolean }
  // per reading: [fields compared, fields within tolerance of the shown value]
  tally: Record<Reference | 'game', [number, number]>
}

const gap = (a: number, b: number) => {
  const scale = Math.max(Math.abs(a), Math.abs(b))
  return scale === 0 ? 0 : Math.abs(a - b) / scale
}
// 1e-9 absorbs float noise on exact fields
const within = (field: CrossCheckField, shown: number, ref: number) => gap(shown, ref) <= TOLERANCE[field] + 1e-9

const normalizeName = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase()

// RSI's name never carries the maker ("Cutlass Black"), the shown one does ("Drake Cutlass Black"), so the shorter name
// ends the longer one. The ship matrix has no class name, so this is the only possible join
export function findMatrixRow(makerCode: string | null, nameEn: string, matrix: ShipMatrixRow[]): ShipMatrixRow | undefined {
  const maker = (makerCode ?? '').toLowerCase()
  const name = normalizeName(nameEn)
  const candidates = matrix.filter((r) => (r.makerCode ?? '').toLowerCase() === maker)
  // exact name first, then the longest suffix, so "Hornet F7C Mk II" does not take the "F7C" sheet
  const exact = candidates.find((r) => {
    const n = normalizeName(r.name)
    return n === name || `${maker} ${n}` === name
  })
  if (exact) return exact
  const suffix = candidates
    .filter((r) => {
      const n = normalizeName(r.name)
      return n.length > 2 && (name.endsWith(` ${n}`) || n.endsWith(` ${name}`))
    })
    .sort((a, b) => b.name.length - a.name.length)
  return suffix[0]
}

// the game's class name, carried by every reading but RSI's (in lower case)
export const classKey = (className: string | null | undefined) => (className ?? '').trim().toLowerCase()

export interface ShownStats {
  className: string | null
  makerCode: string | null
  nameEn: string
  scmSpeed: number | null
  maxSpeed: number | null
  length: number | null
  beam: number | null
  height: number | null
  mass: number | null
  cargo: number | null
  crew: number | null
}

interface CrossSources {
  matrix: ShipMatrixRow[]
  scunpacked: ScunpackedShipRow[]
  fleetyards: FleetyardsShipRow[]
}

type Readings = Record<Reference | 'game', Partial<Record<CrossCheckField, number | null>> | null>

// the maker's sheet now copies the game files' box for most ships: a size equal to the game's is the same reading
// twice, so it cannot confirm one (the M80 was "confirmed" at the M50's 11.5 m)
function ownReading(field: CrossCheckField, rsi: number | null, game: number | null | undefined): number | null {
  if (rsi == null || game == null || !DIMS.includes(field)) return rsi
  return within(field, rsi, game) ? null : rsi
}

function readings(s: ShownStats, src: CrossSources): Readings {
  const key = classKey(s.className)
  const fy = key ? src.fleetyards.find((r) => classKey(r.className) === key) : undefined
  const sc = key ? src.scunpacked.find((r) => classKey(r.className) === key) : undefined
  const rsi = findMatrixRow(s.makerCode, s.nameEn, src.matrix)
  return {
    fleetyards: fy
      ? {
          scmSpeed: fy.scmSpeed,
          maxSpeed: fy.maxSpeed,
          length: fy.length,
          beam: fy.beam,
          height: fy.height,
          mass: fy.mass,
          cargo: fy.cargo,
          crew: fy.crew,
        }
      : null,
    // RSI writes 0 where it has no figure
    rsi: rsi
      ? {
          scmSpeed: rsi.scmSpeed || null,
          maxSpeed: rsi.afterburnerSpeed || null,
          length: ownReading('length', rsi.length || null, sc?.length),
          beam: ownReading('beam', rsi.beam || null, sc?.width),
          height: ownReading('height', rsi.height || null, sc?.height),
          mass: rsi.mass || null,
          cargo: rsi.cargoCapacity,
          crew: rsi.crewMax || null,
        }
      : null,
    game: sc
      ? {
          scmSpeed: sc.scmSpeed,
          maxSpeed: sc.maxSpeed,
          length: sc.length,
          beam: sc.width,
          height: sc.height,
          mass: sc.mass,
          cargo: sc.cargo,
          crew: sc.crew,
        }
      : null,
  }
}

const DIMS: CrossCheckField[] = ['length', 'beam', 'height']

// the maker's sheet (and FleetYards after it) swaps the axes of some small vehicles (a buggy "taller" than long),
// so dimensions also agree when the three sizes match once sorted
function sameDimsAnyOrder(shown: ShownStats, ref: Partial<Record<CrossCheckField, number | null>>) {
  const a = DIMS.map((f) => shown[f as keyof ShownStats] as number | null)
  const b = DIMS.map((f) => ref[f] ?? null)
  if (a.some((x) => x == null) || b.some((x) => x == null)) return false
  const sa = (a as number[]).slice().sort((x, y) => x - y)
  const sb = (b as number[]).slice().sort((x, y) => x - y)
  return sa.every((x, i) => within('length', x, sb[i]))
}

export function crossCheckShip(s: ShownStats, src: CrossSources): ShipCrossCheck | null {
  const r = readings(s, src)
  if (!r.fleetyards && !r.rsi && !r.game) return null
  const swapped = Object.fromEntries(REFERENCES.map((ref) => [ref, r[ref] ? sameDimsAnyOrder(s, r[ref]!) : false])) as Record<Reference, boolean>
  const fields: Partial<Record<CrossCheckField, FieldCheck>> = {}
  const confirmed: CrossCheckField[] = []
  const tally: ShipCrossCheck['tally'] = { fleetyards: [0, 0], rsi: [0, 0], game: [0, 0] }
  let agree = 0
  let diverge = 0
  for (const field of CROSS_FIELDS) {
    const shown = s[field as keyof ShownStats] as number | null
    const check: FieldCheck = { shown, gapPct: null, status: 'unknown' }
    for (const ref of [...REFERENCES, 'game'] as const) {
      const v = r[ref]?.[field] ?? null
      if (!r[ref]) continue
      check[ref] = v
      if (shown == null || v == null) continue
      tally[ref][0] += 1
      if (within(field, shown, v) || (ref !== 'game' && DIMS.includes(field) && swapped[ref])) tally[ref][1] += 1
    }
    const refs = REFERENCES.map((ref) => ({ ref, v: r[ref]?.[field] ?? null })).filter((x): x is { ref: Reference; v: number } => x.v != null)
    if (shown == null || !refs.length) continue
    check.gapPct = Math.round(Math.min(...refs.map((x) => gap(shown, x.v))) * 1000) / 1000
    const ok = refs.some((x) => within(field, shown, x.v) || (DIMS.includes(field) && swapped[x.ref]))
    check.status = ok ? 'agree' : KNOWN_DIVERGENCE[field] ? 'known' : 'diverge'
    if (ok) {
      confirmed.push(field)
      if (!KNOWN_DIVERGENCE[field]) agree += 1
    } else fields[field] = check
    if (check.status === 'diverge') diverge += 1
  }
  return {
    confirmed,
    fields,
    agree,
    diverge,
    verdict: diverge ? 'a-verifier' : agree >= 3 ? 'recoupe' : null,
    matched: { fleetyards: !!r.fleetyards, rsi: !!r.rsi, game: !!r.game },
    tally,
  }
}

export interface CrossCheckStats {
  ships: number
  checked: number
  recoupe: number
  aVerifier: number
  // ships each independent reading has, fields compared and confirmed
  byReference: Record<Reference, { ships: number; compared: number; agree: number }>
  // ships compared to at least one reading, and confirmed by at least one
  byField: Partial<Record<CrossCheckField, { compared: number; agree: number }>>
  // `game` matches what is shown unless a read broke
  game: { ships: number; compared: number; same: number }
}

// agreement rates over the whole fleet, for /tracker and the quality report
export function crossCheckStats(list: { crossCheck?: ShipCrossCheck | null }[]): CrossCheckStats {
  const st: CrossCheckStats = {
    ships: list.length,
    checked: 0,
    recoupe: 0,
    aVerifier: 0,
    byReference: { fleetyards: { ships: 0, compared: 0, agree: 0 }, rsi: { ships: 0, compared: 0, agree: 0 } },
    byField: {},
    game: { ships: 0, compared: 0, same: 0 },
  }
  for (const s of list) {
    const c = s.crossCheck
    if (!c) continue
    st.checked += 1
    if (c.verdict === 'recoupe') st.recoupe += 1
    if (c.verdict === 'a-verifier') st.aVerifier += 1
    for (const ref of REFERENCES) {
      if (c.matched?.[ref]) st.byReference[ref].ships += 1
      st.byReference[ref].compared += c.tally?.[ref]?.[0] ?? 0
      st.byReference[ref].agree += c.tally?.[ref]?.[1] ?? 0
    }
    if (c.matched?.game) st.game.ships += 1
    st.game.compared += c.tally?.game?.[0] ?? 0
    st.game.same += c.tally?.game?.[1] ?? 0
    for (const field of c.confirmed ?? []) {
      const b = (st.byField[field] ??= { compared: 0, agree: 0 })
      b.compared += 1
      b.agree += 1
    }
    for (const field of Object.keys(c.fields) as CrossCheckField[]) (st.byField[field] ??= { compared: 0, agree: 0 }).compared += 1
  }
  return st
}
