'use client'

import type { ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { toneVar, type Tone } from './tone'

// small drawings in a 360 × 190 box, in the colour of their card

export interface SceneProps {
  // moving parts only run on the active card
  on: boolean
  still: boolean
  mac: boolean
}

function Use({ id, x, y, s, className }: { id: string; x: number; y: number; s: number; className?: string }) {
  return <use href={`#${id}`} x={x} y={y} width={s} height={s} className={className} />
}

// moving parts travel along their path on the active card; elsewhere, or with reduced motion,
// they rest at a point of it (or are not drawn when there is none)
function Mover({
  on,
  still,
  path,
  dur,
  begin = '0s',
  rotate,
  at,
  className,
  children,
}: {
  on: boolean
  still: boolean
  path: string
  dur: string
  begin?: string
  rotate?: boolean
  at?: [number, number, number]
  className?: string
  children: ReactNode
}) {
  const moving = on && !still
  if (!moving && !at) return null
  return (
    <g className={className} transform={moving || !at ? undefined : `translate(${at[0]} ${at[1]}) rotate(${at[2]})`}>
      {children}
      {moving ? <animateMotion path={path} dur={dur} begin={begin} repeatCount="indefinite" rotate={rotate ? 'auto' : undefined} /> : null}
    </g>
  )
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg className="gs" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid meet">
      {children}
    </svg>
  )
}

const RING: { id: string; tone: Tone }[] = [
  { id: 'i-event', tone: 'green' },
  { id: 'i-cart', tone: 'amber' },
  { id: 'i-arrow-up', tone: 'amber' },
  { id: 'i-swap', tone: 'blue' },
  { id: 'i-ship', tone: 'blue' },
  { id: 'i-bookmark', tone: 'green' },
  { id: 'i-search', tone: 'ink' },
]

export function Welcome() {
  return (
    <Frame>
      <ellipse className="gs-orbit" cx="180" cy="95" rx="138" ry="66" />
      <ellipse className="gs-orbit gs-orbit--b" cx="180" cy="95" rx="92" ry="40" />
      <circle className="gs-glow" cx="180" cy="95" r="56" />
      <g className="gs-hex">
        <Use id="i-logo" x={144} y={59} s={72} />
      </g>
      {RING.map((r, i) => {
        const a = (-90 + (i * 360) / RING.length) * (Math.PI / 180)
        const x = 180 + Math.cos(a) * 138
        const y = 95 + Math.sin(a) * 66
        return (
          <g key={r.id} className="gs-pop" style={{ animationDelay: `${120 + i * 70}ms`, '--t': toneVar(r.tone) }}>
            <g className="gs-float" style={{ animationDelay: `${i * 300}ms` }}>
              <rect className="gs-tile" x={x - 17} y={y - 17} width="34" height="34" rx="10" />
              <Use id={r.id} x={x - 9} y={y - 9} s={18} className="gs-tile-ico" />
            </g>
          </g>
        )
      })}
    </Frame>
  )
}

export function Events() {
  const t = useT()
  const tiles: [string, string][] = [
    ['03', 'jours'],
    ['14', 'heures'],
    ['27', 'min'],
  ]
  const nodes = [86, 146, 206, 266]
  return (
    <Frame>
      <rect className="gs-panel" x="58" y="22" width="244" height="146" rx="16" />
      <g className="gs-pop">
        <rect className="gs-live" x="74" y="36" width="88" height="20" rx="10" />
        <circle className="gs-live-dot" cx="86" cy="46" r="3.5" />
        <text className="gs-mono gs-live-txt" x="96" y="49.5">
          {t('EN COURS')}
        </text>
      </g>
      <Use id="i-clock" x={268} y={36} s={18} className="gs-dim-ico" />
      {tiles.map(([n, l], i) => (
        <g key={l} className="gs-pop" style={{ animationDelay: `${100 + i * 90}ms` }}>
          <rect className="gs-cell" x={74 + i * 74} y="66" width="64" height="48" rx="10" />
          <text className={`gs-num${i === 2 ? ' gs-tick' : ''}`} x={106 + i * 74} y="94" textAnchor="middle">
            {n}
          </text>
          <text className="gs-unit" x={106 + i * 74} y="107" textAnchor="middle">
            {t(l)}
          </text>
        </g>
      ))}
      <line className="gs-track" x1="86" y1="144" x2="266" y2="144" />
      <line className="gs-track-on" x1="86" y1="144" x2="206" y2="144" />
      {nodes.map((x, i) => (
        <g key={x} className="gs-pop" style={{ animationDelay: `${420 + i * 110}ms` }}>
          {i === 2 ? <circle className="gs-pulse" cx={x} cy="144" r="9" /> : null}
          <circle className={i < 2 ? 'gs-node is-done' : i === 2 ? 'gs-node is-now' : 'gs-node'} cx={x} cy="144" r={i === 3 ? 11 : 8} />
          {i < 2 ? <Use id="i-check" x={x - 5} y={139} s={10} className="gs-node-ico" /> : null}
          {i === 3 ? <Use id="i-gem" x={x - 7} y={137} s={14} className="gs-gem" /> : null}
        </g>
      ))}
    </Frame>
  )
}

