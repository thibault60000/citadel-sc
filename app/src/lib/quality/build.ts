// game builds as the sources spell them: '4.10.2-live.12881860' (our snapshots), '4.10.2-LIVE.12881860',
// '4.10.2' (the version alone), 'Alpha 4.10.2' (patch notes). Two builds compare on the version first,
// then on the build number when both carry one; '4.10.2' never says which hotfix it is, so it ties with any 4.10.2

/** @public used by the data repo (la-citadelle-donnees) */
export interface Build {
  major: number
  minor: number
  patch: number
  // live, ptu, eptu, tech-preview… lower case, null when the source does not say
  channel: string | null
  // the build number of the client (12913470), null when the source gives the version alone
  number: number | null
  raw: string
}

const RE = /(?:^|\s|v)(\d+)\.(\d+)(?:\.(\d+))?(?:[-\s.]?([a-z][a-z-]*))?(?:[-.\s]+(\d{5,}))?/i

/** @public used by the data repo (la-citadelle-donnees) */
export function parseBuild(raw: string | null | undefined): Build | null {
  if (!raw || typeof raw !== 'string') return null
  const m = raw.trim().match(RE)
  if (!m) return null
  const channel = m[4] ? m[4].toLowerCase().replace(/-+$/, '') : null
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3] ?? 0),
    channel: channel || null,
    number: m[5] ? Number(m[5]) : null,
    raw: raw.trim(),
  }
}

// < 0 when a is older, > 0 when newer, 0 when the same or when only one of them names its build number
/** @public used by the data repo (la-citadelle-donnees) */
export function compareBuilds(a: Build | null, b: Build | null): number {
  if (!a || !b) return 0
  const d = a.major - b.major || a.minor - b.minor || a.patch - b.patch
  if (d) return Math.sign(d)
  if (a.number && b.number) return Math.sign(a.number - b.number)
  return 0
}

// the same on strings (builds.json, ships cross-check)
export const compareRaw = (a: string | null | undefined, b: string | null | undefined) => compareBuilds(parseBuild(a), parseBuild(b))
