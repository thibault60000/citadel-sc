// the rules that make an item's name say what it is, shared by the fetch scripts and the site

const WEAPON_WORD = /repeater|cannon|gatling|scattergun|beam|driver|launcher|rocket|missile|torpedo|bomb|rifle|turret|lance|gun|pod/i

// a ship gun or rocket pod named by model only ("Liberator", "SF7B") reads like a ship or a part code, so the
// game's type follows ("Liberator Rocket Pod", "SF7B Ballistic Gatling")
export function withWeaponType(name: string, itemType: string | null | undefined): string {
  if (!itemType || WEAPON_WORD.test(name) || !WEAPON_WORD.test(itemType)) return name
  return `${name} ${itemType.trim()}`
}

const PIECE_WORD: Record<string, string> = { helmet: 'Helmet', core: 'Core', arms: 'Arms', legs: 'Legs' }

// the game names some helmets and leg pieces after their set's core ("ADP-mk4 Core Justified" for the helmet), so
// the real piece word replaces the wrong one
export function pieceName(name: string, piece: string | null | undefined): string {
  const own = piece ? PIECE_WORD[piece] : undefined
  if (!own || new RegExp(`\\b${own}\\b`, 'i').test(name)) return name
  const wrong = Object.values(PIECE_WORD).filter((w) => new RegExp(`\\b${w}\\b`).test(name))
  return wrong.length === 1 ? name.replace(new RegExp(`\\b${wrong[0]}\\b`), own) : name
}

// the name holds the word of another piece and not its own ("Antium Core Jet" for a helmet)
export function wrongPieceWord(name: string, piece: string | null | undefined): boolean {
  const own = piece ? PIECE_WORD[piece] : undefined
  if (!own || new RegExp(`\\b${own}\\b`, 'i').test(name)) return false
  return Object.values(PIECE_WORD).some((w) => new RegExp(`\\b${w}\\b`).test(name))
}

// names of a set's pieces by game class ("qrt_specialist_heavy_arms_01_01_13"). A misnamed piece takes the name of
// a correctly named sibling of the same colour ("Antium Helmet Maroon" -> "Antium Arms Maroon"), else gets the
// right piece word
export function fixPieceNames<T extends { name: string; piece: string | null }>(items: { item: T; cls: string }[]): Map<T, string> {
  const byClass = new Map(items.map((x) => [x.cls.toLowerCase(), x.item]))
  const out = new Map<T, string>()
  for (const { item, cls } of items) {
    if (!wrongPieceWord(item.name, item.piece)) continue
    const own = PIECE_WORD[item.piece!]
    const sibling = Object.keys(PIECE_WORD)
      .map((p) => byClass.get(cls.toLowerCase().replace(/_(helmet|core|arms|legs)_/, `_${p}_`)))
      .find((s) => s && s !== item && s.piece && !wrongPieceWord(s.name, s.piece) && new RegExp(`\\b${PIECE_WORD[s.piece]}\\b`).test(s.name))
    out.set(item, sibling ? sibling.name.replace(new RegExp(`\\b${PIECE_WORD[sibling.piece!]}\\b`), own) : pieceName(item.name, item.piece))
  }
  return out
}

// the name each maker goes by in ship names, the first word most of its ships start with if it is the maker's
// ("Drake", "C.O." for Consolidated Outland, "MISC" by its code), not a reworked hull's (Banu's "Argo ATLS IKTI")
export function makerBrands(ships: { maker: string | null | undefined; code?: string | null; name: string }[]): Map<string, string> {
  const count = new Map<string, Map<string, number>>()
  const ours = (word: string, maker: string, code: string | null | undefined) => {
    const w = word
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .slice(0, 3)
    return w.length >= 2 && (maker.toLowerCase().startsWith(w) || Boolean(code?.toLowerCase().startsWith(w)))
  }
  for (const s of ships) {
    const first = s.name.split(' ')[0]
    if (!s.maker || !first || s.name.split(' ').length < 2 || !ours(first, s.maker, s.code)) continue
    const m = count.get(s.maker) ?? new Map<string, number>()
    m.set(first, (m.get(first) ?? 0) + 1)
    count.set(s.maker, m)
  }
  return new Map([...count].map(([maker, m]) => [maker, [...m].sort((a, b) => b[1] - a[1])[0][0]]))
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// a ship's name with its maker in front, in its usual spelling: "Cutlass Black PYAM Exec" -> "Drake Cutlass Black PYAM
// Exec", "ARGO MOLE Alliance" -> "Argo MOLE Alliance". A name already led by a maker ("Esperia Glaive") is left
export function withBrand(name: string, brand: string | undefined, brands: Set<string>): string {
  if (!brand) return name
  const at = new RegExp(`(^|\\s)${escape(brand)}(?=\\s|$)`, 'i').exec(name)
  if (at) return name.slice(0, at.index + at[1].length) + brand + name.slice(at.index + at[1].length + brand.length)
  return brands.has(name.split(' ')[0]) ? name : `${brand} ${name}`
}

const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const head = (s: string) => s.toLowerCase().match(/[a-z0-9]{2,}/)?.[0] ?? ''

// two names of the same item: one holds the other ("SW16BR1" and "SW16BR1 “Buzzsaw” Repeater"), or they start the same
// way ("Singe-1" and "Singe Cannon (S1)"). "Axiom L-22 Repeater" and "ATVS Repeater" are two items
export function sameItemName(a: string, b: string): boolean {
  const x = bare(a)
  const y = bare(b)
  if (!x || !y) return false
  return x.includes(y) || y.includes(x) || (head(a).length >= 3 && head(a) === head(b))
}
