// outside pages a sheet links to (pledge store, price trackers); every link carries the same UTM tags so visits show
// up as ours on their side
import { t } from '@/i18n/runtime'

export interface SourceLink {
  key: 'rsi' | 'erkul' | 'uex'
  label: string
  title: string
  href: string
}

const UTM = { utm_source: 'lacitadelle', utm_medium: 'referral', utm_campaign: 'fiche' }

function tag(url: string, content: string): string {
  const u = new URL(url)
  for (const [k, v] of Object.entries({ ...UTM, utm_content: content })) u.searchParams.set(k, v)
  return u.toString()
}

const rsi = (path: string, content: string): SourceLink => ({
  key: 'rsi',
  label: 'RSI',
  title: t('Fiche officielle du vaisseau'),
  href: tag(`https://robertsspaceindustries.com/en${path}`, content),
})

export const rsiLink = (pledgePath: string | null | undefined, content: string): SourceLink[] =>
  pledgePath ? [rsi(pledgePath.replace(/^\/en(?=\/)/, ''), content)] : []

// the calculator opens the ship with the game's class name (AEGS_Avenger_Stalker) and loads its stock loadout
export const erkulShipLink = (className: string, content: string): SourceLink => ({
  key: 'erkul',
  label: 'Erkul',
  title: t('Voir et simuler ce vaisseau'),
  href: tag(`https://www.erkul.games/ship/${encodeURIComponent(className)}`, content),
})

export const uexLink = (kind: 'items' | 'commodities', name: string, content: string, title: string): SourceLink => ({
  key: 'uex',
  label: 'UEX',
  title,
  href: tag(`https://uexcorp.space/${kind}?q=${encodeURIComponent(name.replace(/["'’]/g, '').trim())}`, content),
})

// a ship's page is its id in UEX's list of ships on sale
export const uexVehicleLink = (id: number, content: string): SourceLink => ({
  key: 'uex',
  label: 'UEX',
  title: t('Prix et lieux relevés par les joueurs'),
  href: tag(`https://uexcorp.space/vehicles/home/list/in_game_sell/id_vehicle_highlighted/${id}/`, content),
})

// goods have their own page, named like the good
export const uexCommodityLink = (slug: string, content: string): SourceLink => ({
  key: 'uex',
  label: 'UEX',
  title: t('Prix relevés par les joueurs'),
  href: tag(`https://uexcorp.space/commodities/info/name/${encodeURIComponent(slug)}/`, content),
})
