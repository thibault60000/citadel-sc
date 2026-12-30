// a ship's ports as the game lays them out (data-snapshot/ship-ports.json)
import type { PartType } from '../play/types'
import { msg } from '../../i18n/runtime'

// tools beside the swappable parts; their ports are kept to show what holds them and how many
export type ToolKind = 'mining' | 'salvage' | 'module' | 'tractor'
const TOOL_KINDS: ToolKind[] = ['mining', 'salvage', 'module', 'tractor']

type PartPort = ShipPort & { cat: PartType }
export const isPartPort = (p: ShipPort): p is PartPort => !TOOL_KINDS.includes(p.cat as ToolKind)

export interface ShipPort {
  cat: PartType | ToolKind
  // uuid of the factory part
  item: string | null
  // sizes the port takes, as the game says (a size 3 gun in a size 3 to 4 mount takes both)
  min: number
  max: number
  // false when the game locks it (capital ship parts, turret hardware), shown but never swapped
  editable: boolean
  // sub types the port takes ("MidRangeRadar"); absent means any
  sub?: string[]
  // tags a part must carry to fit
  need?: string[]
  // uuids of the `mounts` holding the part, from the hull down (a turret, then its gimbal; a missile rack).
  // absent when the part sits on the hull itself
  via?: string[]
  // how many mounts hold these ports, when not one each (two missiles on a rack: n 2, m 1)
  m?: number
  // ship ports exactly like this one (same part, sizes, lock, sub types, tags and mount)
  n: number
}

export interface PortPart {
  // the game's sub type ("Gun", "Rocket", "ShortRangeRadar")
  sub?: string
  size: number
  // power pips, the least that keeps it running and the full draw (absent for none, or a power plant)
  pw?: [min: number, max: number]
}

// a gimbal, turret or rack, with the game's name ("VariPuck S3 Gimbal Mount") and item type ("GunTurret",
// "MannedTurret", "PDCTurret", "MissileRack"…)
export interface PortMount {
  name: string
  size: number
  type: string
}

// never swapped but draws power or is worth showing (flight blade, life support, jump module)
export interface RigPart {
  kind: 'flight' | 'life' | 'jump'
  name: string
  size: number
  grade: string | null
  n: number
  pw?: [min: number, max: number]
}

// pools.gun caps the pips the guns share, pools.shield the shield generators running at once (the others stand by)
export interface ShipRig {
  pools?: { gun?: number; shield?: number }
  parts?: RigPart[]
}

// a hull port that takes a turret but ships without one, empty (the Hornet Mk II's nose) or holding something else
// (a cap, a cargo box, a radar in the Hornet's centre)
export interface PortBay {
  // game port name ("hardpoint_weapon_nose")
  port: string
  size: number
  // game name of what the factory puts there instead; absent when the port is empty
  stock?: string
  // the factory puts a part there that the files do not name (the F7C-R Mk II's rotodome)
  held?: true
  // uuids of `turrets`
  turrets: string[]
}

// sub is the game's sub type ("BallTurret", "CanardTurret"); alike gun ports share a row (two size 3 guns, n 2)
export interface PortTurret {
  name: string
  size: number
  sub: string
  guns: TurretGun[]
}
export interface TurretGun {
  min: number
  max: number
  // sub types the port takes ("Gun"); absent means any
  sub?: string[]
  n: number
  // factory gun on the ships that carry the turret, if any
  item?: string
}

export interface ShipPortsFile {
  v?: number
  etag: string | null
  itemsEtag: string | null
  // by the ship's lower case class name
  ships: Record<string, ShipPort[]>
  // by part uuid
  parts: Record<string, PortPart>
  // by mount uuid
  mounts?: Record<string, PortMount>
  // by the ship's lower case class name
  rigs?: Record<string, ShipRig>
  // ports a turret may be added to, by the ship's lower case class name
  bays?: Record<string, PortBay[]>
  // by turret uuid
  turrets?: Record<string, PortTurret>
}

