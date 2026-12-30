// hand-written walkthroughs drawn from community guides and player write-ups, checked against the contracts of the current build, one file per guide
import { hideImages } from '../images/registry'
import { cargoHauling } from './content/cargo-hauling'
import { contestedZones } from './content/contested-zones'
import { crafting } from './content/crafting'
import { hangarServices } from './content/hangar-services'
import { hathor } from './content/hathor'
import { mining } from './content/mining'
import { miscPelican } from './content/misc-pelican'
import { onyx } from './content/onyx'
import { refinery } from './content/refinery'
import { refueling } from './content/refueling'
import { rockBreaker } from './content/rock-breaker'
import { salvage } from './content/salvage'
import { stormBreaker } from './content/storm-breaker'
import { vanduulSmugglers } from './content/vanduul-smugglers'
import type { PlayGuide } from './content/types'

export type { PlayGuide } from './content/types'

export const GUIDES: PlayGuide[] = hideImages([
  mining,
  refinery,
  crafting,
  salvage,
  refueling,
  hangarServices,
  cargoHauling,
  contestedZones,
  hathor,
  onyx,
  stormBreaker,
  rockBreaker,
  vanduulSmugglers,
  miscPelican,
])

export const playGuide = (slug: string) => GUIDES.find((g) => g.slug === slug) ?? null