const CART_PATH = 'M66 146 C 104 74 150 148 196 98 S 266 40 298 64'
export function Cart({ on, still }: SceneProps) {
  const t = useT()
  const pins: [number, number, string][] = [
    [66, 146, 'Casque'],
    [196, 98, 'Fusil'],
    [298, 64, 'Vaisseau'],
  ]
  return (
    <Frame>
      <rect className="gs-map" x="16" y="12" width="328" height="166" rx="18" />
      <circle className="gs-planet" cx="118" cy="62" r="20" />
      <circle className="gs-planet" cx="280" cy="146" r="13" />
      <path className="gs-route-base" d={CART_PATH} />
      <path className="gs-route" d={CART_PATH} pathLength="100" />
      {pins.map(([x, y, l], i) => (
        <g key={l} className="gs-pop" style={{ animationDelay: `${300 + i * 260}ms` }}>
          <circle className="gs-pin" cx={x} cy={y} r="12" />
          <text className="gs-mono gs-pin-n" x={x} y={y + 4} textAnchor="middle">
            {i + 1}
          </text>
          <text className="gs-label" x={x + (i === 2 ? 0 : 18)} y={y + (i === 2 ? 28 : 4)} textAnchor={i === 2 ? 'middle' : 'start'}>
            {t(l)}
          </text>
        </g>
      ))}
      <Mover className="gs-ship" on={on} still={still} path={CART_PATH} dur="5s" rotate at={[128, 114, 8]}>
        <g transform="rotate(90) translate(-8 -8)">
          <Use id="i-ship" x={0} y={0} s={16} />
        </g>
      </Mover>
      <g className="gs-pop">
        <rect className="gs-tile gs-tile--on" x="30" y="26" width="42" height="42" rx="12" />
        <Use id="i-cart" x={40} y={36} s={22} className="gs-tile-ico" />
        <circle className="gs-badge" cx="70" cy="28" r="9" />
        <text className="gs-mono gs-badge-n" x="70" y="31.5" textAnchor="middle">
          3
        </text>
      </g>
    </Frame>
  )
}

