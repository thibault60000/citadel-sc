import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { GearList } from './gear-list'

export const generateMetadata = staticMeta(() => ({
  title: t('Armures Star Citizen : sets, stats et où les trouver'),
  description: t('Toutes les armures de Star Citizen : sets complets, protection, prix en boutique, butin localisé et échanges Wikelo.'),
  path: '/gear',
}))

// weapons have their own page (old /gear?kind=weapon links redirect there, see next.config.ts)
export default async function ArmorPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  return <GearList kind="armor" sp={await searchParams} />
}
