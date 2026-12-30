// credits for ore pictures that are not game captures (data-snapshot/ore-image-credits.json)
export interface OreImageCredit {
  // the official encyclopedia, or a photo of the same mineral on earth
  source: 'galactapedia' | 'commons'
  // author and licence are on that page for commons
  page: string
  author?: string
  license?: string
}
