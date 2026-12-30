'use client'

import { useState, type ReactNode } from 'react'
import type { CrateSize } from '@/lib/ships/cargo'
import type { HoldGrid } from '@/lib/ships/types'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { CargoHold } from './cargo-hold'

export interface HoldOption {
  id: string
  // the module's name, or « Sans module » (translated by the sheet)
  label: string
  scu: number
  hold: HoldGrid[]
  sizes: CrateSize[]
}

// for a ship whose module adds cargo grids (the Galaxy), one button per module redraws the 3d hold
export function ModuleHold({ options, start, children }: { options: HoldOption[]; start: string; children?: ReactNode }) {
  const t = useT()
  const [on, setOn] = useState(start)
  const cur = options.find((o) => o.id === on) ?? options[0]
  return (
    <>
      <div className="ch3d-load hold-mods" role="group" aria-label={t('Module central')}>
        {options.map((o) => (
          <button key={o.id} type="button" className={o.id === cur.id ? 'is-on' : undefined} aria-pressed={o.id === cur.id} onClick={() => setOn(o.id)}>
            {o.label} <span>{num(o.scu)} SCU</span>
          </button>
        ))}
      </div>
      {cur.hold.length ? (
        <CargoHold key={cur.id} hold={cur.hold} sizes={cur.sizes}>
          {children}
        </CargoHold>
      ) : null}
    </>
  )
}
