import type { FundingFile } from '../funding'
import type { JumpPointIssue } from '../jump-point'
import { snapshot } from './snapshot'

export function funding(): FundingFile {
  const empty: FundingFile = { updatedAt: null, total: 0, citizens: 0, months: [] }
  const f = snapshot<FundingFile>('funding.json', empty)
  return Array.isArray(f?.months) ? f : empty
}

// newest first
export function jumpPoint(): JumpPointIssue[] {
  const list = snapshot<JumpPointIssue[]>('jump-point.json', [])
  return Array.isArray(list) ? list : []
}
