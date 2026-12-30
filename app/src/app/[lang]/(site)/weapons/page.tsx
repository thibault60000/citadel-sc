import { GearList } from '@/app/[lang]/(site)/gear/gear-list'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'

export const generateMetadata = staticMeta(() => ({
  title: t('Armes Star Citizen : DPS, stats et où les trouver'),
  description: t(
    'Toutes les armes personnelles de Star Citizen : DPS, cadence, portée, prix en boutique, butin localisé, plans de fabrication et échanges Wikelo.',
  ),
  path: '/weapons',
}))

export default async function WeaponPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  return <GearList kind="weapon" sp={await searchParams} />
}
