// pure: no browser, no data access
//
// SC logs every blueprint received as a notification in Game.log (rotated copies in <channel>\logbackups\):
//   <2026-03-26T17:15:41.684Z> [Notice] <SHUDEvent_OnNotification> Added notification "Received Blueprint: Defiance Helmet Tactical: " [23] to queue. ...
// the text follows the game's language, and community translations add their own wording and markup:
//   ... Added notification "<EM4>Plan Reçu : Casque Defiance Tactical [BP]</EM4>: " [23] to queue. ...
// <UpdateNotificationItem> echo lines repeat it; only the "Added notification" line counts

// blueprints did not exist in the game before March 2026
const BLUEPRINT_EPOCH = Date.UTC(2026, 2, 1)

// the message is lazy up to the closing `" [n]`, so quotes inside a name survive (Demeco "Purgatory Camo" LMG)
const EVENT = /<(\d{4}-\d{2}-\d{2}T[\d:.]+Z)>.*?Added notification "(.*?)"\s*\[\d/
// "Received Blueprint: %s" (global.ini key crafting_hud_notification_received_blueprint) in english and in the
// french, german and italian community translations, plus other wordings (« Plan obtenu », « Schéma reçu », « Plano recibido »).
// Accented letters match loosely because a log read in the wrong encoding turns « ç » into one or two other characters
const RECEIVED =
  /^(?:Received Blueprint|Blueprint Received|Plan\s+re.{1,2}u|Plan\s+obtenu|Sch.{1,2}ma\s+re.{1,2}u|Bauplan\s+erhalten|Progetto\s+ricevuto|Plano\s+recibido)\s*:\s*(.+)$/i
// blueprint lines the scanner cannot read, shown when nothing is found so a new wording can be reported.
// A plain « plan » is left out, since « plan routes » and « planet » would fill the list with game tips
const HINT = /blueprint|bauplan|progett|sch.{1,2}ma|\bplans?\s+(?:de\s+fabrication|re.{1,2}u|obtenu)/i
const STAMP = /^<(\d{4}-\d{2}-\d{2}T[\d:.]+Z)>/

interface Received {
  name: string
  at: number
}

export function parseLine(line: string): Received | null {
  if (!line.includes('Added notification')) return null
  const m = EVENT.exec(line)
  if (!m) return null
  const text = m[2]
    .replace(/<[^>]*>/g, '')
    .replace(/[\s:]+$/, '')
    .trim()
  const r = RECEIVED.exec(text)
  if (!r) return null
  const at = Date.parse(m[1])
  const name = r[1]
    .replace(/\s*\[BP\]\s*$/i, '')
    .replace(/[\s:]+$/, '')
    .trim()
  return name && at >= BLUEPRINT_EPOCH ? { name, at } : null
}

// a log of tens of MB comes chunk by chunk; a line cut between chunks is finished with the next one
export class LogScanner {
  private rest = ''
  readonly names = new Map<string, number>()
  lines = 0
  // tells a log with no blueprint from a file that is no log at all
  stamped = 0
  notices = 0
  // a few blueprint lines that were not understood
  readonly hints: string[] = []
  // lines that name a blueprint in any way, read or not
  mentions = 0
  private seen = new Set<string>()
  // span the logs cover; a blueprint received before it cannot be found
  first: number | null = null
  last: number | null = null

  push(chunk: string) {
    const parts = (this.rest + chunk).split(/\r?\n/)
    this.rest = parts.pop() ?? ''
    for (const l of parts) this.take(l)
  }
  end() {
    this.take(this.rest)
    this.rest = ''
  }
  private take(line: string) {
    // tells « the game wrote no blueprint » from « the scanner misread one »
    const word = HINT.test(line)
    if (word) this.mentions++
    const stamp = STAMP.exec(line)
    if (!stamp) {
      // a line without time continues the previous one; kept as a hint only
      if (word) this.hint(line, line)
      return
    }
    this.stamped++
    const at = Date.parse(stamp[1])
    if (at >= BLUEPRINT_EPOCH) {
      if (this.first === null || at < this.first) this.first = at
      if (this.last === null || at > this.last) this.last = at
    }
    if (line.includes('Added notification')) this.notices++
    const r = parseLine(line)
    if (!r) {
      if (word) this.hint(line, line.slice(stamp[0].length))
      return
    }
    this.lines++
    this.names.set(r.name, Math.max(this.names.get(r.name) ?? 0, r.at))
  }
  // the same message at another time or queue position is shown once
  private hint(line: string, body: string) {
    if (this.hints.length >= 12) return
    const key = body.replace(/\d+/g, '#')
    if (this.seen.has(key)) return
    this.seen.add(key)
    this.hints.push(line.length > 260 ? `${line.slice(0, 260)}…` : line)
  }
}

// ignores quotes, accents, case and spaces
const normName = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

// accepts log lines, a json list (names or objects with a name), a csv or one name per line
export function namesFromText(raw: string): string[] {
  const text = raw.trim()
  if (!text) return []
  const logged = new LogScanner()
  logged.push(text)
  logged.end()
  if (logged.names.size) return [...logged.names.keys()]
  try {
    const data: unknown = JSON.parse(text)
    const list: unknown[] = Array.isArray(data)
      ? data
      : (((data && typeof data === 'object' ? Object.values(data).find(Array.isArray) : null) as unknown[] | null) ?? [])
    const out: string[] = []
    for (const x of list) {
      if (typeof x === 'string') out.push(x)
      else if (x && typeof x === 'object') {
        const o = x as Record<string, unknown>
        const n = [o.name, o.title, o.blueprint, o.item].find((v) => typeof v === 'string' && v)
        if (typeof n === 'string') out.push(n)
      }
    }
    if (out.length) return out.map((s) => s.trim()).filter(Boolean)
  } catch {
    // not json: lines
  }
  return text
    .split(/\r?\n/)
    .map((l) =>
      l
        .split(/[,;\t]/)[0]
        .replace(/^["'\s•*-]+|["'\s]+$/g, '')
        .trim(),
    )
    .filter((l) => l.length > 2 && !/^(name|nom|blueprint|plan)$/i.test(l))
}

interface BlueprintRef {
  slug: string
  name: string
  nameFr?: string | null
  // names in the community translations (french, german, italian), as their logs write them
  aliases?: string[]
}

export interface Matched {
  slugs: string[]
  // a new blueprint, a game in another language
  unknown: string[]
}

const STARSTRINGS = /^[A-Za-z]+\/\d{1,2}\/[A-Za-z]\s+/

export function matchNames(names: Iterable<string>, blueprints: BlueprintRef[]): Matched {
  const by = new Map<string, string[]>()
  const put = (n: string, slug: string) => {
    const k = normName(n)
    if (k && !by.get(k)?.includes(slug)) by.set(k, [...(by.get(k) ?? []), slug])
  }
  for (const b of blueprints) put(b.name, b.slug)
  // a translated name never overrides an english one, since another plan may have that english name
  const english = new Set(by.keys())
  for (const b of blueprints) for (const a of b.aliases ?? []) if (!english.has(normName(a))) put(a, b.slug)
  // longest first, so a decorated name matches the most precise plan it holds
  const keys = [...by.keys()].filter((k) => k.length >= 6).sort((a, b) => b.length - a.length)
  const inside = (raw: string) => {
    for (let i = 0; i < keys.length; i++) {
      if (!raw.includes(keys[i])) continue
      // two different names of the same length would be a guess, refused
      for (let j = i + 1; j < keys.length && keys[j].length === keys[i].length; j++) if (raw.includes(keys[j])) return undefined
      return by.get(keys[i])
    }
    return undefined
  }
  const slugs = new Set<string>()
  const unknown: string[] = []
  for (const name of names) {
    // the StarStrings mod writes ship components as « Mil/2/A Name »
    const bare = name.replace(STARSTRINGS, '')
    const hit = by.get(normName(name)) ?? by.get(normName(bare)) ?? inside(normName(bare))
    if (hit) hit.forEach((s) => slugs.add(s))
    else unknown.push(name)
  }
  return { slugs: [...slugs], unknown }
}

// Win+R accepts this as is
export const LIVE_FOLDER = '%ProgramFiles%\\Roberts Space Industries\\StarCitizen\\LIVE'
