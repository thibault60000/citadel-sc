'use client'
// members' shared ships (by career, size, maker) and blueprints (by kind), filterable by member and name
// lists arrive whole from the server, an organisation holds a few hundred at most
import { useMemo, useState } from 'react'
import { useT } from '@/i18n/client'
import Link from '@/components/link'
import { sized } from '@/lib/images/key'
import { norm } from '@/lib/search/match'
import { msg } from '@/i18n/runtime'

interface FleetShipView {
  slug: string
  href: string
  name: string
  maker: string | null
  career: string | null
  careerLabel: string | null
  size: number | null
  sizeLabel: string | null
  image: string | null
  concept: boolean
  owners: { name: string; count: number }[]
  count: number
}
interface BlueprintView {
  slug: string
  href: string
  name: string
  kind: string
  kindLabel: string
  maker: string | null
  image: string | null
  owners: string[]
}

const SIZE_GROUPS: [string, (n: number | null) => boolean][] = [
  [msg('Petit'), (n) => n != null && n <= 2],
  [msg('Moyen'), (n) => n === 3],
  [msg('Grand'), (n) => n === 4],
  [msg('Capital'), (n) => n != null && n >= 5],
]

function Chips<T extends string>({
  all,
  on,
  set,
  label,
  labels,
}: {
  all: T[]
  on: T | null
  set: (v: T | null) => void
  label: string
  labels?: Record<string, string>
}) {
  const t = useT()
  return (
    <div className="org-filter">
      <p className="org-label">{label}</p>
      <div className="chips">
        <button type="button" className="org-chip" aria-pressed={on == null} onClick={() => set(null)}>
          {t('Tous')}
        </button>
        {all.map((v) => (
          <button key={v} type="button" className="org-chip" aria-pressed={on === v} onClick={() => set(on === v ? null : v)}>
            {labels?.[v] ?? v}
          </button>
        ))}
      </div>
    </div>
  )
}

