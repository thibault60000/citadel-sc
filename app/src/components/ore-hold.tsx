import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import '@/styles/ore-hold.css'

// a mining ship's ore hold, isometric in the cargo hold's look: glass tanks of ore on a deck plate (static svg)
// also draws a tanker's hydrogen tanks, and one ore pod alone in the mining gear catalogue (`bare`, sized by `scale`)

// svg units per unit of length, the view (azimuth from the length axis, elevation) of the cargo hold
const K = 10
const [AZ, EL] = [(30 * Math.PI) / 180, (30 * Math.PI) / 180]
const [CA, SA, SE, CE] = [Math.cos(AZ), Math.sin(AZ), Math.sin(EL), Math.cos(EL)]
const P = (x: number, y: number, z: number): [number, number] => [(x * CA - z * SA) * K, ((x * SA + z * CA) * SE - y * CE) * K]
const f = (v: number) => v.toFixed(1)

// radius, body height, lid height; tanks a radius and a half apart
const R = 1
const BODY = 2.6
const LID = 0.55
const STEP = 2 * R + 0.7

const KIND = {
  ore: { title: 'Soute à minerai', note: 'le minerai brut extrait, à part des caisses' },
  fuel: { title: 'Cuves de carburant', note: 'le carburant revendu aux autres vaisseaux, à part des caisses' },
}

type Props = {
  scu: number
  pods: number | null | undefined
  kind?: 'ore' | 'fuel'
  model?: string | null
  // tank height, 1 = a MOLE pod
  scale?: number
  title?: string
  note?: string | null
  // drawing only, for a card
  bare?: boolean
  children?: React.ReactNode
}

// so a row of pods reads at a glance; 12 SCU = 1
export const podScale = (scu: number) => Math.min(1.4, Math.max(0.45, Math.sqrt(scu / 12)))

