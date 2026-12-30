import type { IconName } from '@/components/icon'
import type { FragmentMode } from '@/lib/fragment/game'

// used by the mode tabs and list pictures
export const MODE_ICON: Record<FragmentMode, IconName> = { ships: 'i-ship', gear: 'i-target', places: 'i-pin' }
