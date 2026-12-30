import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import Link from '@/components/link'
import { NyxGlobe } from '@/components/nyx-globe'
import { PageHead } from '@/components/page-head'
import { WidePage } from '@/components/wide-switch'
import { mining, nyxMap, starmap } from '@/lib/data'
import { gameName } from '@/lib/game-name'
import { RESOURCES } from '@/lib/nyx1/map'

export const generateMetadata = staticMeta(() => ({
  title: t('Carte des biomes et ressources de Nyx I'),
  description: t(
    'Le globe interactif de Nyx I : marais, forêts, déserts, et où trouver Sunset Berries, Pouchweed, Gatala Fungi, Heart of the Woods et chaque minerai.',
  ),
  path: '/map/nyx-i/biomes',
}))

const bare = (name: string) => name.replace(/\s*\([^)]*\)$/, '')

export default async function NyxBiomesPage() {
  await initLang()
  const ores = new Map(mining().ores.map((o) => [o.slug, o]))
  const names = Object.fromEntries(
    RESOURCES.flatMap((r) => {
      const o = ores.get(r.id)
      return o ? [[r.id, bare(gameName(o.nameEn, o.name))]] : []
    }),
  )
  const map = nyxMap()
  const hubs = new Set(map.places.filter((p) => p.kind === 'hub').map((p) => p.name))
  const hrefs = Object.fromEntries(
    starmap()
      .places.filter((p) => p.system === 'Nyx' && hubs.has(p.name))
      .map((p) => [p.name, `/map/${p.slug}`]),
  )
  return (
    <>
      <WidePage />
      <Link className="back" href="/map/nyx-i">
        ← Nyx I
      </Link>
      <PageHead eyebrow={t('Carte de Nyx I')} title={t('Nyx I : biomes et ressources')}>
        <p>{t('Choisis une ressource : les endroits où elle peut apparaître s’allument sur la planète.')}</p>
      </PageHead>
      <NyxGlobe map={map} names={names} hrefs={hrefs} />
      <section className="nyxg-about">
        <p className="muted">
          {t(
            'Zones calculées à partir des fichiers du jeu en 5.0 : altitude, température, pluie, type de sol et conditions de pousse de chaque plante. Elles disent où une ressource peut apparaître, pas où elle se trouve à coup sûr. Précision : environ 3 km.',
          )}
        </p>
        <p className="muted">
          {t(
            'Pas encore placés : Amioshi Plague, Bluemoon Fungus, Pingala Seeds et Lumborb Pod. Le jeu les annonce sur Nyx I, mais ses cartes ne disent pas où.',
          )}
        </p>
      </section>
    </>
  )
}
