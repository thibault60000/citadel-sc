// the only way in to the data: the site, its scripts and its tests read them here
import fs from 'node:fs'
import path from 'node:path'

const here = process.cwd()
// data-snapshot is where the deploy copies them, then the data repository cloned next to this one (run from app/) or
// that repository itself (run from its root); without it, the tiny fake set of mocks/
const CANDIDATES = [
  path.join(here, 'data-snapshot'),
  path.join(here, 'data'),
  path.join(here, '..', '..', 'la-citadelle-donnees', 'data'),
  path.join(here, 'mocks'),
]

// turbopackIgnore: the folder is shipped by next.config.ts outputFileTracingIncludes, not traced file by file
export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.CITADELLE_DATA_DIR || CANDIDATES.find((d) => fs.existsSync(d)) || CANDIDATES[0])

export const dataPath = (...parts: string[]): string => path.join(/* turbopackIgnore: true */ DATA_DIR, ...parts)

export const readDataText = (...parts: string[]): string => fs.readFileSync(/* turbopackIgnore: true */ dataPath(...parts), 'utf8')

// returns the fallback when the file is missing or broken, throws if there is none
export function readData<T>(file: string, fallback?: T): T {
  try {
    return JSON.parse(readDataText(file)) as T
  } catch (e) {
    if (fallback === undefined) throw e
    return fallback
  }
}
