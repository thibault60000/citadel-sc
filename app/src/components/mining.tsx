import Link from '@/components/link'
import type { OreImageCredit } from '@/lib/mining/image-types'
import type { Ore, OreSpot } from '@/lib/mining/types'
import { METHOD_LABEL, RARITY_ORE, pct } from '@/lib/ui'
import { sized } from '@/lib/images/key'
import { Pic } from './pic'
import { intlLocale, msg, t } from '@/i18n/runtime'

// where the planet places its rocks by ground (Nyx I), the share is an estimate and the ground is what to look for
const GROUND_LABEL: Record<string, string> = {
  granite: msg('granite'),
  limestone: msg('calcaire'),
  arid: msg('terrain aride'),
  'semi-arid': msg('terrain semi-aride'),
  temperate: msg('terrain tempéré'),
  'loose-rock': msg('rochers isolés'),
  grass: msg('prairie'),
  'stagnant-water': msg("bords d'eau stagnante"),
}
export const spotShare = (s: OreSpot) => (s.ground ? `≈ ${pct(s.chance)}` : pct(s.chance))
const spotGround = (s: OreSpot) => (s.ground?.length ? t('sol : {ground}', { ground: s.ground.map((g) => t(GROUND_LABEL[g] ?? g)).join(', ') }) : null)

// drawn ore for ores with neither picture nor glyph, in the line style of the game's commodity glyphs
export function OreGem({ rarity, size = 64 }: { rarity: string; size?: number }) {
  const c = RARITY_ORE[rarity]?.color ?? '#94a3b8'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="ore-gem">
      {/* rock */}
      <path d="M8 44 15 27 27 19 41 21 53 31 56 45 46 54 22 55Z" fill={c} fillOpacity="0.16" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
      <path
        d="M15 27 24 36 22 55 M24 36 41 33 46 54 M41 33 41 21 M41 33 53 31"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* crystals */}
      <path d="M27 19 30 6 35 18Z M35 18 42 9 41 21Z" fill={c} fillOpacity="0.55" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M30 6 31.5 18.5 M42 9 38.5 19.5" stroke="#fff" strokeOpacity="0.6" strokeWidth="1" />
      {/* glint */}
      <path d="M53 12v6M50 15h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

// photo (oreImage), else the commodity's in-game glyph (oreIcon), else the drawn ore, on the same tile
export function OrePic({ o, src, icon, size = 64 }: { o: Ore; src?: string; icon?: string; size?: number }) {
  if (!src && icon)
    return (
      <span className="commo-thumb ore-pic" style={{ '--tint': RARITY_ORE[o.rarity]?.color, width: size, height: size }}>
        <img src={sized(icon, size * 2)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="commo-thumb-icon" />
        <i className="pic-glow" aria-hidden="true" />
      </span>
    )
  if (!src)
    return (
      <span className="commo-thumb ore-pic" style={{ '--tint': RARITY_ORE[o.rarity]?.color, width: size, height: size }}>
        <OreGem rarity={o.rarity} size={Math.round(size * 0.82)} />
        <i className="pic-glow" aria-hidden="true" />
      </span>
    )
  return (
    <span className="commo-thumb commo-thumb--photo ore-pic" style={{ '--tint': RARITY_ORE[o.rarity]?.color, width: size, height: size }}>
      <Pic src={src} alt="" width={size} />
    </span>
  )
}

// credit for a photo of the same mineral on Earth, as its licence requires; game pictures carry none
export function OreCredit({ credit, className }: { credit: OreImageCredit; className?: string }) {
  if (credit.source !== 'commons') return null
  return (
    <span className={className}>
      {t('Le même minéral sur Terre, en illustration : photo')}{' '}
      <a href={credit.page} target="_blank" rel="noopener noreferrer">
        {credit.author ?? t('auteur inconnu')}
      </a>
      {credit.license ? `, ${credit.license}` : ''}
    </span>
  )
}

export function OreCard({ o, image, icon }: { o: Ore; image?: string; icon?: string }) {
  const best = o.spots[0]
  const r = RARITY_ORE[o.rarity]
  return (
    <Link href={`/minerals/${o.slug}`} className="card ore-card" style={{ '--ore': r?.color }}>
      <div className="ore-card-top">
        <OrePic o={o} src={image} icon={icon} size={54} />
        <div>
          <h3 className="card-title" style={{ fontSize: 20 }}>
            {t(o.name)}
          </h3>
          <span className={`chip ${r?.tone ?? ''}`}>{t(r?.label ?? o.rarity)}</span>
        </div>
      </div>
      <div className="chips">
        {o.methods.map((m) => (
          <span key={m} className="chip">
            {t(METHOD_LABEL[m])}
          </span>
        ))}
        {o.signature && o.methods.includes('ship') ? (
          <span className="chip mono" title={t('Signature au scanner pour une roche')}>
            Scan {o.signature.toLocaleString(intlLocale())}
          </span>
        ) : null}
      </div>
      {best ? (
        <p className="ore-best">
          {t('Meilleur endroit :')} <b>{t(best.location)}</b> <span className="muted">({best.system})</span>
          <span className="ore-best-pct">{t('{pct} des roches', { pct: spotShare(best) })}</span>
        </p>
      ) : null}
    </Link>
  )
}

// `href` comes from the server page (this module also ships to the browser: no data access here)
export function SpotBars({ spots, limit = 12, href }: { spots: OreSpot[]; limit?: number; href?: (s: OreSpot) => string | null }) {
  const shown = spots.slice(0, limit)
  const max = Math.max(...shown.map((s) => s.chance), 0.0001)
  // the richest stay blue, the poorest turn red, amber between; chances are often close (20 % against 18 %)
  // and the bars alone look all full. Compared as shown, to the tenth of a percent
  const shownPct = (v: number) => Math.round(v * 1000)
  const hi = Math.max(...shown.map((s) => shownPct(s.chance)))
  const lo = Math.min(...shown.map((s) => shownPct(s.chance)))
  const tier = (v: number) => (shownPct(v) === hi ? 'top' : shownPct(v) === lo ? 'low' : 'mid')
  return (
    <>
      <ul className="spot-bars">
        {shown.map((s) => {
          const to = href?.(s)
          return (
            <li key={`${s.location}-${s.method}`} className={`is-${tier(s.chance)}`}>
              <div className="spot-bars-top">
                <span>
                  <b>
                    {to ? (
                      <Link href={to} className="ilink">
                        {t(s.location)}
                      </Link>
                    ) : (
                      t(s.location)
                    )}
                  </b>{' '}
                  <span className="muted">· {s.system}</span>
                </span>
                <span className="spot-bars-pct">{spotShare(s)}</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${Math.max(3, (s.chance / max) * 100)}%` }} />
              </div>
              <span className="muted spot-bars-sub">
                {t(METHOD_LABEL[s.method])} · {t('teneur {min}–{max} %', { min: Math.round(s.minPct), max: Math.round(s.maxPct) })}
                {s.ground ? ` · ${spotGround(s)}` : null}
              </span>
            </li>
          )
        })}
      </ul>
      {shown.length > 2 && hi !== lo ? (
        <p className="tier-legend">
          <span className="is-top">{t('Les plus riches')}</span>
          <span className="is-mid">{t('Entre les deux')}</span>
          <span className="is-low">{t('Les moins riches')}</span>
        </p>
      ) : null}
    </>
  )
}
