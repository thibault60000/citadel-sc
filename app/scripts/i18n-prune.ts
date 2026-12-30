// drops the translations of texts found neither by i18n:extract nor in the code
// npm run i18n:prune
import fs from 'node:fs'
import path from 'node:path'
import { writeJson } from './lib/write-json'
import { readSource } from './lib/i18n-source'

const DIR = path.join(process.cwd(), 'src', 'i18n', 'messages')
const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return p === DIR || e.name === 'l10n' || e.name === 'node_modules' ? [] : files(p)
    return /\.(tsx?|json)$/.test(e.name) ? [p] : []
  })
// searched as written and as a JSON string (escaped quotes, \n)
const hay = [path.join(process.cwd(), 'src'), path.join(process.cwd(), 'scripts')]
  .filter((d) => fs.existsSync(d))
  .flatMap(files)
  .map((f) => fs.readFileSync(f, 'utf8'))
  .join('\n')
// one search per text, whatever the number of languages
const seen = new Map<string, boolean>()
const present = (fr: string) => {
  let v = seen.get(fr)
  if (v === undefined) seen.set(fr, (v = hay.includes(fr) || hay.includes(JSON.stringify(fr).slice(1, -1))))
  return v
}
const source = readSource()
for (const kind of ['ui', 'content'] as const) {
  const known = new Set(source[kind])
  for (const lang of ['en', 'de', 'es', 'it']) {
    const file = path.join(DIR, `${kind}.${lang}.json`)
    const catalog = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, string>
    const kept = Object.entries(catalog).filter(([fr]) => known.has(fr) || present(fr))
    writeJson(file, Object.fromEntries(kept))
    console.log(`${kind}.${lang}.json: ${Object.keys(catalog).length - kept.length} translations removed`)
  }
}
