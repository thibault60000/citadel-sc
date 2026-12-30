// how close two French ship roles are (lib/text.ts shipRole), for Citadle and Fragment: the same role, a word of the
// trade in common (« Chasseur lourd » for « Chasseur léger »), or nothing. A weight or a manner alone (« Fret léger »
// for « Chasseur léger ») says nothing of the trade

const BLANK = /^(léger|légère|moyen(ne)?|lourde?|furti(f|ve)|petit|grand|vaisseau|avec|pour)$/

const parts = (role: string) =>
  role
    .toLowerCase()
    .split(/\s*\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
const words = (role: string) => new Set(parts(role).flatMap((p) => p.split(/[\s'’-]+/).filter((w) => w.length > 3 && !BLANK.test(w))))

export function roleClue(g: string | null, a: string | null): 'hit' | 'near' | 'miss' {
  if (!g || !a) return g === a ? 'hit' : 'miss'
  // « Fret / Minage » is « Minage / Fret »
  const [pg, pa] = [parts(g).sort().join('/'), parts(a).sort().join('/')]
  if (pg === pa) return 'hit'
  const mine = words(g)
  return [...words(a)].some((w) => mine.has(w)) ? 'near' : 'miss'
}

// what makes two roles « the same », for grouping twins
export const roleKey = (r: string | null) => (r ? parts(r).sort().join('/') : '')
