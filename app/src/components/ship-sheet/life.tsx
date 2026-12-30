import type { ReactNode } from 'react'
import { Icon } from '@/components/icon'
import { Stat } from '@/components/ship-stats'
import type { Ship } from '@/lib/data'
import { microScu, nb } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// life on board, only what this ship has
export function lifeStats(s: Ship) {
  const f = s.features
  const tiers = Object.entries(f?.medicalTiers ?? {})
  const plural = nb
  return [
    f?.beds ? <Stat key="beds" icon="bed" tone="violet" label={t('Couchettes')} value={f.beds} sub={t('pour se déconnecter à bord')} /> : null,
    f?.medical ? (
      <Stat
        key="med"
        icon="medical"
        tone="green"
        label={t('Soins')}
        value={f.medical}
        sub={tiers.length ? tiers.map(([tier, n]) => `${plural(n, 'lit')} ${tier}`).join(', ') : t('lit médical')}
      />
    ) : null,
    s.storage ? (
      <Stat key="storage" icon="locker" tone="violet" label={t('Stockage perso')} value={microScu(s.storage)} sub={t('casiers et coffres de l’équipage')} />
    ) : null,
    f?.racks ? (
      <Stat
        key="racks"
        icon="rack"
        tone="violet"
        label={t('Râteliers d’armes')}
        value={f.racks.count}
        sub={[f.racks.rifle ? plural(f.racks.rifle, 'fusil') : '', f.racks.pistol ? plural(f.racks.pistol, 'pistolet') : ''].filter(Boolean).join(' · ')}
      />
    ) : null,
    f?.stations && f.stations > 1 ? (
      <Stat key="stations" icon="station" tone="violet" label={t('Postes')} value={f.stations} sub={t('sièges avec commandes')} />
    ) : null,
    f?.ejection ? <Stat key="eject" icon="eject" tone="amber" label={t('Sièges éjectables')} value={f.ejection} /> : null,
    f?.pods ? <Stat key="pods" icon="pod" tone="amber" label={t('Capsules de sauvetage')} value={f.pods} /> : null,
    f?.garage ? <Stat key="garage" icon="garage" tone="violet" label={t('Garage')} value={t('Oui')} sub={t('pour un véhicule terrestre')} /> : null,
    f?.hangar ? <Stat key="hangar" icon="hangar" tone="violet" label={t('Hangar')} value={t('Oui')} sub={t('pour un petit vaisseau')} /> : null,
  ].filter(Boolean)
}

export function LifePanel({ life }: { life: ReactNode[] }) {
  return (
    <section className="panel block">
      <h2>
        <Icon name="i-helmet" size={18} /> {t('Vie à bord')}
      </h2>
      <div className="sstats">{life}</div>
    </section>
  )
}
