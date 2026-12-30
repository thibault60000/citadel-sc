// share pictures of the games (public/og/<game>-<lang>.png) and Citadle's icon (public/citadle/icon.svg), Hangar look
// usage: `npx tsx scripts/games-og.ts`, then bump OG_VERSION in src/lib/seo.ts
import fs from 'node:fs'
import path from 'node:path'
import { shoot } from './lib/shoot'
import { FONTS, LOGO } from './lib/hangar-og'

type Copy = { kicker: string; lead: string; tags: string[] }
type Lang = 'fr' | 'en' | 'de' | 'es' | 'it'

const BY: Record<Lang, string> = { fr: 'par La Citadelle', en: 'by Citadel', de: 'von Citadel', es: 'por Citadel', it: 'da Citadel' }

const CITADLE: Record<Lang, Copy> = {
  fr: {
    kicker: 'Le vaisseau SC du jour',
    lead: 'Devine le vaisseau du jour, case par case. Un nouveau chaque jour à minuit.',
    tags: ['Classement du jour', 'Partage ta grille', 'Gratuit'],
  },
  en: {
    kicker: 'The SC ship of the day',
    lead: 'Guess the ship of the day, square by square. A new one every day at midnight.',
    tags: ['Daily leaderboard', 'Share your grid', 'Free'],
  },
  de: {
    kicker: 'Das SC-Schiff des Tages',
    lead: 'Errate das Schiff des Tages, Feld für Feld. Jeden Tag um Mitternacht ein neues.',
    tags: ['Tagesrangliste', 'Teile dein Raster', 'Kostenlos'],
  },
  es: {
    kicker: 'La nave SC del día',
    lead: 'Adivina la nave del día, casilla a casilla. Una nueva cada día a medianoche.',
    tags: ['Clasificación del día', 'Comparte tu cuadrícula', 'Gratis'],
  },
  it: {
    kicker: 'La nave SC del giorno',
    lead: 'Indovina la nave del giorno, casella per casella. Una nuova ogni giorno a mezzanotte.',
    tags: ['Classifica del giorno', 'Condividi la griglia', 'Gratis'],
  },
}

const ECHO: Record<Lang, Copy> = {
  fr: {
    kicker: 'Le vaisseau SC à l’oreille',
    lead: 'Reconnais le vaisseau du jour au bruit de ses moteurs. Un nouveau chaque jour à minuit.',
    tags: ['4 sons à écouter', '2 indices', 'Classement du jour'],
  },
  en: {
    kicker: 'The SC ship by ear',
    lead: 'Recognise the ship of the day by the sound of its engines. A new one every day at midnight.',
    tags: ['4 sounds to hear', '2 clues', 'Daily leaderboard'],
  },
  de: {
    kicker: 'Das SC-Schiff nach Gehör',
    lead: 'Erkenne das Schiff des Tages am Klang seiner Triebwerke. Jeden Tag um Mitternacht ein neues.',
    tags: ['4 Klänge', '2 Hinweise', 'Tagesrangliste'],
  },
  es: {
    kicker: 'La nave SC de oído',
    lead: 'Reconoce la nave del día por el sonido de sus motores. Una nueva cada día a medianoche.',
    tags: ['4 sonidos', '2 pistas', 'Clasificación del día'],
  },
  it: {
    kicker: 'La nave SC a orecchio',
    lead: 'Riconosci la nave del giorno dal suono dei suoi motori. Una nuova ogni giorno a mezzanotte.',
    tags: ['4 suoni', '2 indizi', 'Classifica del giorno'],
  },
}

const FRAGMENT: Record<Lang, Copy> = {
  fr: {
    kicker: 'Le vaisseau SC en gros plan',
    lead: 'Reconnais le vaisseau du jour sur un gros plan : chaque essai raté dézoome.',
    tags: ['Classement du jour', 'Lieux du verse', 'Armes et armures'],
  },
  en: {
    kicker: 'The SC ship up close',
    lead: 'Recognise the ship of the day from a close-up: every wrong guess zooms out.',
    tags: ['Daily leaderboard', 'Places in the verse', 'Weapons and armour'],
  },
  de: {
    kicker: 'Das SC-Schiff aus der Nähe',
    lead: 'Erkenne das Schiff des Tages in Nahaufnahme: Jeder Fehlversuch zoomt heraus.',
    tags: ['Tagesrangliste', 'Orte im Verse', 'Waffen und Rüstungen'],
  },
  es: {
    kicker: 'La nave SC de cerca',
    lead: 'Reconoce la nave del día en un primer plano: cada intento fallido aleja el zoom.',
    tags: ['Clasificación del día', 'Lugares del verse', 'Armas y armaduras'],
  },
  it: {
    kicker: 'La nave SC da vicino',
    lead: 'Riconosci la nave del giorno da un primo piano: ogni tentativo sbagliato allarga lo zoom.',
    tags: ['Classifica del giorno', 'Luoghi del verse', 'Armi e armature'],
  },
}

