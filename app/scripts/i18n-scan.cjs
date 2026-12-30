// finds french left on pages of another language and the texts t() could not translate
// needs the built site (I18N_MISSES=.cache/miss/m npm start, where the server logs its misses) and Playwright
//   node scripts/i18n-scan.cjs <lang> [base url]   → .cache/i18n-scan-<lang>.txt and .cache/i18n-miss-client-<lang>.json
// misses through t() go in src/i18n/messages/seen.json, then the usual extract/todo/apply; texts without t() are fixed in code
const path = require('path')
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')
const fs = require('fs')
const lang = process.argv[2] || 'en'
const BASE = process.argv[3] || 'http://localhost:3120'
let urls = []
const src = JSON.parse(fs.readFileSync('.cache/i18n/source.json', 'utf8'))
const tr = {
  ...JSON.parse(fs.readFileSync(`src/i18n/messages/ui.${lang}.json`, 'utf8')),
  ...JSON.parse(fs.readFileSync(`src/i18n/messages/content.${lang}.json`, 'utf8')),
}
const words = (s) => s.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿœ’']{3,}/g) || []
const target = new Set(Object.values(tr).flatMap(words))
const vocab = new Set([...src.ui, ...src.content].flatMap(words).filter((w) => !target.has(w)))
const grab = () => {
  const out = new Set()
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) {
    const p = w.currentNode.parentElement
    if (!p || p.closest('script,style,noscript,[data-no-i18n]')) continue
    const s = w.currentNode.textContent.replace(/\s+/g, ' ').trim()
    if (s) out.add(s)
  }
  for (const el of document.querySelectorAll('[title],[aria-label],[placeholder],img[alt]'))
    for (const a of ['title', 'aria-label', 'placeholder', 'alt']) {
      const v = el.getAttribute(a)
      if (v && v.trim()) out.add('@' + a + ':' + v.trim())
    }
  out.add('@doctitle:' + document.title)
  return [...out]
}
;(async () => {
  // one page of each kind; the sitemap is an index of one file per section
  const get = async (u) => (await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0' } })).text()
  const files = (await get(`${BASE}/sitemap.xml`)).match(/<loc>[^<]+/g) ?? []
  const map = (await Promise.all(files.map((f) => get(BASE + new URL(f.slice(5)).pathname)))).join('\n')
  const seen = new Set()
  for (const loc of map.match(/<loc>[^<]+/g) ?? []) {
    const u = new URL(loc.slice(5)).pathname
    if (/^\/(en|de|es|it)(\/|$)/.test(u)) continue
    const kind = u
      .split('/')
      .slice(0, 3)
      .map((s, i) => (i === 2 && s ? '*' : s))
      .join('/')
    if (!seen.has(kind)) (seen.add(kind), urls.push(u))
  }
  urls.push('/dashboard', '/compare', '/fleet', '/timers', '/search?q=avenger')
  const b = await chromium.launch()
  const report = new Map()
  const clientMiss = new Set()
  let i = 0
  const visit = async (u, l, act) => {
    const c = await b.newContext({
      viewport: { width: 1366, height: 900 },
      locale: l === 'fr' ? 'fr-FR' : 'en-GB',
      extraHTTPHeaders: { 'x-real-ip': `10.13.${Math.floor(++i / 200)}.${i % 200}` },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
    })
    if (l !== 'fr') await c.addCookies([{ name: 'lc-lang', value: l, url: BASE }])
    await c.addInitScript(() => {
      globalThis.__i18nMiss = new Set()
    })
    const p = await c.newPage()
    let r = []
    try {
      await p.goto(BASE + (l === 'fr' ? u : `/${l}${u === '/' ? '' : u}`), { waitUntil: 'load', timeout: 60000 })
      await p.waitForTimeout(2000)
      r = await p.evaluate(grab)
      if (act) {
        await act(p)
        await p.waitForTimeout(1200)
        r = r.concat(await p.evaluate(grab))
      }
      if (l !== 'fr') for (const m of await p.evaluate(() => [...(globalThis.__i18nMiss || [])])) clientMiss.add(m)
    } catch (e) {
      console.error('fail', u, l, e.message.slice(0, 60))
    }
    await c.close()
    return new Set(r)
  }
  const acts = {
    guide: async (p) => {
      if (!(await p.locator('.gt').count())) await p.click('.rail-help')
      for (let k = 0; k < 9; k++) {
        await p.keyboard.press('ArrowRight')
        await p.waitForTimeout(250)
      }
    },
    launcher: async (p) => {
      await p.evaluate(() => document.querySelector('.gt')?.remove())
      await p.click('.home-apps-all')
    },
    langmenu: async (p) => {
      await p.evaluate(() => document.querySelector('.gt')?.remove())
      await p.click('.hdr .lsw-btn')
    },
    palette: async (p) => {
      await p.evaluate(() => document.querySelector('.gt')?.remove())
      await p.keyboard.press('Control+k')
      await p.waitForTimeout(400)
      await p.keyboard.type('avenger')
    },
  }
  const jobs = urls.map((u) => [u, null]).concat(Object.entries(acts).map(([k, f]) => ['/', f, k]))
  for (const [u, act, name] of jobs) {
    const [fr, xx] = [await visit(u, 'fr', act), await visit(u, lang, act)]
    for (const s of xx) {
      if (!fr.has(s)) continue
      const txt = s.replace(/^@[a-z-]+:/, '')
      const hit = words(txt).filter((w) => vocab.has(w))
      if (!hit.length) continue
      if (!report.has(s)) report.set(s, new Set())
      report.get(s).add(name || u)
    }
  }
  const out = [...report].map(([s, us]) => `${s.slice(0, 140)}  <<  ${[...us].slice(0, 3).join(' ')}`).sort()
  fs.writeFileSync(path.join('.cache', `i18n-scan-${lang}.txt`), out.join('\n'))
  console.log(out.length, 'leftovers')
  fs.writeFileSync(path.join('.cache', `i18n-miss-client-${lang}.json`), JSON.stringify([...clientMiss], null, 1))
  await b.close()
})()
