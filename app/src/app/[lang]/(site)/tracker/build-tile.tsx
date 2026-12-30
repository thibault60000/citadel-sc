import { compareRaw } from '@/lib/quality/build'
import type { BuildsFile } from '@/lib/quality/types'
import type { UpdatesFile } from '@/lib/updates/types'
import { plural, Tile } from './shared'

export function BuildTile({ b, file }: { b: UpdatesFile['build']; file: BuildsFile | null }) {
  const current = file?.current ?? b?.current ?? null
  const per = Object.entries(file?.perSource ?? {})
  // a bare version ('4.10.2') is aligned with any build of it
  const side = (build: string | null) => (current && build ? compareRaw(build, current) : 0)
  const aligned = per.filter(([, s]) => s.build && side(s.build) === 0)
  const lagging = per.filter(([, s]) => side(s.build) < 0)
  const ahead = per.filter(([, s]) => side(s.build) > 0)
  const label = (id: string) => file?.perSource[id]?.label.replace(/\s*\(.*\)$/, '') ?? id
  return (
    <Tile icon="i-db" label="Version du jeu" tone={b?.newPatch ? 'cyan' : lagging.length ? 'amber' : current ? 'green' : undefined}>
      <p className="gl-value">
        <b className="mono sv-build">{current ?? '—'}</b>
      </p>
      <p className="gl-detail">
        {b?.newPatch ? `nouveau patch (avant ${b.previous}) · ` : ''}
        {per.length
          ? [
              plural(aligned.length, 'source alignée', 'sources alignées'),
              lagging.length ? `en retard : ${lagging.map(([id]) => label(id)).join(', ')}` : '',
              ahead.length ? `en avance : ${ahead.map(([id]) => label(id)).join(', ')}` : '',
            ]
              .filter(Boolean)
              .join(' · ')
          : 'pas encore relevée'}
      </p>
      {per.length ? (
        <ul className="sv-next">
          {per.map(([id, s]) => (
            <li key={id} title={s.error ? `injoignable : ${s.error}` : (s.raw ?? undefined)}>
              <span>{label(id)}</span>
              <b className={`mono${side(s.build) < 0 ? ' sv-rem' : side(s.build) > 0 ? ' sv-add' : ''}`}>
                {s.build ?? '—'}
                {s.error ? ' ⚠' : ''}
              </b>
            </li>
          ))}
        </ul>
      ) : null}
    </Tile>
  )
}