// same as --hit, --near and --miss in styles/citadle.css
const HIT = '#74c27a'
const NEAR = '#ee8d45'
const MISS = '#e5574a'
const INK = '#ece6d8'
const GOLD = '#f2c230'

// copy of components/citadle/mark.tsx
const MARK = [
  [MISS, HIT, MISS],
  [NEAR, HIT, NEAR],
  [HIT, HIT, HIT],
]
const citadleMark = (size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 28 28">${MARK.flatMap((row, y) =>
    row.map((fill, x) => `<rect x="${1 + x * 9}" y="${1 + y * 9}" width="8" height="8" fill="${fill}"/>`),
  ).join('')}</svg>`
// viewfinder corners of the Écho and Fragment marks (components/echo/mark.tsx…)
const CORNERS = `<path d="M2 9V2h7M19 2h7v7M26 19v7h-7M9 26H2v-7" fill="none" stroke="${INK}" stroke-width="2.5"/>`
const echoMark = (size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 28 28">${CORNERS}<rect x="7" y="12" width="2.5" height="4" fill="${HIT}" opacity=".55"/><rect x="11" y="9" width="2.5" height="10" fill="${HIT}"/><rect x="15" y="7" width="2.5" height="14" fill="${HIT}"/><rect x="19" y="11" width="2.5" height="6" fill="${HIT}" opacity=".55"/></svg>`
const fragmentMark = (size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 28 28">${CORNERS}<rect x="9" y="11" width="8" height="8" fill="${HIT}"/><rect x="17" y="8" width="3" height="3" fill="${HIT}" opacity=".55"/></svg>`

const frame = (o: {
  mark: string
  name: string
  size?: number
  copy: Copy
  by: string
  side: string
  css: string
}) => `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
html,body{margin:0;width:1200px;height:630px}
body{position:relative;overflow:hidden;background:#12110e;color:${INK};font-family:B}
.c{position:absolute;left:80px;top:0;bottom:90px;width:540px;display:flex;flex-direction:column;justify-content:center}
.logo{display:flex;align-items:center;gap:24px}
.logo svg{flex:none}
h1{margin:0;font:900 ${o.size ?? 116}px/.86 S;letter-spacing:.02em}
h1 em{font-style:normal;color:${GOLD}}
.k{margin-top:28px;font:400 22px M;letter-spacing:.06em;text-transform:uppercase;color:${HIT}}
p{margin:12px 0 0;font-size:29px;line-height:1.38;color:#d6cfbf}
.t{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
.t span{font:400 17px M;letter-spacing:.04em;text-transform:uppercase;padding:7px 11px;border:2px solid #3b372f;color:#d6cfbf}
.by{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:14px;padding:20px 80px;background:#1c1a16;border-top:2px solid #2c2924;font:800 26px S;text-transform:uppercase}
.by svg{width:34px;height:34px;fill:${GOLD}}
.by small{margin-left:auto;font:400 20px M;letter-spacing:.06em;text-transform:none;color:#8c8577}
.panel{position:absolute;right:72px;top:44px;width:442px;box-sizing:border-box;padding:20px;background:#1c1a16;border-top:4px solid ${HIT};clip-path:polygon(0 0,calc(100% - 24px) 0,100% 24px,100% 100%,0 100%)}
.q{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.q i{display:block;width:200px;height:14px;background:#2c2924}
.q b{display:grid;place-items:center;width:40px;height:40px;box-sizing:border-box;border:2px solid ${GOLD};color:${GOLD};font:900 26px S}
${o.css}
</style></head><body>
<div class="c">
  <div class="logo">${o.mark}<h1>${o.name}</h1></div>
  <div class="k">${o.copy.kicker}</div>
  <p>${o.copy.lead}</p>
  <div class="t">${o.copy.tags.map((s) => `<span>${s}</span>`).join('')}</div>
</div>
<div class="by"><svg viewBox="0 0 64 64"><path fill-rule="evenodd" d="${LOGO}"/></svg>${o.by}<small>citadelsc.com</small></div>
<div class="panel"><div class="q"><b>?</b><i></i></div>${o.side}</div>
</body></html>`

// Citadle board, row by row until the ship is found; u / d is the arrow beside a number
const BOARD = [
  ['m', 'h', 'm', 'm', 'n:u', 'm:u', 'm:d', 'm:u'],
  ['h', 'h', 'm', 'n', 'h', 'm:d', 'n:u', 'm:d'],
  ['h', 'h', 'h', 'n', 'n:u', 'n:u', 'm:u', 'n:u'],
  ['h', 'h', 'h', 'h', 'h', 'n:d', 'h', 'n:d'],
  ['h', 'h', 'h', 'h', 'h', 'h', 'h', 'h'],
]
const TONE: Record<string, string> = { h: HIT, n: NEAR, m: MISS }
const arrow = (d: string) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter">${
    d === 'u' ? '<path d="M12 19V5M5 12l7-7 7 7"/>' : '<path d="M12 5v14M19 12l-7 7-7-7"/>'
  }</svg>`
const citadleSide = BOARD.map(
  (row, i) =>
    `<div class="row${i === BOARD.length - 1 ? ' win' : ''}">${row
      .map((c) => {
        const [s, d] = c.split(':')
        return `<div class="tile" style="--t:${TONE[s]}">${d ? arrow(d) : ''}</div>`
      })
      .join('')}</div>`,
).join('')
const citadleCss = `.panel{display:grid;gap:8px}.panel .q{margin-bottom:6px}
.row{display:flex;gap:6px}
.tile{width:44px;height:44px;display:grid;place-items:center;box-sizing:border-box;border:2px solid var(--t);background:color-mix(in srgb,var(--t) 26%,#12110e)}
.row.win .tile{background:var(--t)}`

// fixed pseudo-random wave, so every language gets the same picture
const wave = (seed: number, n: number) =>
  Array.from({ length: n }, (_, i) => 0.18 + 0.82 * Math.abs(Math.sin(seed * 1.7 + i * 0.61) * Math.cos(seed + i * 0.23)))
const echoSide = [0, 1, 2, 3]
  .map((k) => {
    const heard = k < 2
    const bars = wave(k + 1, 30)
      .map((h) => `<i style="height:${Math.round(h * 40)}px"></i>`)
      .join('')
    const play = heard
      ? `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 4l13 8-13 8z" fill="#12110e"/></svg>`
      : `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 4l13 8-13 8z" fill="${INK}"/></svg>`
    return `<div class="snd${heard ? ' on' : ''}"><b>${play}</b><div class="w">${bars}</div></div>`
  })
  .join('')
  .concat(
    `<div class="clues"><span class="open"><i></i><i></i></span><span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#8c8577" stroke-width="2.5"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span></div>`,
    `<div class="found"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#12110e" stroke-width="3.5" stroke-linecap="square"><path d="M4 12l5 5L20 6"/></svg><i></i></div>`,
  )
