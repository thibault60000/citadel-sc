import { t } from '@/i18n/runtime'

// component and armour prices come from occasional player reports, and one nobody confirmed for a month may have
// moved with a patch. Still shown, with a discreet warning (trade does it at 10 days)

const ITEM_PRICE_STALE_DAYS = 30
const DAY = 86400

// null when the source gave no date
export function priceAgeDays(seen: number | null | undefined, now = Date.now() / 1000): number | null {
  if (!seen || !Number.isFinite(seen)) return null
  return Math.max(0, Math.floor((now - seen) / DAY))
}

export const staleItemPrice = (seen: number | null | undefined, now?: number) => (priceAgeDays(seen, now) ?? 0) > ITEM_PRICE_STALE_DAYS

// hover text of an old price, null when recent or undated
export function itemPriceNote(seen: number | null | undefined, now?: number): string | null {
  const days = priceAgeDays(seen, now)
  if (days === null || days <= ITEM_PRICE_STALE_DAYS) return null
  return t('Prix relevé il y a {days} jours : à vérifier en jeu', { days })
}
