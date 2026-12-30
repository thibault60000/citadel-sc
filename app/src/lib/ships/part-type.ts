import type { IconName } from '@/components/icon'
import type { PartType, ShipComponent } from '@/lib/play/types'
import { ORD_LABEL } from './ordnance'

export const PART_TYPE: Record<PartType, { label: string; icon: IconName }> = {
  shield: { label: 'Bouclier', icon: 'i-shield' },
  power: { label: 'Générateur', icon: 'i-chip' },
  cooler: { label: 'Refroidisseur', icon: 'i-chip' },
  quantum: { label: 'Moteur quantique', icon: 'i-compass' },
  radar: { label: 'Radar', icon: 'i-orbit' },
  gun: { label: 'Arme de vaisseau', icon: 'i-target' },
  missile: { label: 'Missile', icon: 'i-target' },
}

// ordnance is labelled by kind (missile, torpedo, bomb)
export const partTypeOf = (c: ShipComponent) => (c.stats?.ord ? { ...PART_TYPE.missile, label: ORD_LABEL[c.stats.ord] } : PART_TYPE[c.type])
