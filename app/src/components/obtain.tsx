import Link from '@/components/link'
import { gearByName, harvestFor, obtainFor } from '@/lib/data'
import { placeHref } from '@/lib/links'
import { METHOD_LABEL, num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { L } from './linked'
import { spotShare } from './mining'

// false when Obtain would render nothing
export function hasObtain(name: string): boolean {
  const { ore, commodity } = obtainFor(name)
  return Boolean(ore || commodity?.buy[0] || (commodity && harvestFor(commodity.slug).length) || gearByName(name))
}

// one line per way to get it (mine, harvest, buy)
export function Obtain({ name }: { name: string }) {
  const { ore, commodity } = obtainFor(name)
  const harvest = commodity ? harvestFor(commodity.slug) : []
  const buy = commodity?.buy[0]
  const g = gearByName(name)
  if (!ore && !buy && !harvest.length && !g) return null
  return (
    <div className="obtain">
      <span className="obtain-title">{t("Comment l'obtenir")}</span>
      {ore
        ? ore.methods.map((m) => {
            const best = ore.spots.filter((s) => s.method === m).slice(0, 3)
            return (
              <span key={m}>
                ⛏ <b>{t('Minage {method}', { method: t(METHOD_LABEL[m]).toLowerCase() })}</b> :{' '}
                {best.map((s, i) => (
                  <span key={s.location}>
                    {i ? ', ' : ''}
                    <L href={placeHref(s.location, s.system)}>{t(s.location)}</L> ({spotShare(s)})
                  </span>
                ))}{' '}
                · <Link href={`/minerals/${ore.slug}`}>{t('où miner')}</Link>
              </span>
            )
          })
        : null}
      {harvest.length ? (
        <span>
          🌿 <b>{t('Récolte')}</b> :{' '}
          {[...new Map(harvest.flatMap((h) => h.locations.map((l) => [l.location, l] as const))).values()].slice(0, 4).map((l, i) => (
            <span key={l.location}>
              {i ? ', ' : ''}
              <L href={placeHref(l.location, l.system)}>{t(l.location)}</L>
            </span>
          ))}
        </span>
      ) : null}
      {g && (g.loot || g.lootable) ? (
        <span>
          🎯 <b>{t('Loot')}</b> : {g.loot ? t(g.loot) : t('caisses et ennemis')} · <Link href={`/gear/${g.slug}`}>{t('fiche équipement')}</Link>
        </span>
      ) : null}
      {g && g.shops[0] ? (
        <span>
          🛒 <b>{t('Boutique')}</b> : <L href={placeHref(g.shops[0].place, g.shops[0].system)}>{g.shops[0].place}</L> ({g.shops[0].system}){' '}
          {t('à {price} aUEC', { price: num(g.shops[0].price) })}
          {g.loot || g.lootable ? null : (
            <>
              {' '}
              · <Link href={`/gear/${g.slug}`}>{t('fiche équipement')}</Link>
            </>
          )}
        </span>
      ) : null}
      {g && !g.loot && !g.lootable && !g.shops.length ? (
        <span>
          <Link href={`/gear/${g.slug}`}>{t('Fiche équipement')}</Link>
        </span>
      ) : null}
      {buy && commodity ? (
        <span>
          🛒 <b>{t('Achat')}</b> : <L href={placeHref(buy.place, buy.system)}>{buy.place}</L> ({buy.system}) {t('à {price} aUEC', { price: num(buy.price) })} ·{' '}
          <Link href={`/trade/${commodity.slug}`}>{t('tous les prix')}</Link>
        </span>
      ) : null}
    </div>
  )
}
