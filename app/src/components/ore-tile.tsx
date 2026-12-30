import Link from '@/components/link'
import type { Ore } from '@/lib/mining/types'
import { RARITY_ORE, num } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// the game's material code on a plate in its rarity tone (like the commodity tiles, globals.css),
// then resistance (grey) and best sale price (green)
export function OreTile({ o, code, price }: { o: Ore; code: string; price: number | null }) {
  const r = RARITY_ORE[o.rarity]
  const res = Math.round(o.resistance * 100)
  const name = t(o.name)
  return (
    <Link
      href={`/minerals/${o.slug}`}
      className="commo-tile"
      style={{ '--tint': `var(--${r?.token ?? 'ink-3'})` }}
      title={`${name} · ${t(r?.label ?? o.rarity)} · ${t('Résistance')} ${res} % · ${t('Vente')} ${price != null ? num(price) : '—'}`}
    >
      <span className="sr-only">{name}</span>
      <b className="commo-tile-code" aria-hidden="true">
        {code}
      </b>
      <span className="commo-tile-prices" aria-hidden="true">
        <span>{res} %</span>
        <span className="is-sell">{price != null ? num(price) : '—'}</span>
      </span>
    </Link>
  )
}
