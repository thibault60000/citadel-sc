// « Fragment », server side: the answer pool (base models only, never a paint, edition or special), the answer of a
// day or a free game (never sent before it is found), the signed token carrying a player's guesses, and the close-up
// cut here so the browser never learns which picture it comes from
import crypto from 'node:crypto'
import sharp from 'sharp'
import { gear, shipImage, ships, snapshotTexts, starmap } from '@/lib/data'
import { gameName } from '@/lib/game-name'
import { imageSource } from '@/lib/images/registry'
import { gradedPicture } from '@/lib/images/source'
import { shipUrlSlug } from '@/lib/ships/url'
import { currentLang } from '@/i18n/runtime'
import { dayKey, isDayKey } from '@/lib/citadle/game'
import type { Win } from '@/lib/games/board-server'
import { isMode, stepOf, STEPS, ZOOM, type FragmentItem, type FragmentMode } from './game'
import { randomRunId, runTokens } from '@/lib/games/token'
import { dailyPick } from '@/lib/games/pick'

// the whole picture shows from the 10th guess; more guesses would only lengthen the token (and its picture's address)
const MAX_GUESSES = 50

// ------------------------------------------------------------------- the lists --

// ship editions that only change the look or come with a special (paints, events, Wikelo's, the IKTI suits he makes
// included through `wikelo`, executive ones). The
// game asks for the ship itself, so they are neither an answer nor a guess
const SHIP_EDITION =
  /\b(Wikelo|Pirate|Dunlevy|Valiant|Renegade|Executive|PYAM|Teach'?s|Alliance|Emerald|CitizenCon|Wildfire|Heartseeker|Star Kitten|Yellowjacket|Snowblind|Dunestalker|Cool Metal|Orange Line|Snowland|Rad|Akuma|Best in Show|Ghoulish|Lovestruck)\b/i

// the FPS weapons a player fights with (no tool, knife, toy nor gadget)
const WEAPON_TYPES = new Set([
  'Pistol',
  'Rifle',
  'Assault Rifle',
  'SMG',
  'LMG',
  'HMG',
  'Shotgun',
  'Sniper Rifle',
  'Launcher',
  'Missile Launcher',
  'Grenade Launcher',
  'Frag Pistol',
  'Railgun',
  'Crossbow',
])
// a special model of a weapon or armour, sold or handed out with a distinct look
const GEAR_EDITION = /\b(Wikelo|Executive|Expo|Replica|Racing|Holiday|Pirate|Luminalia|Ascension|Modified|Toy|Collector|Edition)\b|["“”(]|'\w[^']*'/i

type Lists = Record<FragmentMode, FragmentItem[]>
const lists = new Map<string, Lists>()

// by language, since a few ship and gear names change with it
export function fragmentItems(): Lists {
  const lang = currentLang()
  const known = lists.get(lang)
  if (known) return known
  const byName = (a: FragmentItem, b: FragmentItem) => a.name.localeCompare(b.name)

  const seen = new Set<string>()
  const shipList: FragmentItem[] = ships()
    .filter((s) => !s.wikelo && !SHIP_EDITION.test(`${s.nameEn} ${s.name}`))
    // the snapshot has a few ships twice (same name, two records); one is enough
    .filter((s) => (seen.has(s.nameEn) ? false : (seen.add(s.nameEn), true)))
    .map((s) => {
      const bare = s.nameEn.replace(/^\S+\s+/, '')
      return {
        slug: s.slug,
        href: `/ships/${shipUrlSlug(s.slug)}`,
        name: s.name,
        maker: s.manufacturer,
        cat: s.kind,
        size: s.size,
        role: s.role,
        image: shipImage(s),
        ...(bare !== s.name ? { alias: `${bare} ${s.nameEn}` } : {}),
      }
    })
    .sort(byName)

  const all = gear()
  // an armour family named after another one plus a word (« Aves Shrike » after « Aves ») is an edition of it
  const families = new Set(all.filter((g) => g.kind === 'armor' && g.family).map((g) => g.family!))
  const edition = (family: string | null) => Boolean(family && [...families].some((f) => f !== family && family.startsWith(`${f} `)))
  // a weapon named as another one plus a word (« Salvo Esteban Frag Pistol » for « Salvo Frag Pistol ») is a special of it
  const weapons = new Set(all.filter((g) => g.kind === 'weapon' && !g.variant).map((g) => g.name))
  const special = (name: string) => {
    const words = name.split(' ')
    return words.some((_, i) => weapons.has(words.filter((__, j) => j !== i).join(' ')))
  }
  const named = new Set<string>()
  const gearList: FragmentItem[] = all
    .filter((g) => !g.variant && (g.image || g.thumb) && !GEAR_EDITION.test(g.name))
    .filter((g) =>
      g.kind === 'weapon' ? WEAPON_TYPES.has(g.weapon?.type ?? '') && !special(g.name) : g.kind === 'armor' && g.piece === 'core' && !edition(g.family),
    )
    .filter((g) => (named.has(g.name) ? false : (named.add(g.name), true)))
    .map((g) => {
      const name = gameName(g.name, g.nameFr)
      return {
        slug: g.slug,
        href: `/gear/${g.slug}`,
        name,
        maker: g.manufacturer,
        cat: g.kind === 'weapon' ? (g.weapon?.type ?? 'weapon') : `armor:${g.weight ?? 'medium'}`,
        image: g.image ?? g.thumb,
        ...(name !== g.name ? { alias: g.name } : {}),
      }
    })
    .sort(byName)

  // places with a dedicated picture (cities, stations, outposts), with their system, the planet they are on or
  // around (a moon's planet, a Lagrange station's) and their moon, which is what a wrong guess tells
  const map = starmap()
  const bodies = new Map(map.bodies.map((b) => [b.slug, b]))
  const planetOf = (slug: string | null) => {
    let b = slug ? bodies.get(slug) : undefined
    for (let i = 0; b && b.kind !== 'planet' && b.parent && i < 4; i++) b = bodies.get(b.parent)
    return b?.kind === 'planet' ? b : undefined
  }
  // a place shown with its planet's or moon's picture (a Pyro station with none) cannot be found from it
  const worldPictures = new Set(map.bodies.map((b) => b.image).filter(Boolean))
  const placeList: FragmentItem[] = map.places
    .filter((p) => p.image && !worldPictures.has(p.image))
    .map((p) => {
      const body = p.body ? bodies.get(p.body) : undefined
      const planet = planetOf(p.body)
      const moon = body?.kind === 'moon' ? body : undefined
      return {
        slug: p.slug,
        href: `/map/${p.slug}`,
        name: p.name,
        maker: p.system,
        cat: p.kind,
        planet: planet?.name ?? null,
        moon: moon?.name ?? null,
        image: p.image,
        sub: [p.where, p.system].filter(Boolean).join(' · '),
        ...(p.aliases?.length ? { alias: p.aliases.join(' ') } : {}),
      }
    })
    .sort(byName)

  const out = { ships: shipList, gear: gearList, places: placeList }
  lists.set(lang, out)
  return out
}

const itemsOf = (mode: FragmentMode) => fragmentItems()[mode]
export const itemBySlug = (mode: FragmentMode, slug: unknown) => (typeof slug === 'string' ? itemsOf(mode).find((s) => s.slug === slug) : undefined)

// one answer per picture (the shortest slug, the base model rather than a variant sharing it). Keyed by slug, never
// by name, since names change with the language and the day's answer must not
/** @public used by the data repo (la-citadelle-donnees) */
export function answerPool(mode: FragmentMode): FragmentItem[] {
  const seen = new Map<string, FragmentItem>()
  for (const s of [...itemsOf(mode)]
    .filter((x) => x.image?.startsWith('/img/'))
    .sort((a, b) => a.slug.length - b.slug.length || a.slug.localeCompare(b.slug))) {
    if (!seen.has(s.image!)) seen.set(s.image!, s)
  }
  return [...seen.values()].sort((a, b) => a.slug.localeCompare(b.slug))
}

// ------------------------------------------------------------------- the answer --

// the repository is public but the answers must not be; same secret as Citadle, another salt
export const fragmentSecret = () => process.env.CITADLE_SECRET || process.env.BETTER_AUTH_SECRET || 'citadle-local'
const hmac = (text: string) => crypto.createHmac('sha256', fragmentSecret()).update(`fragment|${text}`).digest('base64url')

// a day's answer stays the same all day whatever the deploys bring (lib/games/pick.ts); a free game draws from its seed
export function answerOf(mode: FragmentMode, day: string, free?: string): FragmentItem {
  const pool = answerPool(mode)
  if (free)
    return pool[
      parseInt(
        crypto
          .createHash('sha256')
          .update(hmac(`free|${mode}|${free}`))
          .digest('hex')
          .slice(0, 12),
        16,
      ) % pool.length
    ]
  return dailyPick(pool, day, hmac, mode)
}

// ------------------------------------------------------------------- token --

// a player's game: its mode, its day, its run (one per game), the slugs guessed in order, found, gave up, and the seed
// of a free game (no board for those)
interface Run {
  m: FragmentMode
  d: string
  r: string
  g: string[]
  w?: 1
  u?: 1
  f?: string
}

const tokens = runTokens<Run>(hmac, (run) => isMode(run.m) && isDayKey(run.d))
export const sign = tokens.sign
export const readToken = tokens.read

export const newRun = (mode: FragmentMode, free: boolean, day = dayKey()): Run => ({
  m: mode,
  d: day,
  r: randomRunId(),
  g: [],
  ...(free ? { f: randomRunId() } : {}),
})
export const canGuess = (run: Run) => !run.w && !run.u && run.g.length < MAX_GUESSES
export const runAnswer = (run: Run) => answerOf(run.m, run.d, run.f)
// one more step each wrong guess, the whole picture once the game is over
export const runStep = (run: Run) => (run.w || run.u ? STEPS - 1 : stepOf(run.g.length))

// a found daily game of a mode, for the board of that mode (free games have none)
export const fragmentWin =
  (mode: FragmentMode) =>
  (token: unknown): Win | null => {
    const run = readToken(token)
    return run?.w && run.m === mode && !run.f ? { day: run.d, run: run.r, tries: run.g.length } : null
  }

// ------------------------------------------------------------------- the close-up --

// where the close-up looks: the busiest part of the middle of the picture (a hull, a scope, a pauldron, not the sky nor a
// watermark in a corner), one of the best few drawn from the seed so the same ship is not seen twice the same way
const GRID_W = 96
const GRID_H = 60
async function focusOf(body: Uint8Array, W: number, H: number, seed: string): Promise<{ x: number; y: number }> {
  const { data } = await sharp(body).resize(GRID_W, GRID_H, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const lum = new Float32Array(GRID_W * GRID_H)
  const solid = new Uint8Array(GRID_W * GRID_H)
  for (let i = 0; i < lum.length; i++) {
    lum[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
    solid[i] = data[i * 4 + 3] > 128 ? 1 : 0
  }
  // window of the first step (a little wider) on the grid; the frame is 16:10, the grid squeezes the picture
  const ww = Math.max(6, Math.round(GRID_W * ZOOM[0] * 1.2))
  const wh = Math.max(4, Math.round(ww * (OUT_H / OUT_W) * (GRID_H / GRID_W) * (W / H)))
  const spots: { x: number; y: number; score: number }[] = []
  for (let cy = Math.ceil(GRID_H * 0.2); cy <= Math.floor(GRID_H * 0.8); cy += 2) {
    for (let cx = Math.ceil(GRID_W * 0.18); cx <= Math.floor(GRID_W * 0.82); cx += 2) {
      let n = 0
      let sum = 0
      let sq = 0
      let full = 0
      let edge = 0
      for (let y = cy - (wh >> 1); y < cy + (wh >> 1); y++) {
        for (let x = cx - (ww >> 1); x < cx + (ww >> 1); x++) {
          if (x < 1 || y < 1 || x >= GRID_W || y >= GRID_H) continue
          const i = y * GRID_W + x
          n += 1
          full += solid[i]
          sum += lum[i]
          sq += lum[i] * lum[i]
          edge += Math.abs(lum[i] - lum[i - 1]) + Math.abs(lum[i] - lum[i - GRID_W])
        }
      }
      if (!n) continue
      const sd = Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2))
      // an empty corner of a render on transparency is no fragment at all
      const filled = full / n
      if (filled < 0.6) continue
      spots.push({ x: cx / GRID_W, y: cy / GRID_H, score: (sd + edge / n) * filled })
    }
  }
  if (!spots.length) return { x: 0.5, y: 0.5 }
  spots.sort((a, b) => b.score - a.score)
  // the best few, far enough apart
  const picks: typeof spots = []
  for (const s of spots) {
    if (picks.every((p) => Math.hypot(p.x - s.x, p.y - s.y) > 0.08)) picks.push(s)
    if (picks.length === 5) break
  }
  const n = parseInt(crypto.createHash('sha256').update(seed).digest('hex').slice(0, 8), 16)
  return picks[n % picks.length]
}

// close-ups already cut (a few hundred: the day's pictures at every step, and free games in play)
const cut = new Map<string, Buffer>()
const KEEP = 300
const keep = (k: string, v: Buffer) => {
  cut.set(k, v)
  if (cut.size > KEEP) cut.delete(cut.keys().next().value!)
  return v
}

// 16:10, 800 px wide
const OUT_W = 800
const OUT_H = 500

// a close-up around the focus, wider at each step, the whole picture at the last
export async function fragmentPicture(run: Run): Promise<Buffer | null> {
  const answer = runAnswer(run)
  const step = runStep(run)
  const seed = `${run.m}|${run.f ?? run.d}|${answer.slug}`
  const memo = `${seed}|${step}`
  const known = cut.get(memo)
  if (known) return known
  const key = answer.image?.match(/^\/img\/([rp][0-9a-f]{16})/)?.[1]
  const url = key ? imageSource(key, snapshotTexts) : undefined
  if (!key || !url) return null
  const body = await gradedPicture(key, url, 1600)
  if (!body) return null
  const meta = await sharp(body).metadata()
  const W = meta.width ?? 0
  const H = meta.height ?? 0
  if (!W || !H) return null
  if (step === STEPS - 1) {
    const whole = await sharp(body)
      .resize(OUT_W, OUT_H, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 82 })
      .toBuffer()
    return keep(memo, whole)
  }
  const focus = await focusOf(body, W, H, seed)
  let ww = Math.round(W * ZOOM[step])
  let wh = Math.round((ww * OUT_H) / OUT_W)
  if (wh > H) {
    wh = H
    ww = Math.min(W, Math.round((wh * OUT_W) / OUT_H))
  }
  const left = Math.min(Math.max(0, Math.round(focus.x * W - ww / 2)), W - ww)
  const top = Math.min(Math.max(0, Math.round(focus.y * H - wh / 2)), H - wh)
  const piece = await sharp(body)
    .extract({ left, top, width: ww, height: wh })
    .resize(OUT_W, OUT_H, { fit: 'fill', kernel: 'lanczos3' })
    .webp({ quality: 80 })
    .toBuffer()
  return keep(memo, piece)
}
