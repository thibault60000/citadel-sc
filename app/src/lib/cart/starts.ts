// planets a shopping run can start from, with their main city or station (server only)
import { starmap } from '../data'
import type { CartStart } from './types'

export function cartStarts(): CartStart[] {
  const { systems, bodies, places } = starmap()
  return systems
    .filter((s) => s.live)
    .flatMap((s) =>
      bodies
        .filter((b) => b.system === s.name && b.kind === 'planet')
        .sort((a, b) => a.ring - b.ring)
        .map((b) => {
          const hub = places.find((p) => p.body === b.slug && p.kind === 'city') ?? places.find((p) => p.body === b.slug && p.home)
          return { id: `${s.name}/${b.slug}`, label: hub ? `${b.name} · ${hub.name}` : b.name, group: s.name, pos: { system: s.name, planet: b.slug } }
        }),
    )
}