// fixed: no mount, the gun is bolted to the hull; arm: the tool arm of a mining or salvage ship
export type MountKind = 'gimbal' | 'mount' | 'turret' | 'manned' | 'remote' | 'pdc' | 'rack' | 'fixed' | 'arm'
export interface SlotMount {
  kind: MountKind
  // the game's name, empty when it has none worth showing ("Turret")
  name: string
  size: number
  // how many such mounts (not how many parts they hold)
  n: number
}

// French labels, through t() where shown
export const MOUNT_LABEL: Record<MountKind, string> = {
  gimbal: msg('Cardan'),
  mount: msg('Support'),
  turret: msg('Tourelle'),
  manned: msg('Tourelle habitée'),
  remote: msg('Tourelle télécommandée'),
  pdc: msg('Défense rapprochée'),
  rack: msg('Rack'),
  fixed: msg('Fixe'),
  arm: msg('Bras'),
}

const BLAND = /^(turret|remote turret|manned turret|missile rack|<= placeholder =>)?$/i

// the mount of a port from its chain: the kind is read on the whole chain (a gimbal inside a manned turret is a
// manned turret), the name on the closest mount that has one
/** @public used by the data repo (la-citadelle-donnees) */
export function mountOf(chain: PortMount[]): Omit<SlotMount, 'n'> | null {
  if (!chain.length) return null
  const inner = chain[chain.length - 1]
  const has = (re: RegExp) => chain.some((m) => re.test(m.type))
  const named = (re: RegExp) => chain.some((m) => re.test(m.name))
  const kind: MountKind = /Rack$/.test(inner.type)
    ? 'rack'
    : has(/^PDCTurret$/)
      ? 'pdc'
      : has(/^MannedTurret$/)
        ? 'manned'
        : named(/remote/i)
          ? 'remote'
          : has(/^ToolArm$/)
            ? 'arm'
            : /gimbal/i.test(inner.name)
              ? 'gimbal'
              : named(/turret/i) || has(/^(Ball|Top|Bottom|Canard|Missile)Turret$/)
                ? 'turret'
                : 'mount'
  const name = [...chain].reverse().find((m) => !BLAND.test(m.name.trim()))?.name ?? ''
  return { kind, name, size: inner.size }
}

// the union of the editable ports' sizes, widened to the stock part's size (the game installs a size 3 cannon in a
// size 4 mount, both are offered). Null when no port is known, then the caller keeps the stock size only
export function slotRange(ports: ShipPort[], stockSize: number): { lo: number; hi: number } | null {
  const open = ports.filter((p) => p.editable)
  if (!open.length) return null
  return { lo: Math.min(stockSize, ...open.map((p) => p.min || p.max)), hi: Math.max(stockSize, ...open.map((p) => p.max)) }
}

// sub types every port takes; a part of another sub type fits none of them. Empty means any
export function slotSubs(ports: ShipPort[]): string[] {
  const open = ports.filter((p) => p.editable)
  if (!open.length || open.some((p) => !p.sub?.length)) return []
  return [...new Set(open.flatMap((p) => p.sub!))]
}

// identical mounts counted together, most common first
export function slotMounts(ports: ShipPort[], mount: (uuid: string) => PortMount | undefined): SlotMount[] {
  const out = new Map<string, SlotMount>()
  for (const p of ports) {
    const chain = (p.via ?? []).map(mount).filter((m): m is PortMount => Boolean(m))
    // a gun with nothing between it and the hull is a fixed gun; a shield or a cooler has no mount to speak of
    const m = mountOf(chain) ?? (p.cat === 'gun' || p.cat === 'mining' ? { kind: 'fixed' as const, name: '', size: p.max } : null)
    if (!m) continue
    const key = `${m.kind}|${m.name}|${m.size}`
    const had = out.get(key)
    const n = p.via?.length ? (p.m ?? p.n) : p.n
    if (had) had.n += n
    else out.set(key, { ...m, n })
  }
  return [...out.values()].sort((a, b) => b.n - a.n)
}
