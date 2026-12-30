// shared by the server and the browser
import type { LoadoutItem } from './types'
import type { OrdnanceKind, PartStats } from '../play/types'

export const ORD_LABEL: Record<OrdnanceKind, string> = {
  missile: 'Missile',
  torpedo: 'Torpille',
  bomb: 'Bombe',
  ground: 'Missile sol-air',
}

// lock-on signal, as the game shows it
export const SIGNAL_LABEL: Record<string, string> = {
  IR: 'Infrarouge',
  EM: 'Électromagnétique',
  CS: 'Signature radar',
}

// a missile and a torpedo share a rack size by size, a bomb rack and a ground launcher take only their own
type RackKind = 'air' | 'bomb' | 'ground'
export const rackOf = (ord: OrdnanceKind | undefined): RackKind => (ord === 'bomb' ? 'bomb' : ord === 'ground' ? 'ground' : 'air')

// for an item the catalogue does not know, a bomb says so and a ground vehicle fires ground missiles
export const rackOfStock = (it: LoadoutItem, vehicle: boolean, stats?: PartStats): RackKind =>
  stats?.ord ? rackOf(stats.ord) : it.bomb ? 'bomb' : vehicle ? 'ground' : 'air'
