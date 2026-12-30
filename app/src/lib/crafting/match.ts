// matches names across datasets (a magazine and its weapon)
// pure, so the fetch scripts and the site's resolver share it

const key = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')

// "A03 Sniper Rifle Magazine (15 cap)" -> "A03 Sniper Rifle", "Boomtube Rocket" -> "Boomtube"; null when not ammunition
function ammoBase(name: string): string | null {
  const base = name
    .replace(/\s*\(\d+\s*cap\)\s*$/i, '')
    .replace(/\s+(magazine|battery|rockets?|cartridges?|drum)$/i, '')
    .trim()
  return base && base !== name.trim() ? base : null
}

// exact name first, else the shortest plain model starting with it ("P4-AR" -> "P4-AR Rifle",
// "Boomtube" -> "Boomtube Rocket Launcher"); colourways ("Vendetta "Brightstar" HMG") never win
export function weaponFinder<T extends { name: string; kind: string }>(gear: T[]): (ammo: string) => T | undefined {
  const byPrefix = new Map<string, T>()
  for (const g of gear) {
    if (g.kind !== 'weapon' || /["“”]/.test(g.name)) continue
    const words = g.name.split(/\s+/)
    for (let n = 1; n <= words.length; n++) {
      const k = key(words.slice(0, n).join(' '))
      const cur = byPrefix.get(k)
      if (!cur || g.name.length < cur.name.length) byPrefix.set(k, g)
    }
  }
  return (ammo) => {
    const words = ammoBase(ammo)?.split(/\s+/) ?? []
    // falls back to the model name alone: "Parallax Rifle Battery" goes in the "Parallax Energy Assault Rifle"
    for (let n = words.length; n >= 1; n--) {
      const hit = byPrefix.get(key(words.slice(0, n).join(' ')))
      if (hit) return hit
    }
    return undefined
  }
}
