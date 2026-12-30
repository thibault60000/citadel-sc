// the ground data behind the globe: a byte plane per 8 zones, the biomes, and a coarser climate (height, temperature, rain)
import { BIOMES, zoneBit, type MapPlace, type Zone } from '@/lib/nyx1/map'

export const W = 2048
export const H = 1024
const CW = 512
const CH = 256

export interface Raster {
  zones: Uint8Array
  climate: Uint8Array
}
type Pick = { zones?: Zone[]; biome?: number }
export interface Ground {
  biome: number
  altitude: number
  temperature: number
  rain: number
  has: (z: Zone) => boolean
}

async function plane(url: string, size: number): Promise<Uint8Array> {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`${url} : ${res.status}`)
  const out = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  if (out.length !== size) throw new Error(`${url} : ${out.length}`)
  return out
}

export async function loadRaster(): Promise<Raster> {
  const [zones, climate] = await Promise.all([plane('/nyx-i/zones.bin', W * H * 3), plane('/nyx-i/climate.bin', CW * CH * 3)])
  return { zones, climate }
}

export const biomePlane = (r: Raster) => r.zones.subarray(2 * W * H)

export const biomeAt = (r: Raster, lat: number, lon: number) => {
  const u = (((lon / 360) % 1) + 1) % 1
  const v = Math.min(0.999999, Math.max(0, 0.5 - lat / 180))
  return r.zones[2 * W * H + Math.floor(v * H) * W + Math.floor(u * W)]
}

const KM = 180 / (Math.PI * 1000)
/** the named places with the most of a biome among the land within 20 km */
export function placesInBiome(places: MapPlace[], r: Raster, biome: number, count = 6) {
  return places
    .filter((p) => p.name && (p.kind === 'hub' || p.kind === 'area'))
    .map((place) => {
      let land = 0
      let hit = 0
      for (let dy = -20; dy <= 20; dy += 2.5)
        for (let dx = -20; dx <= 20; dx += 2.5) {
          if (dx * dx + dy * dy > 400) continue
          const b = biomeAt(r, place.lat + dy * KM, place.lon + (dx * KM) / Math.max(0.05, Math.cos((place.lat * Math.PI) / 180)))
          if (b !== 0) land += 1
          if (b === biome) hit += 1
        }
      return { place, share: land ? Math.round((hit / land) * 100) : 0 }
    })
    .filter((x) => x.share >= 5)
    .sort((a, b) => Number(b.place.kind === 'hub') - Number(a.place.kind === 'hub') || b.share - a.share)
    .slice(0, count)
}

/** paints the outline of a biome, for the flat map */
export function drawOutline(g: CanvasRenderingContext2D, r: Raster, biome: number) {
  const img = g.createImageData(W, H)
  const b = biomePlane(r)
  if (biome >= 0)
    for (let y = 2; y < H - 2; y += 1)
      for (let x = 0; x < W; x += 1) {
        const i = y * W + x
        if (b[i] !== biome) continue
        const edge = b[i - W] !== biome || b[i + W] !== biome || (x > 0 && b[i - 1] !== biome) || (x < W - 1 && b[i + 1] !== biome)
        img.data.set(edge ? [255, 250, 235, 150] : [255, 250, 235, 16], i * 4)
      }
  g.putImageData(img, 0, 0)
}

/** 255 where the pick grows, 0 elsewhere, north row first */
export function maskOf(r: Raster, pick: Pick, out = new Uint8Array(W * H)): Uint8Array {
  const n = W * H
  if (pick.biome != null) {
    for (let i = 0; i < n; i += 1) out[i] = r.zones[2 * n + i] === pick.biome ? 255 : 0
    return out
  }
  let bits = 0
  for (const z of pick.zones ?? []) bits |= 1 << zoneBit(z)
  const lo = bits & 255
  const hi = bits >> 8
  for (let i = 0; i < n; i += 1) out[i] = r.zones[i] & lo || r.zones[n + i] & hi ? 255 : 0
  return out
}

export function groundAt(r: Raster, lat: number, lon: number): Ground {
  const u = (((lon / 360) % 1) + 1) % 1
  const v = Math.min(0.999999, Math.max(0, 0.5 - lat / 180))
  const i = Math.floor(v * H) * W + Math.floor(u * W)
  const c = Math.floor(v * CH) * CW + Math.floor(u * CW)
  const n = W * H
  const m = CW * CH
  const bits = r.zones[i] | (r.zones[n + i] << 8)
  return {
    biome: Math.min(BIOMES.length - 1, r.zones[2 * n + i]),
    altitude: Math.round(((r.climate[c] / 255) * 12000 - 6000) / 50) * 50,
    temperature: Math.round((r.climate[m + c] / 255) * 50 - 10),
    rain: Math.round(((r.climate[2 * m + c] / 255) * 2500) / 50) * 50,
    has: (z) => (bits & (1 << zoneBit(z))) !== 0,
  }
}