export function OreHold({ scu, pods, kind = 'ore', model, scale = 1, title, note, bare, children }: Props) {
  const k = KIND[kind]
  const H = BODY * scale
  const fill = `ore3d-${kind}`
  const n = Math.max(1, pods ?? 1)
  // one row up to four tanks, then two
  const cols = n <= 4 ? n : Math.ceil(n / 2)
  const rows = Math.ceil(n / cols)
  const each = scu / n
  const [rx, ry] = [R * K, R * K * SE]
  // tanks back to front, so the near ones cover the far ones
  const tanks = Array.from({ length: n }, (_, i) => ({ x: (i % cols) * STEP, z: Math.floor(i / cols) * STEP }))
    .sort((a, b) => a.x * SA + a.z * CA - (b.x * SA + b.z * CA))
    .map(({ x, z }) => {
      const [cx, cy] = P(x, 0, z)
      const top = cy - H * CE * K
      // body between two screen heights: the back of the upper ellipse, the front of the lower one
      const body = (yTop: number, yBot: number) =>
        `M${f(cx - rx)},${f(yTop)}L${f(cx - rx)},${f(yBot)}A${f(rx)},${f(ry)} 0 0 0 ${f(cx + rx)},${f(yBot)}L${f(cx + rx)},${f(yTop)}A${f(rx)},${f(ry)} 0 0 0 ${f(cx - rx)},${f(yTop)}Z`
      const ring = (y: number) => `M${f(cx - rx)},${f(y)}A${f(rx)},${f(ry)} 0 0 0 ${f(cx + rx)},${f(y)}`
      const level = cy - H * 0.9 * CE * K
      return {
        key: `${x},${z}`,
        shadow: { cx, cy: cy + ry * 0.25, rx: rx * 1.18, ry: ry * 1.25 },
        shell: body(top, cy),
        ore: body(level, cy - 0.12 * K),
        surface: { cx, cy: level, rx: rx * 0.96, ry: ry * 0.96 },
        shine: `M${f(cx - rx * 0.62)},${f(top + ry * 0.5)}L${f(cx - rx * 0.62)},${f(cy - ry * 0.1)}`,
        hoops: ring(cy - H * 0.33 * CE * K) + ring(cy - H * 0.66 * CE * K),
        base: ring(cy),
        lid: `M${f(cx - rx)},${f(top)}A${f(rx)},${f(ry + LID * CE * K)} 0 0 1 ${f(cx + rx)},${f(top)}A${f(rx)},${f(ry)} 0 0 1 ${f(cx - rx)},${f(top)}Z`,
        rim: ring(top),
      }
    })
  // the deck plate under the tanks, and the frame around everything
  const [x0, x1, z0, z1] = [-R - 0.6, (cols - 1) * STEP + R + 0.6, -R - 0.6, (rows - 1) * STEP + R + 0.6]
  const plate = [P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)]
  const xs = [...plate.map((p) => p[0]), ...tanks.flatMap((t) => [t.shadow.cx - rx, t.shadow.cx + rx])]
  const ys = [...plate.map((p) => p[1]), ...tanks.map((t) => t.surface.cy - (H * 0.1 + LID) * CE * K - ry)]
  const pad = K * 0.8
  let [w, h] = [Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad]
  const [mx, my] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2]
  // a caption under a wide stage; a card frames one tall tank
  w = Math.max(w, h * (bare ? 0.85 : 1.3))
  h = Math.max(h, w * 0.5)
  const vars = { n, each: num(each, 1) }
  const label = pods
    ? kind === 'fuel'
      ? n > 1
        ? t('{n} cuves de carburant de {each} SCU', vars)
        : t('{n} cuve de carburant de {each} SCU', vars)
      : n > 1
        ? t('{n} cuves à minerai de {each} SCU', vars)
        : t('{n} cuve à minerai de {each} SCU', vars)
    : t('{title} de {scu} SCU', { title: title ?? t(k.title), scu: num(scu, 1) })

  const drawing = (
    <svg viewBox={`${f(mx - w / 2)} ${f(my - h / 2)} ${f(w)} ${f(h)}`} role="img" aria-label={label}>
      <defs>
        {kind === 'fuel' ? (
          <linearGradient id={fill} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#1c4f8a" />
            <stop offset="0.45" stopColor="#4aa8e8" />
            <stop offset="1" stopColor="#163f6b" />
          </linearGradient>
        ) : (
          <linearGradient id={fill} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#8a5a1c" />
            <stop offset="0.45" stopColor="#d99a3a" />
            <stop offset="1" stopColor="#6b4316" />
          </linearGradient>
        )}
        <linearGradient id="ore3d-glass" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="rgba(85,180,224,0.16)" />
          <stop offset="0.5" stopColor="rgba(85,180,224,0.04)" />
          <stop offset="1" stopColor="rgba(85,180,224,0.14)" />
        </linearGradient>
      </defs>
      <polygon className="ore3d-plate" points={plate.map((p) => p.map(f).join(',')).join(' ')} />
      {tanks.map((t) => (
        <g key={t.key}>
          <ellipse className="ore3d-shadow" {...t.shadow} />
          <path className="ore3d-shell" d={t.shell} />
          <path d={t.ore} fill={`url(#${fill})`} />
          <ellipse className="ore3d-surface" {...t.surface} />
          <path className="ore3d-glass" d={t.shell} fill="url(#ore3d-glass)" />
          <path className="ore3d-hoop" d={t.hoops} />
          <path className="ore3d-hoop" d={t.base} />
          <path className="ore3d-shine" d={t.shine} />
          <path className="ore3d-lid" d={t.lid} />
          <path className="ore3d-hoop" d={t.rim} />
        </g>
      ))}
    </svg>
  )
  if (bare)
    return (
      <span className={`ore3d ore3d--${kind} ore3d--bare`}>
        <span className="ore3d-stage">{drawing}</span>
      </span>
    )

  return (
    <figure className={`ore3d ore3d--${kind}`}>
      <figcaption className="ore3d-head">
        <span className="ore3d-title">{title ?? t(k.title)}</span>
        <span className="ore3d-total">
          <b>{num(scu, 1)}</b> SCU
        </span>
      </figcaption>
      <div className="ore3d-stage">{drawing}</div>
      <p className="ore3d-sum">
        {pods ? (
          <>
            <b>{n}</b> {n > 1 ? t('cuves') : t('cuve')}
            {model ? ` ${model}` : ''} {t('de')} <b>{num(each, 1)}</b> SCU
          </>
        ) : (
          <>{t('Une seule soute')}</>
        )}
        {note !== null ? <span className="muted"> · {note ?? t(k.note)}</span> : null}
      </p>
      {children}
    </figure>
  )
}