const TRADE_PATH = 'M76 112 Q 180 6 284 112'
export function Routes({ on, still }: SceneProps) {
  const t = useT()
  return (
    <Frame>
      <path className="gs-route-base" d={TRADE_PATH} />
      <path className="gs-route" d={TRADE_PATH} pathLength="100" />
      <Mover className="gs-crate" on={on} still={still} path={TRADE_PATH} dur="3.2s" at={[180, 59, 0]}>
        <g transform="translate(-9 -9)">
          <Use id="i-box" x={0} y={0} s={18} />
        </g>
      </Mover>
      {[
        [76, 'Achat'],
        [284, 'Revente'],
      ].map(([x, l], i) => (
        <g key={l} className="gs-pop" style={{ animationDelay: `${i * 160}ms` }}>
          <circle className={`gs-station${i ? ' is-on' : ''}`} cx={x} cy="122" r="22" />
          <Use id="i-orbit" x={(x as number) - 11} y={111} s={22} className={i ? 'gs-tile-ico' : 'gs-dim-ico'} />
          <text className="gs-label gs-up" x={x} y="162" textAnchor="middle">
            {t(l as string)}
          </text>
        </g>
      ))}
      <g className="gs-pop" style={{ animationDelay: '380ms' }}>
        <path className="gs-area" d="M128 172 L128 160 L152 156 L174 150 L196 140 L216 128 L234 116 L234 172 Z" />
        <polyline className="gs-spark" points="128,160 152,156 174,150 196,140 216,128 234,116" />
        <circle className="gs-spark-dot" cx="234" cy="116" r="4" />
      </g>
      {[0, 1, 2].map((i) => (
        <circle key={i} className="gs-coin" cx={284 + (i - 1) * 12} cy="92" r="4" style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
    </Frame>
  )
}

export function Compare() {
  const rows = [
    [0.84, 0.56],
    [0.42, 0.88],
    [0.7, 0.52],
  ]
  return (
    <Frame>
      {[0, 1].map((side) => {
        const x = side ? 206 : 38
        return (
          <g key={side} className="gs-pop" style={{ animationDelay: `${side * 140}ms` }}>
            <rect className="gs-panel" x={x} y="20" width="116" height="150" rx="16" />
            <g className={side ? 'gs-sil gs-sil--b' : 'gs-sil'}>
              <use href={side ? '#sil-freelancer' : '#sil-arrow'} x={x + 14} y="30" width="88" height="40" />
            </g>
            <rect className="gs-skel" x={x + 16} y="80" width={side ? 58 : 72} height="7" rx="3.5" />
            {rows.map((r, i) => {
              const win = r[side] > r[1 - side]
              return (
                <g key={i}>
                  <rect className="gs-bar-bg" x={x + 16} y={100 + i * 22} width="84" height="7" rx="3.5" />
                  <rect
                    className={`gs-bar${win ? ' is-win' : ''}`}
                    x={x + 16}
                    y={100 + i * 22}
                    width={84 * r[side]}
                    height="7"
                    rx="3.5"
                    style={{ animationDelay: `${300 + i * 120 + side * 60}ms` }}
                  />
                </g>
              )
            })}
          </g>
        )
      })}
      <g className="gs-pop" style={{ animationDelay: '260ms' }}>
        <circle className="gs-vs" cx="180" cy="95" r="20" />
        <g className="gs-vs-ico">
          <Use id="i-swap" x={169} y={84} s={22} />
        </g>
      </g>
    </Frame>
  )
}

export function Sheet() {
  const t = useT()
  const stats: [string, number][] = [
    ['i-box', 0.72],
    ['i-target', 0.55],
    ['i-shield', 0.86],
    ['i-fuel', 0.4],
  ]
  return (
    <Frame>
      <g className="gs-hud">
        <path d="M30 34 V24 H42 M206 24 H218 V34 M218 156 V166 H206 M42 166 H30 V156" />
      </g>
      <g className="gs-pop">
        <g className="gs-sil">
          <use href="#sil-cutlass" x="34" y="48" width="180" height="83" />
        </g>
      </g>
      <g className="gs-scan">
        <rect x="34" y="0" width="180" height="26" className="gs-scan-trail" />
        <rect x="34" y="25" width="180" height="1.5" className="gs-scan-line" />
      </g>
      <text className="gs-mono gs-label" x="36" y="180">
        {t('EN UN COUP D’ŒIL')}
      </text>
      <rect className="gs-panel" x="236" y="24" width="98" height="142" rx="14" />
      {stats.map(([id, v], i) => (
        <g key={id} className="gs-pop" style={{ animationDelay: `${180 + i * 100}ms` }}>
          <Use id={id} x={248} y={38 + i * 32} s={15} className="gs-dim-ico" />
          <rect className="gs-bar-bg" x="270" y={43 + i * 32} width="52" height="6" rx="3" />
          <rect className="gs-bar is-win" x="270" y={43 + i * 32} width={52 * v} height="6" rx="3" style={{ animationDelay: `${320 + i * 110}ms` }} />
        </g>
      ))}
    </Frame>
  )
}

const WK = [
  { id: 'i-box', y: 34, path: 'M74 52 C 120 52 120 95 150 95' },
  { id: 'i-gem', y: 77, path: 'M74 95 L 150 95' },
  { id: 'i-chip', y: 120, path: 'M74 138 C 120 138 120 95 150 95' },
]
export function Wikelo({ on, still }: SceneProps) {
  const t = useT()
  return (
    <Frame>
      {WK.map((w, i) => (
        <g key={w.id}>
          <path className="gs-flow" d={w.path} />
          <Mover on={on} still={still} path={w.path} dur="2.4s" begin={`${i * 0.6}s`}>
            <circle className="gs-spark-dot" r="2.6" />
          </Mover>
          <g className="gs-pop" style={{ animationDelay: `${i * 110}ms` }}>
            <rect className="gs-tile" x="36" y={w.y} width="36" height="36" rx="10" />
            <Use id={w.id} x={45} y={w.y + 9} s={18} className="gs-dim-ico gs-dim-ico--hi" />
          </g>
        </g>
      ))}
      <circle className="gs-glow" cx="180" cy="95" r="44" />
      <g className="gs-pop" style={{ animationDelay: '320ms' }}>
        <g className="gs-hex gs-hex--slow">
          <Use id="i-logo" x={150} y={65} s={60} />
        </g>
      </g>
      <path className="gs-flow" d="M212 95 H 256" />
      <path className="gs-arrow-head" d="M250 89 L257 95 L250 101" />
      <g className="gs-pop" style={{ animationDelay: '520ms' }}>
        <rect className="gs-tile gs-tile--on" x="264" y="56" width="70" height="70" rx="18" />
        <g className="gs-sil gs-sil--b">
          <use href="#sil-freelancer" x="268" y="74" width="62" height="29" />
        </g>
        <rect className="gs-live gs-live--amber" x="270" y="136" width="58" height="18" rx="9" />
        <text className="gs-mono gs-tag-txt" x="299" y="148.5" textAnchor="middle">
          {t('SPÉCIAL')}
        </text>
      </g>
    </Frame>
  )
}

export function Search({ mac }: SceneProps) {
  const t = useT()
  const rows: [string, string, number][] = [
    ['i-ship', 'Vaisseau', 112],
    ['i-orbit', 'Lieu', 84],
    ['i-chip', 'Minerai', 98],
  ]
  return (
    <Frame>
      <defs>
        <clipPath id="gs-type">
          <rect className="gs-type" x="80" y="30" width="72" height="30" />
        </clipPath>
      </defs>
      <rect className="gs-field" x="34" y="24" width="292" height="42" rx="21" />
      <Use id="i-search" x={50} y={36} s={18} className="gs-tile-ico" />
      <text className="gs-mono gs-typed" x="82" y="50" clipPath="url(#gs-type)">
        Carrack
      </text>
      <rect className="gs-caret" x="82" y="37" width="2" height="17" rx="1" />
      <g className="gs-keys">
        <rect className="gs-key" x={mac ? 262 : 248} y="34" width={mac ? 24 : 38} height="22" rx="6" />
        <text className="gs-mono gs-key-t" x={mac ? 274 : 267} y="49" textAnchor="middle">
          {mac ? '⌘' : 'Ctrl'}
        </text>
        <rect className="gs-key" x="290" y="34" width="24" height="22" rx="6" />
        <text className="gs-mono gs-key-t" x="302" y="49" textAnchor="middle">
          K
        </text>
      </g>
      {rows.map(([id, l, w], i) => (
        <g key={id} className="gs-pop gs-late" style={{ animationDelay: `${1100 + i * 120}ms` }}>
          <rect className={`gs-row${i === 0 ? ' is-on' : ''}`} x="34" y={78 + i * 34} width="292" height="28" rx="10" />
          <Use id={id} x={46} y={84 + i * 34} s={16} className={i === 0 ? 'gs-tile-ico' : 'gs-dim-ico'} />
          <rect className="gs-skel" x="72" y={89 + i * 34} width={w} height="6" rx="3" />
          <text className="gs-label" x="314" y={96 + i * 34} textAnchor="end">
            {t(l)}
          </text>
        </g>
      ))}
    </Frame>
  )
}
