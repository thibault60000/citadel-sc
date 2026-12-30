import type { LtiFile, PromosFile, UpgradesFile } from '../promos/types'
import { snapshot } from './snapshot'

// pledge store promotions, history included
export function promos(): PromosFile {
  const empty: PromosFile = { since: null, updatedAt: null, scanned: 0, promos: [] }
  // a malformed file reads as an empty history rather than crashing the page
  const f = snapshot<PromosFile>('promos.json', empty)
  return Array.isArray(f?.promos) ? f : empty
}

// store upgrade prices by ship name
export function upgrades(): UpgradesFile {
  const empty: UpgradesFile = { updatedAt: null, ships: [] }
  const f = snapshot<UpgradesFile>('upgrades.json', empty)
  return Array.isArray(f?.ships) ? f : empty
}

// store ships with lifetime insurance and the last day each was seen
export function storeLti(): LtiFile {
  const empty: LtiFile = { updatedAt: null, offers: [] }
  const f = snapshot<LtiFile>('store-lti.json', empty)
  return Array.isArray(f?.offers) ? f : empty
}
