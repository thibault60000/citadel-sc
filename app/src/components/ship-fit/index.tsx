'use client'

import { useEffect, useMemo } from 'react'
import { MoreLink } from '@/components/link'
import { Icon } from '@/components/icon'
import { StatGlyph } from '@/components/stat-glyph'
import { PowerLab } from '@/components/power-lab'
import { splitOf, type BuildData } from '@/lib/ships/build'
import { readBuild, useShipBuild } from '@/lib/ships/build-store'
import type { FitBay, FitPreset } from '@/lib/ships/fit'
import { setFitOffs, useFitOffs } from '@/lib/ships/fit-store'
import { fitUnits, offOf, splitUnits, type FitUnits } from '@/lib/ships/fit-units'
import { nb, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Bays } from './bays'
import { BuildBar, BuildMenu } from './build'
import { Card, SplitSet } from './card'
import type { FitGroup } from './types'
import '@/styles/hardpoint.css'

// the ship page loadout, laid out like community loadout tools: one card per hardpoint on the left (weapons and
// tools, then components) and the ship's power screen on the right, following the switches. Texts come translated
// from components/ship-sheet/; a part picked in « Changer » or a recommended build replaces the stock one
// (lib/ships/build-store.ts)

function Groups({
  id,
  slug,
  title,
  icon,
  groups,
  offs,
  setOff,
  head,
  below,
  after,
}: {
  id: string
  slug: string
  title: string
  icon: 'i-target' | 'i-chip'
  groups: FitGroup[]
  offs: Record<string, number>
  setOff: (id: string, n: number) => void
  head?: React.ReactNode
  below?: React.ReactNode
  after?: React.ReactNode
}) {
  const t = useT()
  const b = useShipBuild(slug)
  // a card's switch no longer shown (split or joined) leaves nothing switched off behind it
  const clearOffs = (ids: string[]) =>
    setFitOffs(slug, (o) => {
      const next = { ...o }
      for (const x of ids) delete next[x]
      return next
    })
  const shown = groups.filter((g) => g.cards.length)
  if (!shown.length && !after) return null
  return (
    <section className="panel block hp-block" id={id} aria-labelledby={`${id}-t`}>
      <div className="hp-head">
        <h2 id={`${id}-t`}>
          <Icon name={icon} size={18} /> {title}
        </h2>
        {head}
      </div>
      {below}
      {shown.length > 1 ? (
        <nav className="hp-nav" aria-label={t('Aller à')}>
          {shown.map((g) => (
            <a key={g.kind} href={`#${id}-${g.kind}`} className={`hp-chip hp--${g.kind}`}>
              <StatGlyph name={g.icon} size={14} />
              {g.total}
            </a>
          ))}
        </nav>
      ) : null}
      {shown.map((g) => (
        <section key={g.kind} id={`${id}-${g.kind}`} className={`hp-group hp--${g.kind}`} aria-labelledby={`${id}-${g.kind}-t`}>
          <h3 className="hp-title" id={`${id}-${g.kind}-t`}>
            <span className="hp-ico">
              <StatGlyph name={g.icon} size={15} />
            </span>
            {g.title}
            <span className="hp-total">{g.total}</span>
          </h3>
          <ul className="hp-list">
            {g.cards.map((c) => {
              const split = c.split && c.slot != null ? splitOf(b.picks, c.slot) : null
              return split && split.length === c.count ? (
                <SplitSet key={c.id} slug={slug} kind={g.kind} c={c} split={split} offs={offs} setOff={setOff} clearOffs={clearOffs} />
              ) : (
                <Card key={c.id} slug={slug} kind={g.kind} c={c} off={offs[c.id] ?? 0} onOff={(n) => setOff(c.id, n)} onSplit={() => clearOffs([c.id])} />
              )
            })}
          </ul>
          {g.more ? (
            <MoreLink className="link-more--wrap" href={g.more.href}>
              {g.more.label}
            </MoreLink>
          ) : null}
        </section>
      ))}
      {after}
    </section>
  )
}

