// types and colours for the browser's 3d view, kept apart from zones.ts so the zone data and its picture sources
// stay on the server

import { msg } from '@/i18n/runtime'

export type MarkerKind =
  | 'access'
  | 'extract'
  | 'fuse'
  | 'door-red'
  | 'door-blue'
  | 'door-crypt'
  | 'door-wasteland'
  | 'door-lastresort'
  | 'door-timer'
  | 'door-hangar'
  | 'printer-blue'
  | 'printer-red'
  | 'key-special'
  | 'board'
  | 'loot'
  | 'lift'
  | 'terminal'
  | 'danger'
  | 'area'
  // city and platform plans (src/lib/plans)
  | 'here'
  | 'shop'
  | 'bar'
  | 'office'
  | 'residence'
  | 'metro'
  | 'disposal'
  | 'medbed'
  | 'container'

export interface Marker {
  kind: MarkerKind
  label: string
  // fractions of the map picture
  x: number
  y: number
  note?: string
}

// rooms and routes sampled from the map picture
export interface ZoneGrid {
  cols: number
  rows: number
  // crop of the map and cells per map width / height; cell x = (fraction - left) * sx
  left: number
  top: number
  sx: number
  sy: number
  // [x, y, 1 dim room | 2 bright room | 3 brightest, the pads of a platform plan]
  floor: [number, number, number][]
  // [x, y, free | blue | red | gold]
  routes: [number, number, string][]
}

export interface Level {
  // area lifted above the main deck (fractions), z in floors
  x0: number
  y0: number
  x1: number
  y1: number
  z: number
  name: string
}

export interface ContestedZone {
  slug: string
  name: string
  kicker: string
  where: string
  summary: string
  cover: string
  boards: number[]
  needs: string[]
  levels: Level[]
  markers: Marker[]
  steps: { title: string; text: string[] }[]
  tips: string[]
}

export const MARKER_STYLE: Record<MarkerKind, { color: string; label: string; glyph: string; layer: Layer; named?: boolean }> = {
  access: { color: '#4ade80', label: 'Entrée', glyph: '▶', layer: 'acces' },
  extract: {
    color: '#e2e8f0',
    label: 'Sortie / extraction',
    glyph: '⇡',
    layer: 'acces',
  },
  lift: { color: '#94a3b8', label: 'Ascenseur', glyph: '⇅', layer: 'acces' },
  fuse: {
    color: '#facc15',
    label: 'Porte à fusible',
    glyph: 'ϟ',
    layer: 'portes',
  },
  'door-red': {
    color: '#ef4444',
    label: 'Porte rouge (Supervisor)',
    glyph: '▮',
    layer: 'portes',
  },
  'door-blue': {
    color: '#3b82f6',
    label: 'Porte bleue (Security)',
    glyph: '▮',
    layer: 'portes',
  },
  'door-crypt': {
    color: '#22c55e',
    label: 'Porte Crypt (or / vert)',
    glyph: '▮',
    layer: 'portes',
  },
  'door-wasteland': {
    color: '#38bdf8',
    label: 'Porte Wasteland (or / bleu)',
    glyph: '▮',
    layer: 'portes',
  },
  'door-lastresort': {
    color: '#eab308',
    label: 'Porte Last Resort (or / jaune)',
    glyph: '▮',
    layer: 'portes',
  },
  'door-timer': {
    color: '#f59e0b',
    label: 'Porte à minuterie',
    glyph: '◷',
    layer: 'portes',
  },
  'door-hangar': {
    color: '#f59e0b',
    label: 'Porte du hangar (7 cartes)',
    glyph: '▮',
    layer: 'portes',
  },
  'printer-blue': {
    color: '#3b82f6',
    label: 'Imprimante carte bleue',
    glyph: '▤',
    layer: 'cartes',
  },
  'printer-red': {
    color: '#ef4444',
    label: 'Imprimante carte rouge',
    glyph: '▤',
    layer: 'cartes',
  },
  'key-special': {
    color: '#eab308',
    label: 'Carte spéciale (Ruin)',
    glyph: '▤',
    layer: 'cartes',
  },
  board: {
    color: '#e879f9',
    label: 'Carte mère (board)',
    glyph: '◆',
    layer: 'butin',
  },
  loot: {
    color: '#f59e0b',
    label: 'Zone de butin',
    glyph: '★',
    layer: 'butin',
  },
  terminal: {
    color: '#f59e0b',
    label: 'Terminal du vaisseau',
    glyph: '✈',
    layer: 'butin',
  },
  danger: { color: '#f87171', label: 'Ennemis', glyph: '!', layer: 'acces' },
  area: { color: '#cbd5e1', label: 'Secteur', glyph: '', layer: 'secteurs' },
  here: { color: '#facc15', label: msg('Borne du plan'), glyph: '◉', layer: 'lieux', named: true },
  shop: { color: '#f59e0b', label: msg('Boutique'), glyph: '▣', layer: 'lieux', named: true },
  bar: { color: '#e879f9', label: msg('Bar et restauration'), glyph: '♨', layer: 'lieux', named: true },
  office: { color: '#38bdf8', label: msg('Bureau'), glyph: '▤', layer: 'lieux', named: true },
  residence: { color: '#a3e635', label: msg('Habitations'), glyph: '⌂', layer: 'lieux', named: true },
  disposal: { color: '#94a3b8', label: msg('Recyclage'), glyph: '♻', layer: 'lieux', named: true },
  metro: { color: '#4ade80', label: msg('Métro et tram'), glyph: 'M', layer: 'transport', named: true },
  medbed: { color: '#f87171', label: msg('Soins (lits médicaux)'), glyph: '+', layer: 'soins' },
  container: { color: '#fb923c', label: msg('Emplacement de conteneur'), glyph: '▪', layer: 'conteneurs' },
}

export type Layer = 'acces' | 'portes' | 'cartes' | 'butin' | 'secteurs' | 'lieux' | 'transport' | 'soins' | 'conteneurs'
// `off` layers stay hidden until turned on (a platform has many containers)
export const LAYERS: { id: Layer; label: string; off?: boolean }[] = [
  { id: 'butin', label: 'Butin et cartes mères' },
  { id: 'portes', label: 'Portes' },
  { id: 'cartes', label: 'Imprimantes de cartes' },
  { id: 'acces', label: 'Entrées et sorties' },
  { id: 'secteurs', label: 'Noms des secteurs' },
  { id: 'lieux', label: msg('Lieux') },
  { id: 'transport', label: 'Métro et tram' },
  { id: 'soins', label: msg('Soins') },
  { id: 'conteneurs', label: msg('Conteneurs'), off: true },
]

export const ROUTE_STYLE: Record<string, { color: string; label: string }> = {
  free: { color: '#4ade80', label: 'Passage libre' },
  blue: { color: '#3b82f6', label: 'Bloqué par une carte bleue' },
  red: { color: '#ef4444', label: 'Bloqué par une carte rouge' },
  gold: { color: '#f2b84b', label: 'Fusible, minuterie ou cartes spéciales' },
}
