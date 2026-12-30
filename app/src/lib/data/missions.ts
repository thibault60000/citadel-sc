import type { Mission, MissionsFile } from '../missions/types'
import type { ReputationsFile, ReputationsFr } from '../reputations/types'
import { fixFr } from '../text'
import { missionTypeFr } from '../ui'
import { snapshot } from './snapshot'

export function missions(): MissionsFile {
  return snapshot<MissionsFile>('contracts.json', { version: '', missions: [] }, (f) => {
    for (const m of f.missions) {
      m.title = fixFr(m.title)
      // an unfilled game placeholder ("~mission(Contractor|...)") reads as an unnamed client
      if (m.contractor) m.contractor = m.contractor.startsWith('~') ? 'Commanditaire variable' : fixFr(m.contractor)
      // one french label per mission type; the game's translation varies ("Recyclage", "Fret - Local", "local"...)
      m.typeLabel = missionTypeFr(m.type)
      m.standing = fixFr(m.standing)
      for (const o of m.offers ?? []) {
        o.standing = fixFr(o.standing)
        o.guildRank = fixFr(o.guildRank)
        for (const h of o.haul) h.name = fixFr(h.name)
      }
      for (const h of m.haul) h.name = fixFr(h.name)
      for (const i of m.items) i.name = fixFr(i.name)
    }
    return f
  })
}

export function reputations(): ReputationsFile {
  return snapshot<ReputationsFile>('reputations.json', { version: '', factions: [] })
}

export function reputationsFr(): ReputationsFr {
  return snapshot<ReputationsFr>('reputations-fr.json', { factions: {}, ranks: {}, scopes: {} })
}

export function mission(id: string): Mission | undefined {
  return missions().missions.find((m) => m.id === id) ?? missions().missions.find((m) => m.ids?.includes(id))
}

export function eventMissions(name: string): Mission[] {
  return missions().missions.filter((m) => m.event === name)
}

export function eventNames(): string[] {
  return [...new Set(missions().missions.flatMap((m) => (m.event ? [m.event] : [])))]
}