const echoCss = `.snd{display:flex;align-items:center;gap:14px;margin-bottom:10px;padding:8px 10px;border:2px solid #2c2924;--c:#4a453c}
.snd.on{border-color:color-mix(in srgb,${HIT} 55%,#2c2924);--c:${HIT}}
.snd b{display:grid;place-items:center;width:40px;height:40px;flex:none;background:#2c2924}
.snd.on b{background:${HIT}}
.w{display:flex;align-items:center;gap:4px;height:44px}
.w i{display:block;width:7px;background:var(--c)}
.clues{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 12px}
.clues span{display:flex;align-items:center;justify-content:center;gap:8px;height:42px;border:2px dashed #3b372f}
.clues .open{justify-content:flex-start;padding:0 14px;border:2px solid ${GOLD};background:color-mix(in srgb,${GOLD} 14%,#12110e)}
.clues .open i{display:block;height:10px;width:60px;background:${GOLD};opacity:.8}
.clues .open i+i{width:34px;opacity:.45}
.found{display:flex;align-items:center;gap:14px;height:52px;padding:0 14px;background:${HIT}}
.found i{display:block;width:180px;height:14px;background:#12110e;opacity:.55}`

// Fragment's close-up is a made-up hull, not a picture from the game
const HULL = (() => {
  const cells: string[] = []
  const shades = ['#3a362f', '#433e35', '#4d473d', '#36322b', '#57503f']
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 10; x++) {
      const s = shades[(x * 7 + y * 3 + ((x * y) % 4)) % shades.length]
      cells.push(`<i style="background:${s}"></i>`)
    }
  return cells.join('')
})()
const fragmentSide = `<div class="vf"><div class="hull">${HULL}</div><div class="stripe"></div><div class="stripe s2"></div><div class="light"></div><div class="light l2"></div><div class="vent"></div>
<svg class="corners" viewBox="0 0 402 310" preserveAspectRatio="none"><path d="M2 40V2h40M360 2h40v40M400 270v38h-40M42 308H2v-38" fill="none" stroke="${INK}" stroke-width="4"/></svg>
<span class="zoom">×8</span></div>
<div class="tries"><span style="--t:${MISS}">×8</span><span style="--t:${MISS}">×4</span><span class="win" style="--t:${HIT}">×2</span><span class="off">×1</span></div>`
const fragmentCss = `.vf{position:relative;height:310px;overflow:hidden;background:#12110e}
.hull{position:absolute;inset:-20px;display:grid;grid-template-columns:repeat(10,1fr);gap:3px;transform:rotate(-8deg) scale(1.15)}
.hull i{display:block;min-height:42px}
.stripe{position:absolute;left:-40px;right:-40px;top:150px;height:24px;background:${GOLD};transform:rotate(-8deg);opacity:.9}
.stripe.s2{top:182px;height:6px;opacity:.6}
.light{position:absolute;left:96px;top:54px;width:18px;height:18px;background:${HIT};box-shadow:0 0 22px 6px color-mix(in srgb,${HIT} 60%,transparent)}
.light.l2{left:300px;top:238px;width:12px;height:12px;background:${MISS};box-shadow:0 0 18px 5px color-mix(in srgb,${MISS} 55%,transparent)}
.vent{position:absolute;left:220px;top:52px;width:96px;height:52px;background:repeating-linear-gradient(90deg,#1c1a16 0 8px,#2c2924 8px 14px);transform:rotate(-8deg)}
.corners{position:absolute;inset:0;width:100%;height:100%}
.zoom{position:absolute;right:14px;top:12px;font:400 18px M;padding:4px 8px;background:#12110e;color:${INK};border:2px solid #3b372f}
.tries{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
.tries span{display:grid;place-items:center;height:48px;box-sizing:border-box;border:2px solid var(--t);background:color-mix(in srgb,var(--t) 26%,#12110e);font:800 24px S}
.tries .win{background:var(--t);color:#12110e}
.tries .off{--t:#3b372f;color:#8c8577;border-style:dashed}`

const GAMES: { key: string; name: string; size?: number; mark: string; copy: Record<Lang, Copy>; side: string; css: string }[] = [
  { key: 'citadle', name: 'CITA<em>DLE</em>', mark: citadleMark(96), copy: CITADLE, side: citadleSide, css: citadleCss },
  { key: 'echo', name: 'ÉCHO', mark: echoMark(96), copy: ECHO, side: echoSide, css: echoCss },
  { key: 'fragment', name: 'FRAGMENT', size: 100, mark: fragmentMark(88), copy: FRAGMENT, side: fragmentSide, css: fragmentCss },
]

const dir = path.join('public', 'og')
fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(path.join('public', 'citadle', 'icon.svg'), `${citadleMark(28)}\n`)
const only = process.argv[2]
for (const g of GAMES) {
  if (only && only !== g.key) continue
  for (const lang of Object.keys(BY) as Lang[]) {
    shoot(
      frame({ mark: g.mark, name: g.name, size: g.size, copy: g.copy[lang], by: BY[lang], side: g.side, css: g.css }),
      path.join(dir, `${g.key}-${lang}.png`),
    )
  }
}
