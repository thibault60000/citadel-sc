// the site's share pictures (public/og/site-<lang>.png) in the Hangar look (design/HANGAR.md)
// usage: `npx tsx scripts/og-images.ts`, then bump OG_VERSION in src/lib/seo.ts
import fs from 'node:fs'
import path from 'node:path'
import { shoot } from './lib/shoot'
import { FONTS, LOGO } from './lib/hangar-og'

const TEXTS: Record<string, { name: string; kicker: string; lead: string; zones: [string, string, string, string] }> = {
  fr: {
    name: 'La Citadelle',
    kicker: 'SC · en français',
    lead: 'Événements, contrats, Wikelo, vaisseaux, minage et routes commerciales, à jour chaque jour.',
    zones: ['Jouer', 'Vaisseaux', 'Équipement', 'Économie'],
  },
  en: {
    name: 'Citadel',
    kicker: 'SC companion',
    lead: 'Events, contracts, Wikelo, ships, mining and trade routes, updated every day.',
    zones: ['Play', 'Ships', 'Gear', 'Economy'],
  },
  de: {
    name: 'Citadel',
    kicker: 'SC · auf Deutsch',
    lead: 'Events, Aufträge, Wikelo, Schiffe, Bergbau und Handelsrouten, jeden Tag aktuell.',
    zones: ['Spielen', 'Schiffe', 'Ausrüstung', 'Wirtschaft'],
  },
  es: {
    name: 'Citadel',
    kicker: 'SC · en español',
    lead: 'Eventos, contratos, Wikelo, naves, minería y rutas comerciales, al día cada día.',
    zones: ['Jugar', 'Naves', 'Equipo', 'Economía'],
  },
  it: {
    name: 'Citadel',
    kicker: 'SC · in italiano',
    lead: 'Eventi, contratti, Wikelo, navi, estrazione e rotte commerciali, aggiornati ogni giorno.',
    zones: ['Gioca', 'Navi', 'Equipaggiamento', 'Economia'],
  },
}

const ZONE = ['#74c27a', '#55b4e0', '#a890e8', '#ee8d45']

const page = (x: (typeof TEXTS)[string]) => `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
html,body{margin:0;width:1200px;height:630px}
body{position:relative;overflow:hidden;background:#12110e;color:#ece6d8;font-family:B}
.big{position:absolute;right:-150px;top:-60px;width:760px;height:760px;fill:#1c1a16}
.c{position:absolute;left:80px;top:112px;width:720px}
.brand{display:flex;align-items:center;gap:26px}
.brand svg{width:104px;height:104px;fill:#f2c230;flex:none}
h1{margin:0;font:900 112px/.86 S;text-transform:uppercase;letter-spacing:.01em}
.k{margin-top:30px;font:400 22px M;letter-spacing:.06em;text-transform:uppercase;color:#b3ac9c}
p{margin:12px 0 0;font-size:30px;line-height:1.38;color:#d6cfbf}
.z{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);gap:2px;background:#2c2924;border-top:2px solid #2c2924}
.z div{display:flex;align-items:center;gap:16px;padding:22px 28px;background:#1c1a16;border-top:6px solid var(--t)}
.z b{display:grid;place-items:center;width:44px;height:44px;background:var(--t);color:#12110e;font:900 28px S}
.z span{font:800 30px S;text-transform:uppercase;white-space:nowrap}
.u{position:absolute;right:80px;top:76px;font:400 20px M;letter-spacing:.06em;color:#8c8577}
</style></head><body>
<svg class="big" viewBox="0 0 64 64"><path fill-rule="evenodd" d="${LOGO}"/></svg>
<div class="u">citadelsc.com</div>
<div class="c">
  <div class="brand"><svg viewBox="0 0 64 64"><path fill-rule="evenodd" d="${LOGO}"/></svg><h1>${x.name}</h1></div>
  <div class="k">${x.kicker}</div>
  <p>${x.lead}</p>
</div>
<div class="z">${x.zones.map((z, i) => `<div style="--t:${ZONE[i]}"><b>${'ABCD'[i]}</b><span>${z}</span></div>`).join('')}</div>
</body></html>`

fs.mkdirSync(path.join('public', 'og'), { recursive: true })
for (const [lang, x] of Object.entries(TEXTS)) shoot(page(x), path.join('public', 'og', `site-${lang}.png`))