export function FleetBrowser({
  ships,
  blueprints,
  members,
  start,
}: {
  ships: FleetShipView[]
  blueprints: BlueprintView[]
  members: string[]
  start: 'ships' | 'blueprints'
}) {
  const t = useT()
  const [view, setView] = useState(start)
  const [q, setQ] = useState('')
  const [member, setMember] = useState('')
  const [career, setCareer] = useState<string | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const [maker, setMaker] = useState<string | null>(null)
  const [kind, setKind] = useState<string | null>(null)
  const [sort, setSort] = useState<'count' | 'name'>('count')

  const careers = useMemo(() => {
    const m = new Map<string, string>()
    for (const s of ships) if (s.career) m.set(s.career, s.careerLabel ?? s.career)
    return m
  }, [ships])
  const makers = useMemo(() => [...new Set(ships.map((s) => s.maker).filter((x): x is string => Boolean(x)))].sort(), [ships])
  const kinds = useMemo(() => {
    const m = new Map<string, string>()
    for (const b of blueprints) m.set(b.kind, b.kindLabel)
    return m
  }, [blueprints])

  const nq = norm(q)
  const shownShips = ships
    .filter((s) => !nq || norm(`${s.name} ${s.maker ?? ''} ${s.owners.map((o) => o.name).join(' ')}`).includes(nq))
    .filter((s) => !member || s.owners.some((o) => o.name === member))
    .filter((s) => !career || s.career === career)
    .filter((s) => !maker || s.maker === maker)
    .filter((s) => !size || SIZE_GROUPS.find(([k]) => k === size)![1](s.size))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : b.count - a.count || a.name.localeCompare(b.name)))
  const shownBp = blueprints
    .filter((b) => !nq || norm(`${b.name} ${b.maker ?? ''} ${b.owners.join(' ')}`).includes(nq))
    .filter((b) => !member || b.owners.includes(member))
    .filter((b) => !kind || b.kind === kind)
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : b.owners.length - a.owners.length || a.name.localeCompare(b.name)))
  const total =
    view === 'ships' ? shownShips.reduce((n, s) => n + (member ? (s.owners.find((o) => o.name === member)?.count ?? 0) : s.count), 0) : shownBp.length

  return (
    <div className="org-browser">
      <div className="org-seg" role="tablist" aria-label={t('Vue')}>
        <button type="button" role="tab" aria-selected={view === 'ships'} onClick={() => setView('ships')}>
          {t('Vaisseaux')} · {ships.reduce((n, s) => n + s.count, 0)}
        </button>
        <button type="button" role="tab" aria-selected={view === 'blueprints'} onClick={() => setView('blueprints')}>
          {t('Plans')} · {blueprints.length}
        </button>
      </div>
      <div className="org-split">
        <aside className="org-filters">
          <label className="org-field">
            <span className="org-label">{t('Chercher')}</span>
            <input className="org-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Nom, constructeur, membre…')} />
          </label>
          <label className="org-field">
            <span className="org-label">{t('Membre')}</span>
            <select className="org-input" value={member} onChange={(e) => setMember(e.target.value)}>
              <option value="">{t('Tous les membres')}</option>
              {members.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          {view === 'ships' ? (
            <>
              <Chips label={t('Métier')} all={[...careers.keys()]} labels={Object.fromEntries(careers)} on={career} set={setCareer} />
              <Chips
                label={t('Taille')}
                all={SIZE_GROUPS.map(([k]) => k)}
                labels={Object.fromEntries(SIZE_GROUPS.map(([k]) => [k, t(k)]))}
                on={size}
                set={setSize}
              />
              <label className="org-field">
                <span className="org-label">{t('Constructeur')}</span>
                <select className="org-input" value={maker ?? ''} onChange={(e) => setMaker(e.target.value || null)}>
                  <option value="">{t('Tous')}</option>
                  {makers.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <Chips label={t('Type')} all={[...kinds.keys()]} labels={Object.fromEntries(kinds)} on={kind} set={setKind} />
          )}
          <label className="org-field">
            <span className="org-label">{t('Trier')}</span>
            <select className="org-input" value={sort} onChange={(e) => setSort(e.target.value as 'count' | 'name')}>
              <option value="count">{view === 'ships' ? t('Les plus nombreux') : t('Les plus répandus')}</option>
              <option value="name">{t('Par nom')}</option>
            </select>
          </label>
        </aside>
        <div className="org-results">
          <p className="org-mono org-dim">{view === 'ships' ? t('{n} vaisseaux', { n: total }) : t('{n} plans', { n: total })}</p>
          {view === 'ships' ? (
            shownShips.length ? (
              <div className="org-ship-grid">
                {shownShips.map((s) => (
                  <Link key={s.slug} href={s.href} className="org-ship">
                    <span className="org-ship-pic">{s.image ? <img src={sized(s.image, 480)} alt="" loading="lazy" /> : null}</span>
                    <span className="org-ship-body">
                      <span className="org-ship-top">
                        <b>{s.name}</b>
                        <span className="org-count-badge">×{member ? (s.owners.find((o) => o.name === member)?.count ?? 0) : s.count}</span>
                      </span>
                      <span className="org-mono org-dim">
                        {[s.maker, s.careerLabel, s.sizeLabel, s.concept ? t('Concept') : null].filter(Boolean).join(' · ')}
                      </span>
                      <span className="org-owners">{s.owners.map((o) => (o.count > 1 ? `${o.name} ×${o.count}` : o.name)).join(', ')}</span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="empty">{t('Aucun vaisseau ne correspond.')}</p>
            )
          ) : shownBp.length ? (
            <div className="panel org-table-wrap">
              <table className="org-table">
                <thead>
                  <tr>
                    <th>{t('Plan')}</th>
                    <th>{t('Type')}</th>
                    <th>{t('Membres qui l’ont')}</th>
                  </tr>
                </thead>
                <tbody>
                  {shownBp.map((b) => (
                    <tr key={b.slug}>
                      <td>
                        <Link href={b.href} className="org-bp">
                          {b.image ? <img src={sized(b.image, 160)} alt="" loading="lazy" /> : <span className="org-game-dot" aria-hidden="true" />}
                          <b>{b.name}</b>
                        </Link>
                      </td>
                      <td className="org-mono org-tone-violet">{b.kindLabel}</td>
                      <td className="org-dim">{b.owners.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty">{t('Aucun plan ne correspond.')}</p>
          )}
        </div>
      </div>
    </div>
  )
}
