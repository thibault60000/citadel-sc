// opens a sample of every kind of page (phone and desktop, all languages) and reports what a tester would notice
// usage: npm run build && npm start, then `npm run qa [-- http://localhost:3000]`
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
// playwright is not a dependency of the site, so it comes from the project or NODE_PATH
const { chromium } = require('playwright') as typeof import('playwright')

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const LANGS = ['fr', 'en', 'de', 'es', 'it']
const PER_GROUP = 3
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const VIEWPORTS = { mobile: { width: 375, height: 760 }, desktop: { width: 1280, height: 800 } }
const FRENCH = / (les|pour|avec|dans|une|sont|vous|tes|ainsi|aux) /g

interface Issue {
  level: 'erreur' | 'alerte'
  url: string
  view: string
  what: string
}
const issues: Issue[] = []

async function urls(): Promise<string[]> {
  // the sitemap is an index of one file per section
  const get = async (u: string) => (await fetch(u, { headers: { 'user-agent': UA } })).text()
  const index = await get(`${BASE}/sitemap.xml`)
  const files = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => `${BASE}${new URL(m[1]).pathname}`)
  const xml = (await Promise.all(files.map(get))).join('\n')
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((p) => !/^\/(en|de|es|it)(\/|$)/.test(p))
  // first, middle and last pages of each section
  const groups = new Map<string, string[]>()
  for (const p of paths) groups.set(p.split('/')[1] ?? '', [...(groups.get(p.split('/')[1] ?? '') ?? []), p])
  return [...groups.values()].flatMap((g) => [...new Set([g[0], g[Math.floor(g.length / 2)], g[g.length - 1]])].slice(0, PER_GROUP))
}

const withLang = (p: string, lang: string) => (lang === 'fr' ? p : `/${lang}${p === '/' ? '' : p}`)

