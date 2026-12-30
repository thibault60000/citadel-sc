// merges translations into a catalog: npm run i18n:apply -- <lang> <ui|content> file.json [file.json…]
// each file is { "French text": "translation" }. A translation that loses or invents a {x} variable is refused
import fs from 'node:fs'
import path from 'node:path'
import { writeJson } from './lib/write-json'

const [lang, kind, ...inputs] = process.argv.slice(2)
if (!['en', 'de', 'es', 'it'].includes(lang) || !['ui', 'content'].includes(kind) || !inputs.length) {
  console.error('usage: npm run i18n:apply -- <en|de|es|it> <ui|content> file.json…')
  process.exit(1)
}
const file = path.join(process.cwd(), 'src', 'i18n', 'messages', `${kind}.${lang}.json`)
const catalog = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, string>) : {}
const vars = (s: string) =>
  [...s.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',')
let added = 0
const refused: string[] = []
for (const input of inputs) {
  const batch = JSON.parse(fs.readFileSync(input, 'utf8')) as Record<string, string>
  for (const [fr, tr] of Object.entries(batch)) {
    if (typeof tr !== 'string' || !tr.trim()) continue
    if (vars(fr) !== vars(tr)) {
      refused.push(fr)
      continue
    }
    catalog[fr] = tr
    added++
  }
}
writeJson(file, Object.fromEntries(Object.entries(catalog).sort(([a], [b]) => (a < b ? -1 : 1))))
console.log(
  `${kind}.${lang}.json: ${added} translations merged${refused.length ? `, ${refused.length} refused (variables differ):\n  ${refused.slice(0, 10).join('\n  ')}` : ''}`,
)
