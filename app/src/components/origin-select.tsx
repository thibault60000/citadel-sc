'use client'

import type { ShipOrigin } from '@/lib/fleet/model'
import { useT } from '@/i18n/client'
import type { SelectOption } from './select'

// ship origins with picture and colour (fleet card, import)
export function useOriginOptions(): SelectOption<ShipOrigin>[] {
  const t = useT()
  return [
    { value: 'pledge', label: t('Pledge'), icon: 'i-heart', tone: 'cyan' },
    { value: 'jeu', label: t('Acheté en jeu'), icon: 'i-coins', tone: 'amber' },
    { value: 'wikelo', label: t('Wikelo'), icon: 'i-swap', tone: 'violet' },
    { value: 'recompense', label: t('Récompense'), icon: 'i-star', tone: 'green' },
    { value: 'autre', label: t('Autre'), icon: 'i-hex' },
  ]
}
