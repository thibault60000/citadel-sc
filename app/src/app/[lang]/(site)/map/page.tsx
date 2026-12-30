import { Upcoming5 } from '@/components/alpha5'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { StarMap } from '@/components/star-map'
import { prose, starmap } from '@/lib/data'
import { lite } from '@/lib/starmap/needs'
import { WidePage } from '@/components/wide-switch'
import { MoreLink } from '@/components/link'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Carte stellaire Star Citizen : Stanton, Pyro et Nyx'),
  description: t(
    'La carte de Star Citizen en français : où sortir ou acheter un vaisseau, s’équiper, habiter, raffiner ou miner, système par système, planète par planète.',
  ),
  path: '/map',
}))

export default async function CartePage() {
  await initLang()
  const { systems, bodies, places } = starmap()
  return (
    <>
      <WidePage />
      <PageHead eyebrow="Stanton · Pyro · Nyx" title={t('Carte stellaire')}>
        <p>
          <MoreLink href="/map/nyx-i/biomes">{t('Nyx I : le globe des biomes et ressources')}</MoreLink>
        </p>
      </PageHead>
      <Upcoming5 spot="map" />
      <StarMap
        systems={systems.map((s) => ({ ...s, description: t(prose(`system:${s.name}`)) }))}
        bodies={bodies.map(({ aliases: _, ...b }) => ({
          ...b,
          description: b.kind === 'moon' ? null : t(prose(`body:${b.slug}`)),
          // the map shows which ores, not how they are mined
          ores: b.ores.map(({ methods: _m, ...o }) => ({ ...o, methods: [] })),
        }))}
        places={places.map(lite)}
      />
    </>
  )
}
