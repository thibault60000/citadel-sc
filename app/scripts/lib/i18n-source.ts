// output of npm run i18n:extract, not kept in git
import fs from 'node:fs'
import path from 'node:path'

export const SOURCE = path.join(process.cwd(), '.cache', 'i18n', 'source.json')

export function readSource(): Record<'ui' | 'content', string[]> {
  if (!fs.existsSync(SOURCE)) {
    console.error('Run npm run i18n:extract first (it collects the texts to translate).')
    process.exit(1)
  }
  return JSON.parse(fs.readFileSync(SOURCE, 'utf8')) as Record<'ui' | 'content', string[]>
}
