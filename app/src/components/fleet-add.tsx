'use client'

import { addShip, useFleet } from '@/lib/fleet/store'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

// adds the ship to « Ma flotte », then shows nothing; reuses the compare button's look
export function FleetAdd({ slug, icon }: { slug: string; icon?: boolean }) {
  const t = useT()
  if (useFleet().ships.some((x) => x.slug === slug)) return null
  const cls = `cmp-toggle${icon ? ' cmp-toggle--small cmp-toggle--icon' : ''}`
  const label = t('Ajouter à ma flotte')
  return (
    <button type="button" className={cls} onClick={() => addShip(slug)} title={label} aria-label={icon ? label : undefined}>
      <Icon name="i-home" size={14} />
      {icon ? null : label}
    </button>
  )
}
