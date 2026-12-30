// collects the french texts to translate (I18N.md): ui is what goes through t(), nb(), plural() and the labels in src/
// tables; content is our written texts in the data and the long guides of src/lib
// writes .cache/i18n/source.json (read by i18n:todo and i18n:prune) and src/i18n/messages/client.json (browser texts)
import fs from 'node:fs'
import path from 'node:path'
import { writeJson } from './lib/write-json'
import { SOURCE } from './lib/i18n-source'

const ROOT = process.cwd()
const SKIP = /src\/i18n\/|src\/lib\/data-dir\.ts$|\/admin\/|admin-pages|\/users\/|users-table|\/tracker\/|\/leaks\/|\.test\.|src\/app\/api\/|src\/proxy\.ts$/
const CONTENT_FILES = /src\/lib\/(guides|contested|play)\/|src\/lib\/tours\.ts/

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? files(p) : /\.tsx?$/.test(e.name) ? [p] : []
  })
}
function jsonFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? jsonFiles(p) : e.name.endsWith('.json') ? [p] : []
  })
}

const FRENCH =
  /[àâçéèêëîïôûùüÿœÀÂÇÉÈÊËÎÏÔÛÙÜŒ’]|\b(le|la|les|des|du|une|un|et|pour|avec|sans|dans|sur|est|pas|ton|ta|tes|ses|aux|au|ce|cette|qui|que|en|par|plus|tout|tous|ou)\b/i
const STOPWORD = /\b(et|de|du|des|la|le|les|un|une|pour|avec|sans|plus|moins|dans|sur|par|ou|en|au|aux)\b/i
// a literal that reads as words, not as code (classes, keys, paths, icons, formats)
const wordy = (s: string) =>
  s.length >= 2 &&
  /\p{L}/u.test(s) &&
  !/^(i-|\/|#|https?:|\.|--|@|data-|aria-|[a-z]+:\/\/)/.test(s) &&
  // lowercase words with no french between them are classes or keys ("chip chip--cyan"); "200 k et plus" is text
  !(/^[a-z0-9_.-]+(\s+[a-z0-9_.-]+)*$/.test(s) && (!STOPWORD.test(s) || /--|_/.test(s))) &&
  // braces, arrows, template marks or a glued semicolon ("a;b") mean code
  !/[{}]|=>|\$\{|\S;\S|;$/.test(s.replace(/\{\w+\}/g, ''))

const ui = new Set<string>()
const content = new Set<string>()
// texts shown by browser code go to the browser's catalog whatever their length
const client = new Set<string>()

// 'use client' components and every module of src they import
const all = files(path.join(ROOT, 'src')).filter((f) => !SKIP.test(path.relative(ROOT, f)))
const resolve = (from: string, spec: string): string | null => {
  const base = spec.startsWith('@/') ? path.join(ROOT, 'src', spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null
  if (!base) return null
  for (const c of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')])
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
  return null
}
const inBrowser = new Set<string>()
const visit = (f: string) => {
  if (inBrowser.has(f)) return
  inBrowser.add(f)
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const r = resolve(f, m[1])
    if (r && !r.includes(`${path.sep}i18n${path.sep}`)) visit(r)
  }
}
for (const f of all) if (/^\s*['"]use client['"]/.test(fs.readFileSync(f, 'utf8'))) visit(f)
const unescape = (s: string) => s.replace(/\\(['"`\\])/g, '$1').replace(/\\n/g, '\n')

for (const file of files(path.join(ROOT, 'src'))) {
  // forward slashes on Windows too, the patterns below use them
  const rel = path.relative(ROOT, file).split(path.sep).join('/')
  if (SKIP.test(rel)) continue
  const src = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|[^:'"`])\/\/[^\n]*/g, '$1')
  const isContent = CONTENT_FILES.test(rel)
  const browser = inBrowser.has(file)
  const add = (s: string) => {
    const v = unescape(s).trim()
    if (!v) return
    ;(isContent || v.length > 160 ? content : ui).add(v)
    if (browser) client.add(v)
  }
  // t('…'), t("…"), t(`…`) without ${}
  for (const m of src.matchAll(/\bt\(\s*(['"`])((?:\\.|(?!\1)[^\\])*?)\1/g)) if (!m[2].includes('${')) add(m[2])
  // msg('…') marks a table label as translatable whatever its words
  for (const m of src.matchAll(/\bmsg\(\s*(['"`])((?:\\.|(?!\1)[^\\])*?)\1/g)) if (!m[2].includes('${')) add(m[2])
  // nb(n, 'plan', 'plans') / plural(n, 'jour'), with the default plural
  for (const m of src.matchAll(/\b(?:nb|plural)\([^,()]+(?:\([^()]*\))?,\s*(['"])((?:\\.|(?!\1)[^\\])*?)\1(?:\s*,\s*(['"])((?:\\.|(?!\3)[^\\])*?)\3)?/g)) {
    add(m[2])
    add(m[4] ?? `${m[2]}s`)
  }
  // french labels in tables and data, translated where they are shown
  for (const m of src.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*?)\1/g)) {
    const s = m[2]
    if (s.includes('${') || !wordy(s) || !FRENCH.test(s)) continue
    add(s)
  }
}

// json inside src (the keyboard guide's actions) is read by client components
for (const file of jsonFiles(path.join(ROOT, 'src', 'lib'))) {
  const walkJson = (v: unknown) => {
    if (typeof v === 'string') {
      if (v.trim() && wordy(v) && FRENCH.test(v)) {
        ui.add(v.trim())
        client.add(v.trim())
      }
    } else if (Array.isArray(v)) v.forEach(walkJson)
    else if (v && typeof v === 'object') Object.values(v).forEach(walkJson)
  }
  walkJson(JSON.parse(fs.readFileSync(file, 'utf8')))
}

const sort = (s: Set<string>) => [...s].sort((a, b) => a.localeCompare(b, 'fr'))
for (const s of content) ui.delete(s)
// texts the site asked t() for without a translation (i18n scan, AUTOMATISATION.md of the data repo), which reading the code misses
try {
  for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'i18n', 'messages', 'seen.json'), 'utf8')) as string[]) {
    ui.add(s)
    client.add(s)
  }
} catch {
  // no seen.json yet
}

fs.mkdirSync(path.dirname(SOURCE), { recursive: true })
writeJson(SOURCE, { ui: sort(ui), content: sort(content) })
writeJson(path.join(ROOT, 'src', 'i18n', 'messages', 'client.json'), sort(client))
console.log(`i18n: ${ui.size} interface texts, ${content.size} content texts`)
