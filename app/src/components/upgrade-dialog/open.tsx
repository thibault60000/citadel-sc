'use client'

import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from '@/components/icon'

export const OPEN = 'citadelle:upgrade'

// dialog slot, the build slot it changes (lib/ships/builder.ts), and for a slot split by mount, the mount
export type At = { id: string; slot: number | null; unit?: number | null }

// opens the page's single dialog on this slot
// `change` is for the ship page loadout, where the button swaps one hardpoint's part (named for screen readers)
export function UpgradeOpen({
  id,
  slot = null,
  unit = null,
  count,
  change,
  name,
}: {
  id: string
  slot?: number | null
  unit?: number | null
  count: number
  change?: boolean
  name?: string
}) {
  const t = useT()
  const hint = nb(count, 'pièce compatible', 'pièces compatibles')
  return (
    <button
      type="button"
      className={`lo-upgrade${change ? ' lo-upgrade--change' : ''}`}
      onClick={() => window.dispatchEvent(new CustomEvent<At>(OPEN, { detail: { id, slot, unit } }))}
      title={hint}
      aria-label={change && name ? t('Changer {name} : {hint}', { name, hint }) : undefined}
    >
      <Icon name={change ? 'i-swap' : 'i-arrow-up'} size={13} />
      {change ? t('Changer') : t('Améliorer')}
    </button>
  )
}