let visits = 0
async function check(browser: import('playwright').Browser, path: string, lang: string, view: keyof typeof VIEWPORTS) {
  const url = withLang(path, lang)
  const n = ++visits
  const tag = `${lang}/${view}`
  const add = (level: Issue['level'], what: string) => issues.push({ level, url, view: tag, what })
  // one address per visit so the site's rate limits do not drown the report (local server only)
  const ctx = await browser.newContext({
    extraHTTPHeaders: { 'x-forwarded-for': `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}` },
    userAgent: UA,
    viewport: VIEWPORTS[view],
    isMobile: view === 'mobile',
    locale: lang,
  })
  // skip the welcome tour
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('lc-guide-v4', '1')
    } catch {
      // storage refused: the tour just shows
    }
  })
  const page = await ctx.newPage()
  const errors = new Set<string>()
  page.on('pageerror', (e) => errors.add(`script : ${e.message.slice(0, 160)}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|Failed to load resource|fetching the script/.test(m.text())) errors.add(`console : ${m.text().slice(0, 160)}`)
  })
  page.on('response', (r) => {
    const u = new URL(r.url())
    if (u.origin === BASE && r.status() >= 400) errors.add(`HTTP ${r.status()} : ${u.pathname}`)
  })
  try {
    const res = await page.goto(BASE + url, { waitUntil: 'networkidle', timeout: 45_000 })
    if (!res || res.status() >= 400) add('erreur', `page en ${res?.status() ?? 'échec'}`)
    // let lazy parts and hydration settle
    await page.waitForTimeout(600)
    const r = await page.evaluate((frenchSrc) => {
      const out: string[] = []
      const warn: string[] = []
      const de = document.documentElement
      if (de.scrollWidth > innerWidth + 1) {
        const wide = [...document.querySelectorAll('body *')].find(
          (e) => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed',
        )
        out.push(
          `défilement horizontal (${de.scrollWidth}px pour ${innerWidth}px)${wide ? ` : ${wide.tagName.toLowerCase()}.${String(wide.className).slice(0, 40)}` : ''}`,
        )
      }
      for (const e of document.querySelectorAll<HTMLElement>('a, button, span, p, h1, h2, h3, li, b, strong')) {
        const cs = getComputedStyle(e)
        const txt = (e.textContent ?? '').trim()
        if (txt.length > 12 && cs.textOverflow === 'ellipsis' && e.clientWidth > 0 && e.clientWidth < 48 && e.scrollWidth > e.clientWidth + 2) {
          warn.push(`texte coupé : « ${txt.slice(0, 30)} » dans ${e.clientWidth}px`)
          break
        }
      }
      const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc && !i.closest('[hidden]'))
      if (broken.length) out.push(`${broken.length} image(s) cassée(s) : ${broken[0].currentSrc.slice(0, 80)}`)
      const h1 = document.querySelectorAll('h1').length
      if (h1 !== 1) warn.push(`${h1} balise(s) h1`)
      if (!document.title.trim()) out.push('titre de page vide')
      const main = document.querySelector('main')
      if (!main || (main.textContent ?? '').trim().length < 40) out.push('page quasi vide')
      const fr = (main?.innerText ?? '').match(new RegExp(frenchSrc, 'g'))
      return { out, warn, fr: fr?.length ?? 0, lang: de.lang }
    }, FRENCH.source)
    for (const o of r.out) add('erreur', o)
    for (const w of r.warn) add('alerte', w)
    if (r.lang !== lang) add('alerte', `attribut lang « ${r.lang} » au lieu de « ${lang} »`)
    if (lang !== 'fr' && r.fr > 6) add('alerte', `texte français resté (${r.fr} mots-outils)`)
  } catch (e) {
    add('erreur', `ouverture impossible : ${(e as Error).message.split('\n')[0]}`)
  }
  for (const e of errors) add('erreur', e)
  await ctx.close()
}

// clicks every button and menu of a page like a curious visitor and reports what breaks
async function clicks(browser: import('playwright').Browser, path: string) {
  const n = ++visits
  const ctx = await browser.newContext({
    extraHTTPHeaders: { 'x-forwarded-for': `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}` },
    userAgent: UA,
    viewport: VIEWPORTS.mobile,
    isMobile: true,
  })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('lc-guide-v4', '1')
    } catch {
      // storage refused: the tour just shows
    }
  })
  const page = await ctx.newPage()
  let err = ''
  page.on('pageerror', (e) => (err = `script : ${e.message.slice(0, 140)}`))
  const add = (what: string) => issues.push({ level: 'erreur', url: path, view: 'clics', what })
  try {
    await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 45_000 })
    const count = await page.locator('main button:visible, header button:visible, main summary:visible').count()
    for (let i = 0; i < Math.min(count, 30); i += 1) {
      const el = page.locator('main button:visible, header button:visible, main summary:visible').nth(i)
      const label = ((await el.textContent({ timeout: 2000 }).catch(() => '')) ?? '').trim().slice(0, 30) || `#${i}`
      if (/supprimer|vider|effacer|reset|réinitialiser|delete|clear/i.test(label)) continue
      err = ''
      await el.click({ timeout: 2000, trial: false }).catch(() => null)
      await page.waitForTimeout(250)
      if (err) add(`clic sur « ${label} » : ${err}`)
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) add(`clic sur « ${label} » : défilement horizontal`)
      if (page.url() !== BASE + path) await page.goto(BASE + path, { waitUntil: 'networkidle' })
      else await page.keyboard.press('Escape')
    }
  } catch (e) {
    add(`parcours impossible : ${(e as Error).message.split('\n')[0]}`)
  }
  await ctx.close()
}

async function main() {
  const pages = await urls()
  console.log(`QA : ${pages.length} pages types sur ${BASE}`)
  const browser = await chromium.launch()
  // French on both screens, other languages on the phone only (where text is tightest)
  const jobs: [string, string, keyof typeof VIEWPORTS][] = pages.flatMap((p) => [
    [p, 'fr', 'mobile'] as [string, string, keyof typeof VIEWPORTS],
    [p, 'fr', 'desktop'] as [string, string, keyof typeof VIEWPORTS],
    ...LANGS.filter((l) => l !== 'fr').map((l) => [p, l, 'mobile'] as [string, string, keyof typeof VIEWPORTS]),
  ])
  let i = 0
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (i < jobs.length) {
        const [p, l, v] = jobs[i++]
        await check(browser, p, l, v)
      }
    }),
  )
  for (const p of pages) await clicks(browser, p)
  await browser.close()
  const seen = new Set<string>()
  const lines = issues
    .sort((a, b) => a.level.localeCompare(b.level) || a.url.localeCompare(b.url))
    .filter((x) => !seen.has(`${x.level}${x.url}${x.what}`) && seen.add(`${x.level}${x.url}${x.what}`))
    .map((x) => `- **${x.level}** \`${x.url}\` (${x.view}) : ${x.what}`)
  const errs = issues.filter((x) => x.level === 'erreur').length
  const report = `# Rapport QA\n\n${jobs.length} ouvertures, ${errs} erreur(s), ${issues.length - errs} alerte(s).\n\n${lines.join('\n') || 'Rien à signaler.'}\n`
  writeFileSync('qa-report.md', report)
  console.log(report)
  process.exit(errs ? 1 : 0)
}

void main()