// the page's power panel, fed by card switches and swapped parts; its own switches turn a system's cards off
export function ShipFitPower({ slug, grid, cards }: { slug: string; grid: BuildData; cards: FitUnits[] }) {
  const t = useT()
  const offs = useFitOffs(slug)
  const b = useShipBuild(slug)
  // split slots get one card per mount, as the page shows them
  const shown = useMemo(() => splitUnits(cards, b.picks), [cards, b.picks])
  const off = useMemo(() => offOf(shown, offs), [shown, offs])
  const onSwitch = (units: string[], on: boolean) =>
    setFitOffs(slug, (o) => {
      const next = { ...o }
      for (const c of shown) if (c.units.some((u) => units.includes(u.key))) next[c.id] = on ? 0 : c.count
      return next
    })
  const cut = Object.values(offs).reduce((a, n) => a + n, 0)
  return (
    <div className="ship-fit-power">
      {cut ? (
        <p className="hp-cut">
          <StatGlyph name="power" size={14} />
          <span>{t('{parts} : l’énergie montre le vaisseau sans.', { parts: `${nb(cut, 'pièce')} ${plural(cut, 'éteinte', 'éteintes')}` })}</span>
          <button type="button" onClick={() => setFitOffs(slug, () => ({}))}>
            {t('Tout rallumer')}
          </button>
        </p>
      ) : null}
      <PowerLab d={b.d ?? grid} picks={b.d ? b.picks : {}} bays={b.d ? b.bays : undefined} off={off} onSwitch={onSwitch} />
    </div>
  )
}

// cards and power panel side by side when `inline` (dashboard block) on a wide screen (styles/wide.css), the panel
// between weapons and components on a narrow one; otherwise the sheet puts it in its side column
// the build menu and swaps live on the sheet only, not in a dashboard block
export function ShipFit({
  slug,
  loadout,
  bays = [],
  parts,
  presets,
  kinds,
  grid,
  inline,
}: {
  slug: string
  loadout: FitGroup[]
  bays?: FitBay[]
  parts: FitGroup[]
  presets: FitPreset[]
  kinds: { key: string; label: string }[]
  grid: BuildData | null
  inline?: boolean
}) {
  const t = useT()
  const offs = useFitOffs(slug)
  const units = useMemo(() => fitUnits([...loadout, ...parts]), [loadout, parts])
  const setOff = (id: string, n: number) => setFitOffs(slug, (o) => ({ ...o, [id]: n }))
  useEffect(() => {
    if (!inline) void readBuild(slug)
  }, [slug, inline])
  // the menu and the bar go on top of the first block shown
  const free = inline ? [] : bays
  const first = loadout.some((g) => g.cards.length) || free.length ? 'weapons' : 'components'
  const head = inline ? null : <BuildMenu slug={slug} presets={presets} kinds={kinds} />
  const below = inline ? null : <BuildBar slug={slug} />
  return (
    <div className={`ship-fit${grid && inline ? '' : ' is-single'}`}>
      <div className="ship-fit-main">
        <Groups
          id="weapons"
          slug={slug}
          title={t('Armement et outils')}
          icon="i-target"
          groups={loadout}
          offs={offs}
          setOff={setOff}
          head={first === 'weapons' ? head : null}
          below={first === 'weapons' ? below : null}
          after={free.length ? <Bays slug={slug} bays={free} /> : null}
        />
        <Groups
          id="components"
          slug={slug}
          title={t('Composants')}
          icon="i-chip"
          groups={parts}
          offs={offs}
          setOff={setOff}
          head={first === 'components' ? head : null}
          below={first === 'components' ? below : null}
        />
      </div>
      {grid ? (
        <aside className={`ship-fit-side${inline ? '' : ' ship-fit-side--narrow'}`}>
          <ShipFitPower slug={slug} grid={grid} cards={units} />
        </aside>
      ) : null}
    </div>
  )
}
