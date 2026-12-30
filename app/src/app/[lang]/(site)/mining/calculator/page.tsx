import { DataBackup } from '@/components/data-backup'
import Link from '@/components/link'
import { MiningCalc } from '@/components/mining-calc'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { calcData } from '@/lib/mining/calc-data'
import { staticMeta } from '@/lib/static-meta'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Calculateur de minage Star Citizen : ça casse ?, raffinage, partage des gains'),
  description: t(
    'Ton laser casse-t-il ce rocher ? Quelle méthode de raffinage rapporte le plus ? Suis tes ordres de raffinage et partage les gains de l’équipage : le calculateur de minage en français.',
  ),
  path: '/mining/calculator',
}))

export default async function MiningCalcPage() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Économie · minage')} title={t('Calculateur de minage')}>
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Link className="chip" href="/guides/mining">
            {t('Guide du minage')}
          </Link>
          <Link className="chip" href="/guides/refinery">
            {t('Guide de la raffinerie')}
          </Link>
          <Link className="chip" href="/minerals">
            {t('Minerais')}
          </Link>
        </p>
      </PageHead>
      <MiningCalc data={calcData()} />
      <DataBackup groups={['mining']} what={t('tes ordres de raffinage et tes réglages de minage')} />
    </>
  )
}
