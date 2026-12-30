import { CargoHold } from '@/components/cargo-hold'
import { CrateTable, crateLimit } from '@/components/crates'
import { Icon } from '@/components/icon'
import { ItemLink } from '@/components/item-menu'
import { ModuleHold, type HoldOption } from '@/components/module-hold'
import { OreHold } from '@/components/ore-hold'
import { Stat } from '@/components/ship-stats'
import type { Ship } from '@/lib/data'
import { compareItem, compareRef } from '@/lib/compare/build'
import { itemMenu } from '@/lib/item-menu'
import { scuText, type shipPods } from '@/lib/mining/gear'
import { CRATE_SIZES, crateCounts, holdCrateSizes, type ShipCargo } from '@/lib/ships/cargo'
import type { ModularShip } from '@/lib/ships/modules'
import type { HoldGrid } from '@/lib/ships/types'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { crossNoteFor, type Rank } from './figures'

// ore pod name menu to compare it or buy it for this ship (components/item-menu.tsx)
function podMenu(slug: string, ship: string) {
  const it = compareItem(`mining:${slug}`)
  return it ? itemMenu({ compare: compareRef(it), cart: it.cart ? { ...it.cart, for: ship } : null, plan: null }) : null
}

export function HoldPanel({
  s,
  rank,
  crates,
  hold,
  topCrate,
  pods,
  ore,
  modular,
}: {
  s: Ship
  rank: Rank
  crates: ShipCargo | undefined
  hold: HoldGrid[]
  topCrate: number | null
  pods: ReturnType<typeof shipPods>
  ore: number | null | undefined
  modular: ModularShip | undefined
}) {
  const crossNote = crossNoteFor(s)
  const grids = hold.reduce((a, g) => a + g.n, 0)
  const ext = hold.reduce((a, g) => a + (g.ext ? g.n : 0), 0)
  // biggest crate that physically fits when loaded by hand, past the freight terminal's limit
  const handCrate = Math.max(0, ...CRATE_SIZES.filter((c) => hold.some((g) => crateCounts([[g.w, g.h, g.l]], [c])[c])))
  const why = crateLimit(hold, crates)
  // accepted sizes, or without a list the ones the grids can take
  const holdSizes = holdCrateSizes(hold, crates)
  // ore hold and fuel tanks are drawn beside the cargo hold
  const fuel = s.fuelPods?.each ? s.fuelPods : null
  const tankViews = [
    ore ? (
      <OreHold key="ore" scu={ore} pods={s.orePods ?? (pods.count || null)}>
        {pods.stock || pods.others.length ? (
          <p className="ore3d-pods">
            {pods.stock ? (
              <>
                {t('D’origine :')}{' '}
                <ItemLink href={`/mining/gear/${pods.stock.slug}`} name={pods.stock.name} menu={podMenu(pods.stock.slug, s.name)} className="ilink">
                  {pods.stock.name}
                </ItemLink>{' '}
                ({scuText(pods.stock.capacity)})
              </>
            ) : null}
            {pods.others.length ? (
              <>
                {pods.stock ? <br /> : null}
                {t('Se monte aussi (d’après les données du jeu, à vérifier en jeu) :')}{' '}
                {pods.others.map((p, i) => (
                  <span key={p.slug}>
                    {i ? ', ' : ''}
                    <ItemLink href={`/mining/gear/${p.slug}`} name={p.name} menu={podMenu(p.slug, s.name)} className="ilink">
                      {p.name}
                    </ItemLink>{' '}
                    ({scuText(p.capacity)})
                  </span>
                ))}
              </>
            ) : null}
          </p>
        ) : null}
      </OreHold>
    ) : null,
    fuel ? <OreHold key="fuel" kind="fuel" scu={fuel.count * fuel.each!} pods={fuel.count} model={fuel.name} /> : null,
  ].filter(Boolean)
  const whyNote = why ? (
    <p className={`hold-why${topCrate === 32 ? ' hold-why--ok' : ''}`}>
      <Icon name={topCrate === 32 ? 'i-check' : 'i-alert'} size={15} />
      {why}
    </p>
  ) : null
  // a single module that adds cargo grids (the Galaxy) gives one hold option per module, plus none
  const holdMods: HoldOption[] =
    modular && modular.slots.length === 1 && modular.modules.some((m) => m.hold)
      ? modular.modules
          .filter((m) => !m.planned)
          .map((m) => {
            const all = [...hold, ...(m.hold ?? [])]
            return {
              id: m.id,
              label: m.kind === 'empty' ? t('Sans module') : m.name,
              scu: all.reduce((a, g) => a + g.w * g.h * g.l * g.n, 0),
              hold: all,
              sizes: holdCrateSizes(all, crates),
            }
          })
      : []
  const modStart = modular?.presets.find((p) => p.id === modular.start)?.pick[modular.slots[0]?.id ?? '']
  const holdBest = holdMods.reduce<HoldOption | null>((a, o) => (!a || o.scu > a.scu ? o : a), null)
  const cargo3d = holdMods.length ? (
    <ModuleHold options={holdMods} start={modStart ?? holdMods[0].id}>
      {whyNote}
    </ModuleHold>
  ) : hold.length ? (
    <CargoHold hold={hold} sizes={holdSizes}>
      {whyNote}
    </CargoHold>
  ) : null
  return (
    <section className="panel block hold-panel" id="hold-panel">
      <h2>
        <Icon name="i-box" size={18} /> {t('Soute')}
      </h2>
      <div className="sstats">
        {s.cargo ? (
          <Stat
            icon="cargo"
            tone="amber"
            label={t('Capacité')}
            value={num(s.cargo)}
            unit="SCU"
            st={rank((x) => x.cargo)}
            verb={t('plus de soute que')}
            title={crossNote('cargo')}
            sub={holdBest && holdBest.scu > s.cargo ? t('{n} SCU avec le module {name}', { n: num(holdBest.scu), name: holdBest.label }) : undefined}
          />
        ) : null}
        {s.ore ? (
          <Stat icon="ore" tone="amber" label={t('Minerai')} value={num(s.ore)} unit="SCU" sub={t('soute à minerai, à part')} st={rank((x) => x.ore)} />
        ) : null}
        {fuel ? (
          <Stat
            icon="fuel"
            tone="amber"
            label={t('Carburant à revendre')}
            value={num(fuel.count * fuel.each!, 1)}
            unit="SCU"
            sub={t('{n} cuves, à part', { n: fuel.count })}
          />
        ) : null}
        {topCrate ? (
          <Stat
            icon="cargo"
            tone="amber"
            label={t('Plus grosse caisse')}
            value={topCrate}
            unit="SCU"
            sub={handCrate > topCrate ? t('au terminal · {n} SCU à la main', { n: handCrate }) : undefined}
          />
        ) : null}
        {hold.length ? (
          <Stat
            icon="dims"
            tone="amber"
            label={t('Grilles')}
            value={grids}
            sub={ext ? (ext === grids ? t('toutes à l’extérieur') : t('dont {n} à l’extérieur', { n: ext })) : t('à l’intérieur')}
          />
        ) : null}
      </div>
      {!hold.length && crates ? <CrateTable c={crates} /> : null}
      {tankViews.length && cargo3d ? (
        <div className="hold-split">
          {cargo3d}
          <div className="hold-side">{tankViews}</div>
        </div>
      ) : (
        (cargo3d ?? tankViews)
      )}
    </section>
  )
}
