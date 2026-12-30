'use client'

import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { nb } from '@/lib/ui'
import { useHref, useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { useFleet } from '@/lib/fleet/store'
import { Icon } from './icon'
import { Pic } from './pic'

// the ship's official hold sets the load of every route
interface CargoShip {
  slug: string
  name: string
  cargo: number
  image?: string | null
  // crate sizes the hold accepts, when known
  crates?: number[]
}

// big crates decide; small ones fit nearly everywhere
const CRATE_FILTERS = [8, 16, 24, 32]

const POPULAR = [
  'drak-cutlass-black',
  'misc-freelancer-max',
  'rsi-constellation-taurus',
  'argo-raft',
  'misc-hull-a',
  'crus-c2-hercules-starlifter',
  'drak-caterpillar',
]

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function CargoShipPicker({ ships, selected, base }: { ships: CargoShip[]; selected: string | null; base: string }) {
  const t = useT()
  const local = useHref()
  const router = useRouter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [need, setNeed] = useState<number[]>([])
  const href = (slug: string) => `/routes?${base ? `${base}&` : ''}ship=${slug}`
  const hits = useMemo(() => {
    const n = norm(q.trim())
    return ships.filter((s) => (!n || norm(s.name).includes(n)) && need.every((c) => s.crates?.includes(c))).slice(0, 40)
  }, [q, ships, need])
  // cargo ships of the player's fleet, each once in fleet order, picked in one tap
  const fleet = useFleet()
  const mine = useMemo(() => {
    const seen = new Set<string>()
    return fleet.ships
      .map((f) => (seen.has(f.slug) ? null : (seen.add(f.slug), ships.find((s) => s.slug === f.slug) ?? null)))
      .filter((s): s is CargoShip => s !== null)
  }, [fleet, ships])
  const popular = POPULAR.map((p) => ships.find((s) => s.slug === p)).filter((s): s is CargoShip => Boolean(s))

  return (
    <div className="csp">
      {mine.length ? (
        <div className="csp-mine">
          <p className="eyebrow">{t('Ma flotte')}</p>
          <ul>
            {mine.map((s) => (
              <li key={s.slug}>
                <Link href={href(s.slug)} className={s.slug === selected ? 'is-on' : ''} onClick={() => setOpen(false)}>
                  <span className="csp-mine-pic">
                    <Pic src={s.image ?? null} alt="" icon="i-ship" width={160} />
                  </span>
                  <b>
                    {s.name.replace(
                      /^(Drake|MISC|RSI|Argo|Crusader|Anvil|Origin|Aegis|Banu|Consolidated Outland|Esperia|Tumbril|Greycat|Kruger|Aopoa|Mirai) /,
                      '',
                    )}
                  </b>
                  <small>{s.cargo.toLocaleString(intlLocale())} SCU</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="csp-box">
        <Icon name="i-search" size={16} />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hits[0]) router.push(local(href(hits[0].slug)))
          }}
          placeholder={t('Ton vaisseau : Cutlass, Freelancer, Taurus, Hull C…')}
          aria-label={t('Choisir un vaisseau')}
        />
        {open && hits.length ? (
          <ul className="csp-list" role="listbox">
            {hits.map((s) => (
              <li key={s.slug}>
                <Link href={href(s.slug)} className={s.slug === selected ? 'is-on' : ''} onClick={() => setOpen(false)}>
                  <span>{s.name}</span>
                  {s.crates?.length ? <small className="csp-crate">{t('caisses ≤ {size}', { size: Math.max(...s.crates) })}</small> : null}
                  <b>{s.cargo.toLocaleString(intlLocale())} SCU</b>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="csp-crates" role="group" aria-label={t('Caisses que la soute doit accepter')}>
        <span className="eyebrow">{t('Doit prendre des caisses de')}</span>
        <div className="chips">
          {CRATE_FILTERS.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip${need.includes(c) ? ' chip--cyan' : ''}`}
              aria-pressed={need.includes(c)}
              onClick={() => {
                setNeed(need.includes(c) ? need.filter((x) => x !== c) : [...need, c])
                setOpen(true)
              }}
            >
              {c} SCU
            </button>
          ))}
        </div>
        {need.length ? (
          <span className="muted">
            {hits.length ? nb(ships.filter((s) => need.every((c) => s.crates?.includes(c))).length, 'vaisseau', 'vaisseaux') : t('Aucun vaisseau')}
          </span>
        ) : null}
      </div>
      <div className="chips">
        {popular.map((s) => (
          <Link key={s.slug} href={href(s.slug)} className={`chip${s.slug === selected ? ' chip--cyan' : ''}`}>
            {s.name.replace(/^(Drake|MISC|RSI|Argo|Crusader|Anvil|Origin|Aegis) /, '')} · {s.cargo}
          </Link>
        ))}
      </div>
    </div>
  )
}
