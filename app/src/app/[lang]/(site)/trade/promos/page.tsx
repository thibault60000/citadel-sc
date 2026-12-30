import Link from '@/components/link'
import { PromoBoard } from '@/components/promo-board'
import { promos, shipImage, ships } from '@/lib/data'
import { promoShip } from '@/lib/promos/match'
import { statusOf } from '@/lib/promos/track'
import { promoView } from '@/lib/promos/board'
import { staticMeta } from '@/lib/static-meta'
import { num } from '@/lib/ui'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'
import '@/styles/page-promos.css'

export const revalidate = 10800

export const generateMetadata = staticMeta(() => ({
  title: t('Promotions de vaisseaux Star Citizen : Warbond, upgrades, packs, skins'),
  description: t(
    'Les promotions en cours de la boutique RSI : vaisseaux, upgrades, packs, peintures et équipement, Warbond ou non, avec le prix, l’économie et la durée de chaque offre.',
  ),
  path: '/trade/promos',
}))

const day = (iso: string) => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))

export default async function PromosPage() {
  await initLang()
  const now = new Date()
  const file = promos()
  const list = ships()
  const live = file.promos.filter((p) => statusOf(p) === 'live')
  // an upgrade shows the ship it leads to; a pack, a paint or gear shows the store's picture
  const cards = live.map((p) => {
    const ship = promoShip(p, list)
    return promoView(p, ship ? { slug: ship.slug, image: shipImage(ship) } : null, now)
  })

  return (
    <>
      <WidePage />
      <Link className="back" href="/guides/pledges">
        ← {t('Pledge, Warbond et upgrades')}
      </Link>
      <PageHead eyebrow={t('Boutique RSI · en direct')} title={t('Promotions en cours')} />

      <p className="promo-summary">
        <span className="is-live">
          <b>{num(live.length)}</b> {t('En cours')}
        </span>
        <span className="is-wb">
          <b>{num(live.filter((p) => p.warbond).length)}</b> {t('Dont Warbond')}
        </span>
        {file.updatedAt ? (
          <span>
            {t('Dernier relevé')} <b>{day(file.updatedAt)}</b>
          </span>
        ) : null}
      </p>

      {cards.length ? <PromoBoard promos={cards} /> : <p className="muted">{t('Aucune promotion en cours pour le moment.')}</p>}

      <p className="muted promo-foot">
        {t('Prix et remises relevés dans la boutique RSI : à vérifier avant achat, la boutique fait foi.')}{' '}
        <Link href="/guides/pledges">{t('Comprendre Warbond et upgrades')} →</Link>
      </p>
    </>
  )
}
