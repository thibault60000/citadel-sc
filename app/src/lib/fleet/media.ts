// FleetYards media for the « Armada » (data-snapshot/fleetyards-media.json).
// Types only, shared with the data repository, the server and the browser

// « side » is the port side (nose to the left)
export const VIEW_IDS = ['angled', 'angledRear', 'top', 'bottom', 'side', 'starboard', 'front', 'rear'] as const
export type ViewId = (typeof VIEW_IDS)[number]

// aspect is height over width
export type MediaView = [src: string, aspect: number]

export interface MediaPaint {
  slug: string
  name: string
  // textures for the 3D model: colours, then optional metal/roughness and stencils
  base: string
  orm: string | null
  stencil: string | null
  // store picture, for the picker
  image: string | null
}

export interface FleetyardsMediaRow {
  // game class name (aegs_avenger_stalker); slug is FleetYards'
  className: string
  slug: string
  // last change on FleetYards' side, then our last read
  at: string | null
  checked: string
  flight: Partial<Record<ViewId, MediaView>>
  landed: Partial<Record<ViewId, MediaView>>
  // metres across the angled (isometric) renders, measured along the diagonal of the top render; a bounding box
  // would overstate it by up to a third
  iso: number | null
  // gear down and wings folded the size changes (the Corsair spans 62 m in flight, 30 m on the ground); isoLanded is
  // measured the same way on the landed top render
  landedDims: { length: number; beam: number } | null
  isoLanded: number | null
  // glTF with embedded textures (a few MB), on which paints are rendered
  model: string | null
  paints: MediaPaint[]
}
