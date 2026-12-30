import { Icon } from '@/components/icon'
import type { QualityReport } from '@/lib/quality/types'
import { shortDate, type Tone } from '@/lib/updates/monitor'
import { pct, plural } from './shared'

// one line per finding, to judge the source's reliability at a glance
function reliability(q: QualityReport | undefined): { tone: Tone; items: string[] } | null {
  if (!q) return null
  const items: string[] = []
  let tone: Tone = 'green'
  const p = q.placeholders
  const out = (p?.excluded.length ?? 0) + (p?.images.length ?? 0) + (p?.nested.length ?? 0)
  if (out) items.push(plural(out, 'bouche-trou retiré', 'bouche-trous retirés'))
  if (p?.reported.length) items.push(`${plural(p.reported.length, 'id de travail', 'ids de travail')} (noms corrects, gardés)`)
  const oob = (q.outOfBounds ?? []).reduce((n, i) => n + i.count, 0)
  if (oob) {
    items.push(`${plural(oob, 'valeur hors bornes', 'valeurs hors bornes')} (${(q.outOfBounds ?? []).map((i) => i.field).join(', ')})`)
    tone = 'amber'
  }
  const fill = Object.entries(q.fill ?? {}).sort((a, b) => a[1] - b[1])
  if (fill.length) items.push(`remplissage le plus bas : ${fill[0][0]} ${Math.round(fill[0][1] * 100)} %`)
  if (q.fillDrops?.length) {
    items.push(`remplissage en chute : ${q.fillDrops.map((d) => `${d.field} ${Math.round(d.before * 100)} → ${Math.round(d.now * 100)} %`).join(', ')}`)
    tone = 'red'
  }
  const jumps = (q.staticJumps ?? []).filter((j) => j.withoutPatch)
  if (jumps.length) {
    items.push(`stats figées modifiées sans nouveau build : ${jumps.map((j) => `${j.field} ×${j.count}`).join(', ')}`)
    if (tone === 'green') tone = 'amber'
  }
  if (q.priceDates?.median)
    items.push(`prix relevés : médiane le ${shortDate(q.priceDates.median)}, le plus récent le ${shortDate(q.priceDates.newest ?? q.priceDates.median)}`)
  for (const w of q.warnings ?? []) {
    items.push(w)
    if (tone === 'green') tone = 'amber'
  }
  const x = q.crossCheck
  if (x) {
    items.push(
      `${x.recoupe} recoupés, ${x.aVerifier} à vérifier sur ${x.checked} · FleetYards ${pct(x.byReference.fleetyards.agree, x.byReference.fleetyards.compared)}, RSI ${pct(x.byReference.rsi.agree, x.byReference.rsi.compared)} d’accord`,
    )
  }
  if (q.rejected) tone = 'red'
  return { tone, items: items.length ? items : ['rien à signaler'] }
}

export function Reliability({ q }: { q: QualityReport | undefined }) {
  const r = reliability(q)
  if (!r) return null
  return (
    <div className={`sv-rel sv-rel--${r.tone}`}>
      <p className="sv-rel-head">
        <Icon name={r.tone === 'green' ? 'i-check' : 'i-alert'} size={12} /> Fiabilité
        {q?.rows ? <span className="muted"> · {plural(q.rows, 'ligne contrôlée', 'lignes contrôlées')}</span> : null}
      </p>
      <ul>
        {r.items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  )
}
