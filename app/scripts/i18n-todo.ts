// writes what each language lacks in batches, .cache/i18n-todo/<lang>-<ui|content>-<n>.json
// = { "French text": "" }, to fill in and pass to `npm run i18n:apply`
import fs from 'node:fs'
import path from 'node:path'
import { readSource } from './lib/i18n-source'

const DIR = path.join(process.cwd(), 'src', 'i18n', 'messages')
const OUT = path.join(process.cwd(), '.cache', 'i18n-todo')
const LANGS = ['en', 'de', 'es', 'it']
const size = Number(process.argv.find((a) => a.startsWith('--size='))?.slice(7) ?? 400)
const source = readSource()
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
for (const lang of LANGS)
  for (const kind of ['ui', 'content'] as const) {
    const file = path.join(DIR, `${kind}.${lang}.json`)
    const done = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, string>) : {}
    const missing = source[kind].filter((s) => !done[s])
    // content batches by characters since long texts make heavy batches
    const batches: string[][] = []
    let cur: string[] = []
    let chars = 0
    for (const s of missing) {
      cur.push(s)
      chars += s.length
      if (cur.length >= size || (kind === 'content' && chars > 30000)) {
        batches.push(cur)
        cur = []
        chars = 0
      }
    }
    if (cur.length) batches.push(cur)
    batches.forEach((b, i) =>
      fs.writeFileSync(path.join(OUT, `${lang}-${kind}-${i + 1}.json`), JSON.stringify(Object.fromEntries(b.map((s) => [s, ''])), null, 1)),
    )
    console.log(`${lang} ${kind}: ${missing.length} to translate (${batches.length} batches)`)
  }
