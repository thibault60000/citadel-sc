// what the data refresh reports about itself, for /tracker, and the leaks it gathers, for /leaks
import fs from 'node:fs'
import type { LeaksFile } from '../leaks/types'
import type { BuildsFile, QualityReport } from '../quality/types'
import type { ManualOverride, UpdatesFile } from '../updates/types'
import { dataPath } from '../data-dir'
import { snapshot } from './snapshot'

export function updatesLog(): UpdatesFile {
  return snapshot<UpdatesFile>('updates.json', { lastRun: null, sources: {}, proseMissing: 0, history: [] })
}

// refresh quality reports per dataset (data-snapshot/quality/<dataset>.json), for /tracker
export function qualityReports(): Record<string, QualityReport> {
  const dir = dataPath('quality')
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'builds.json') : []
  return Object.fromEntries(
    files.map((f) => [f.replace(/\.json$/, ''), snapshot<QualityReport | null>(`quality/${f}`, null)]).filter((x): x is [string, QualityReport] => !!x[1]),
  )
}

// game build per source and patches seen (data-snapshot/quality/builds.json)
export function gameBuilds(): BuildsFile | null {
  return snapshot<BuildsFile | null>('quality/builds.json', null)
}

// hand corrections on top of a source's data (data-snapshot/overrides.json), shown on /tracker
export function overrides(): ManualOverride[] {
  return snapshot<ManualOverride[]>('overrides.json', [])
}

// only for the password-protected /leaks page
export function leaks(): LeaksFile {
  return snapshot<LeaksFile>('leaks.json', { items: [] })
}
