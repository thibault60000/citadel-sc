import { KIND, SIZE_NAME, type ShieldClass, type SizeTier } from '@/lib/guides/armor'
import { LAYERS, MARKERS, TIMELINE, type MarkColor, type Marker } from '@/lib/guides/armor-content'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { StatGlyph, type StatIcon } from './stat-glyph'
import '@/styles/armor-charts.css'

// charts of the shields, armor and deflection guide, drawn on the server

const LANES = [
  { key: 'energy', label: 'Énergie', color: KIND.energy.color, icon: 'em' },
  { key: 'physical', label: 'Balistique', color: KIND.physical.color, icon: 'dps' },
  { key: 'distortion', label: 'Distorsion', color: '#a78bfa', icon: 'boost' },
] as const
// how far each damage type gets, as the layers it reaches with strength (1) or a share (0.5)
const REACH: Record<(typeof LANES)[number]['key'], number[]> = {
  energy: [1, 1, 0.6, 0.25],
  physical: [0.8, 1, 0.75, 0.75],
  distortion: [1, 0.15, 0, 1],
}
const LAYER_ICON: Record<string, StatIcon> = { shield: 'shield', armor: 'hull', hull: 'alpha', parts: 'cooler' }

// one shot of each damage type crossing the four layers
export function ShotPath() {
  return (
    <div className="arm-path">
      <div className="arm-path-head" aria-hidden="true">
        <span />
        {LAYERS.map((l) => (
          <span key={l.key} className="arm-path-layer">
            <StatGlyph name={LAYER_ICON[l.key]} size={16} />
            {t(l.name)}
          </span>
        ))}
      </div>
      {LANES.map((lane) => (
        <div key={lane.key} className="arm-path-lane" style={{ '--k': lane.color }}>
          <span className="arm-path-kind">
            <StatGlyph name={lane.icon} size={16} />
            {t(lane.label)}
            <i className="arm-path-shot" aria-hidden="true" />
          </span>
          {LAYERS.map((l, i) => (
            <div key={l.key} className="arm-path-cell" style={{ '--r': REACH[lane.key][i] }}>
              <span className="arm-path-bar" aria-hidden="true" />
              <p>
                <span className="arm-path-mob">{t('{layer} :', { layer: t(l.name) })} </span>
                {t(l[lane.key])}
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// the deflection thresholds of each size class, physical and energy: spread and middle ship, log scale
export function ThresholdLadder({ tiers }: { tiers: SizeTier[] }) {
  const lo = Math.log10(3)
  const hi = Math.log10(700)
  const x = (v: number) => `${((Math.log10(v) - lo) / (hi - lo)) * 100}%`
  const ticks = [5, 10, 20, 50, 100, 200, 500]
  return (
    <div className="panel arm-ladder">
      <div className="arm-ladder-axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} style={{ left: x(tick) }}>
            {tick}
          </span>
        ))}
      </div>
      {tiers.map((tier) => (
        <div key={tier.size} className="arm-ladder-row">
          <div className="arm-ladder-name">
            <b>
              {t('Taille {size}', { size: tier.size })} · {t(SIZE_NAME[tier.size])}
            </b>
            <small>{tier.examples.join(', ')}</small>
          </div>
          <div className="arm-ladder-track">
            {(['physical', 'energy'] as const).map((k) => (
              <div key={k} className="arm-ladder-line" style={{ '--k': KIND[k].color }}>
                <i className="arm-ladder-span" style={{ left: x(tier[k].min), width: `calc(${x(tier[k].max)} - ${x(tier[k].min)})` }} />
                <i
                  className="arm-ladder-mid"
                  style={{ left: x(tier[k].mid) }}
                  title={t('{kind} : {mid} au milieu, de {min} à {max}', { kind: t(KIND[k].label), mid: tier[k].mid, min: tier[k].min, max: tier[k].max })}
                />
                <span className="arm-ladder-val" style={{ left: x(tier[k].mid) }}>
                  {tier[k].mid}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="arm-legend">
        <i style={{ background: KIND.physical.color }} /> {t('Balistique')} <i style={{ background: KIND.energy.color }} /> {t('Énergie')} ·{' '}
        {t('trait : du plus faible au plus fort de la catégorie, point : le vaisseau du milieu. Échelle logarithmique.')}
      </p>
    </div>
  )
}

const CLASS_FR: Record<string, string> = {
  stealth: 'Furtif',
  competition: 'Compétition',
  civilian: 'Civil',
  industrial: 'Industriel',
  military: 'Militaire',
}

// the shield classes side by side: pool, regeneration, and the wait after a hit and after a collapse
export function ShieldClasses({ classes }: { classes: ShieldClass[] }) {
  const maxIdx = Math.max(...classes.flatMap((c) => [c.hp, c.regen]))
  const maxDown = Math.max(...classes.map((c) => c.down))
  return (
    <div className="panel arm-shields">
      <div className="arm-shields-head" aria-hidden="true">
        <span />
        <span>{t('Points')}</span>
        <span>{t('Régénération')}</span>
        <span>{t('Attente après un tir · après une rupture')}</span>
      </div>
      {classes.map((c) => (
        <div key={c.cls} className="arm-shields-row">
          <b>{t(CLASS_FR[c.cls] ?? c.cls)}</b>
          <span className="arm-bar" title={t('Points : indice {n} (100 = la moyenne de la même taille)', { n: c.hp })}>
            <i style={{ width: `${(c.hp / maxIdx) * 100}%` }} />
            <small>{c.hp}</small>
          </span>
          <span className="arm-bar arm-bar--regen" title={t('Régénération : indice {n}', { n: c.regen })}>
            <i style={{ width: `${(c.regen / maxIdx) * 100}%` }} />
            <small>{c.regen}</small>
          </span>
          <span className="arm-wait" title={t('{hit} s après un tir, {down} s après une rupture', { hit: num(c.delay, 1), down: num(c.down, 1) })}>
            <i className="arm-wait-down" style={{ width: `${(c.down / maxDown) * 100}%` }} />
            <i className="arm-wait-hit" style={{ width: `${(c.delay / maxDown) * 100}%` }} />
            <small>
              {num(c.delay, 1)} s · {num(c.down, 1)} s
            </small>
          </span>
        </div>
      ))}
      <p className="arm-legend">
        {t(
          'Points et régénération : indice 100 = un bouclier moyen de la même taille. Attente : secondes avant que le bouclier se remette à charger après un tir reçu (clair) et après être tombé (foncé). Tous absorbent jusqu’à 80 % des tirs balistiques.',
        )}
      </p>
    </div>
  )
}

export function PatchTimeline() {
  return (
    <ol className="arm-timeline">
      {TIMELINE.map((x) => (
        <li key={x.v} className="panel">
          <span className="arm-timeline-v">{x.v}</span>
          <div>
            <b>{t(x.title)}</b>
            <p>{t(x.text)}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

const MARK_COLOR: Record<MarkColor, string> = { shield: '#3b82f6', hull: '#f4f7fb', part: '#ef4444' }
// a stroke along each diagonal, from radius a to b, shifted sideways by d
const diag = (a: number, b: number, d = 0) =>
  [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]
    .map(([x, y]) => {
      const u = Math.SQRT1_2
      const px = -y * u * d
      const py = x * u * d
      return `M${x * u * a + px} ${y * u * a + py}L${x * u * b + px} ${y * u * b + py}`
    })
    .join('')

// one hit marker as the game's chart draws it
function MarkerArt({ m }: { m: Marker }) {
  const pairs = m.pairs ?? []
  const spread = 3.4
  return (
    <svg viewBox="-30 -30 60 60" className="arm-marker-ret" aria-hidden="true">
      <g stroke="#f4f7fb" strokeWidth="1.9" strokeLinecap="round">
        <path d="M0-14V-9M0 9V14M-14 0H-9M9 0H14" />
      </g>
      {m.nodmg ? (
        <g stroke="#f4f7fb" strokeWidth="1.5" fill="none">
          <circle r="4.6" />
          <path d="M3.2-3.2-3.2 3.2" />
        </g>
      ) : (
        <circle r="1.3" fill="#f4f7fb" />
      )}
      {m.inner ? <path d={diag(8.5, 13.5)} stroke={MARK_COLOR[m.inner]} strokeWidth="2.2" strokeLinecap="round" /> : null}
      {m.outer ? <path d={diag(16, 25)} stroke={MARK_COLOR[m.outer]} strokeWidth="2.4" strokeLinecap="round" /> : null}
      {pairs.map((c, i) => (
        <path key={i} d={diag(12, 24, (i - (pairs.length - 1) / 2) * spread)} stroke={MARK_COLOR[c]} strokeWidth="2.2" strokeLinecap="round" />
      ))}
    </svg>
  )
}

// the reticle states since 4.9, after the official chart
export function HitMarkers() {
  return (
    <div className="arm-markers">
      {MARKERS.map((m, i) => (
        <div key={m.key} className="panel arm-marker">
          <span className="arm-marker-n">{i + 1}</span>
          <MarkerArt m={m} />
          <b>{t(m.name)}</b>
          <p>{t(m.text)}</p>
        </div>
      ))}
    </div>
  )
}
