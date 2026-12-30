import { TelemetryCta } from '@/components/telemetry-cta'
import { PlayWizard } from '@/components/play-wizard'
import { playCatalog } from '@/lib/play/catalog'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

// the live event and the prices move, so rebuild every 3h like the events page
export const revalidate = 10800

export const generateMetadata = staticMeta(() => ({
  title: t('Ma session : quoi jouer ce soir sur Star Citizen, en quatre choix'),
  description: t(
    'Dis où tu es, combien de temps tu as et ce qui te tente : contrat conseillé, vaisseau à sortir ou à louer, version améliorée, équipement et déroulé minute par minute.',
  ),
  path: '/play',
}))

export default async function PlayPage() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Jouer')} title={t('Ma session')} />
      <PlayWizard cat={playCatalog()} />
      <TelemetryCta from="play" compact title={t('Pendant ta session, ton vaisseau en direct sur tes écrans')} />
    </>
  )
}
