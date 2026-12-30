'use client'

import { useMemo, useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { nb } from '@/lib/ui'
import { useHydrated } from '@/lib/local-store'
import { clearOwned, useOwned } from '@/lib/crafting/owned-store'
import type { CraftMaterial } from '@/lib/crafting/types'
import { BlueprintCard, type CardBlueprint } from './crafting'
import { ConfirmDialog } from './confirm-dialog'
import { Icon } from './icon'
import { Loader } from './loader'

// « Mes plans » tab with the plans ticked or imported, kept in this browser (src/lib/crafting/owned-store.ts)
// the server sends every plan of the filters
const PAGE = 48

export function MyBlueprints({
  items,
  materials,
  total,
  starter,
  filtered,
}: {
  items: CardBlueprint[]
  materials: CraftMaterial[]
  total: number
  starter: string[]
  filtered: boolean
}) {
  const t = useT()
  const ready = useHydrated()
  const s = useOwned()
  const [limit, setLimit] = useState(PAGE)
  const [sure, setSure] = useState(false)
  const mats = useMemo(() => new Map(materials.map((m) => [m.slug, m])), [materials])
  const have = useMemo(() => new Set([...s.owned, ...starter]), [s.owned, starter])
  const list = useMemo(() => items.filter((b) => have.has(b.slug)), [items, have])

  if (!ready)
    return (
      <div className="bpm-loading" aria-busy="true">
        <Loader size="lg" label={t('Ouverture de tes plans…')} />
      </div>
    )

  const share = total ? (have.size / total) * 100 : 0
  // a few plans out of 1600 are not 0 %
  const pct = share && share < 10 ? Math.round(share * 10) / 10 : Math.round(share)
  return (
    <div className="bpm">
      <section className="panel bpm-sum" aria-label={t('Ma collection')}>
        <div className="bpm-sum-head">
          <b>{nb(have.size, 'plan possédé', 'plans possédés')}</b>
          <span className="muted">
            {t('sur {n}', { n: total })} · {pct.toLocaleString(document.documentElement.lang || undefined)} %
          </span>
        </div>
        <div className="bpm-bar" style={{ '--r': pct / 100 }} aria-hidden="true" />
        {s.imported ? (
          <p className="muted">
            {t('Dernier import depuis le jeu : {date}', { date: new Date(s.imported).toLocaleDateString(document.documentElement.lang || undefined) })}
          </p>
        ) : null}
      </section>

      {list.length ? (
        <>
          {filtered ? <p className="muted">{nb(list.length, 'plan possédé parmi ces filtres', 'plans possédés parmi ces filtres')}</p> : null}
          <div className="grid bp-grid">
            {list.slice(0, limit).map((b) => (
              <BlueprintCard key={b.slug} b={b} materials={mats} />
            ))}
          </div>
          {list.length > limit ? (
            <button type="button" className="btn btn--ghost" onClick={() => setLimit(limit + PAGE * 2)}>
              {t('Afficher la suite')} ({list.length - limit})
            </button>
          ) : null}
        </>
      ) : (
        <div className="panel bpm-empty">
          <Icon name="i-bookmark" size={22} />
          <p>
            {filtered
              ? t('Aucun de tes plans ne correspond à ces filtres.')
              : t(
                  'Pas encore de plan ici. Coche « Je l’ai ? » sur les cartes de l’onglet « Tous les plans », ou importe-les depuis le jeu avec le bouton en haut de la page.',
                )}
          </p>
          <Link href="/crafting" className="btn btn--ghost">
            {t('Voir tous les plans')} →
          </Link>
        </div>
      )}

      {s.owned.length ? (
        <div className="bpm-foot">
          <button type="button" className="btn btn--ghost" onClick={() => setSure(true)}>
            <Icon name="i-trash" size={13} /> {t('Vider ma liste de plans')}
          </button>
        </div>
      ) : null}
      <ConfirmDialog
        open={sure}
        title={t('Vider ma liste de plans ?')}
        text={t('Tous les plans cochés ou importés seront retirés de ta liste. Tu pourras les importer de nouveau depuis le jeu.')}
        yes={t('Oui, tout retirer')}
        onYes={() => {
          clearOwned()
          setSure(false)
        }}
        onClose={() => setSure(false)}
      />
    </div>
  )
}
