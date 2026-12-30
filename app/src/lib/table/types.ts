// plain data for the "lines" view of a listing: built on the server, sorted in the browser
import type { ReactNode } from 'react'
import type { CompareRef } from '../compare/types'

export type Tone = 'green' | 'red' | 'amber' | 'cyan' | 'violet' | 'blue' | 'muted'

export interface TableColumn {
  key: string
  label: string
  // numbers align right and sort descending first
  numeric?: boolean
  // hidden on narrow screens to keep the essentials readable
  minor?: boolean
  // shown on hover of the header
  hint?: string
  // long text: wraps on two lines instead of widening the table
  wrap?: boolean
}

export interface TableCell {
  // sort value (null sorts last)
  v: string | number | null
  // displayed text, defaults to v
  t?: string
  tone?: Tone
  href?: string
  // badge before the text, a role (colour + sprite icon) or a size gauge
  tag?: { label?: string; color?: string; icon?: string; bars?: number }
}

export interface TableRow {
  key: string
  // compare button beside the name
  compare?: CompareRef | null
  href?: string
  image?: string | null
  // ready tile in place of the picture (CommodityThumb, OrePic)
  thumb?: ReactNode
  cells: Record<string, TableCell>
}
