import type { ReactNode } from 'react'
import Link from '@/components/link'
import { ModuleBay } from '@/components/module-bay'
import { ModuleHangar, type HangarCard } from '@/components/module-hangar'
import { ModuleKits, ModuleNote } from '@/components/module-note'
import { Pic } from '@/components/pic'
import { modularArt, ship, shipImage } from '@/lib/data'
import { MODULAR } from '@/lib/ships/modular-ships'
import { MODULAR_NOTES, type ModularNote } from '@/lib/ships/modular-notes'
import { shipUrlSlug } from '@/lib/ships/url'
import { nb } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { msg, t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'
import '@/styles/ship-modules.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Modules de vaisseau Star Citizen : Retaliator, Apollo, Aurora Mk II, Galaxy, Endeavor'),
  description: t(
    'Tous les vaisseaux modulaires de SC, en jeu, en boutique ou annoncés : Retaliator, Apollo, Aurora Mk II, Galaxy, Endeavor, Carrack, Caterpillar… Ce que fait chaque module, son prix et les changements de la 4.10.3.',
  ),
  path: '/ships/modules',
}))

function Ships({ slugs }: { slugs: string[] }) {
  const list = slugs.map((slug) => ship(slug)).filter((s) => s != null)
  if (!list.length) return null
  return (
    <div className="mods-ships">
      {list.map((s) => (
        <Link key={s.slug} href={`/ships/${shipUrlSlug(s.slug)}`} className="mods-ship">
          <span className="mods-ship-pic">
            <Pic src={shipImage(s) ?? null} alt="" icon="i-ship" width={160} />
          </span>
          {s.name}
        </Link>
      ))}
    </div>
  )
}

// stage of a ship that is not playable, in a word for its card
const STAGE: Record<ModularNote['stage'], string> = { concept: msg('En concept'), partial: msg('Partiel'), announced: msg('Annoncé') }

// "Aegis Retaliator" -> "Retaliator", the card shows the maker apart
const bare = (name: string) => name.replace(/^\S+\s+/, '')

export default async function ModulesPage() {
  await initLang()
  const cards: HangarCard[] = []
  const panels: Record<string, ReactNode> = {}
  // the hangar's order: playable, then sold or in production, then announced or partial
  for (const m of [...MODULAR].sort((a, b) => Number(b.status === 'ingame') - Number(a.status === 'ingame'))) {
    const art = modularArt(m.slugs, m.hull)
    const live = m.status === 'ingame'
    cards.push({
      id: m.id,
      name: bare(m.name),
      maker: m.maker,
      picture: art.angled ?? art.photo,
      cover: !art.angled,
      live,
      meta: live ? nb(m.modules.length, 'module', 'modules') : t('En production'),
      patch: m.leak ? '4.10.3' : undefined,
    })
    panels[m.id] = (
      <>
        <ModuleBay id={m.id} plan={art.plan} photo={art.photo} />
        <Ships slugs={m.slugs} />
      </>
    )
  }
  const rank = (n: ModularNote) => ['concept', 'partial', 'announced'].indexOf(n.stage)
  for (const n of [...MODULAR_NOTES].sort((a, b) => rank(a) - rank(b))) {
    const art = modularArt(n.slugs, n.hull)
    cards.push({ id: n.id, name: bare(n.name), maker: n.maker, picture: art.angled ?? art.photo, cover: !art.angled, live: false, meta: t(STAGE[n.stage]) })
    panels[n.id] = (
      <>
        <ModuleNote id={n.id} picture={art.angled ?? art.photo} cover={!art.angled} />
        <Ships slugs={n.slugs} />
      </>
    )
  }
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Vaisseaux · Équipement')} title={t('Modules de vaisseau')} />

      <ModuleHangar cards={cards} panels={panels} />

      <section className="mods-kits" aria-labelledby="mods-kits">
        <h2 id="mods-kits" className="mods-h">
          {t('Kits d’armement')}
        </h2>
        <p className="mods-sub">{t('Pas une baie à remplir, mais la même idée : un équipement qui change le rôle du vaisseau.')}</p>
        <ModuleKits />
      </section>

      <p className="mods-foot">
        {t(
          'Chiffres relevés sur le wiki communautaire, les pages de RSI et le Logbook ; les modules annoncés ou pas encore jouables sont grisés. Les prix peuvent changer.',
        )}
      </p>
      <p className="mods-foot">
        {t(
          'Prix en jeu : relevés des boutiques via UEX et le wiki, version 4.10.2 (octobre 2026). « Boutique RSI (pledge) » : l’achat en dollars sur le site de RSI, souvent en stock limité. « Inclus » : monté d’origine, rien à payer.',
        )}
      </p>
    </>
  )
}
