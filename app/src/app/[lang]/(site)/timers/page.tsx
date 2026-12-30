import { DataBackup } from '@/components/data-backup'
import { TimerBoard } from '@/components/timers'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Minuteurs Star Citizen : hangar exécutif en direct, imprimantes, laser Hathor'),
  description: t(
    'Le cycle du hangar exécutif de Pyro en direct, et des chronos à lancer pour les imprimantes de cartes, les cartes mères, la porte du coffre de Ruin Station, le laser Hathor, les contrats, la raffinerie et les réclamations.',
  ),
  path: '/timers',
}))

export default async function TimersPage() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Jouer · chronos')} title={t('Minuteurs')} />
      <TimerBoard />
      <DataBackup groups={['timers']} what={t('tes minuteurs et tes réglages')} />
    </>
  )
}
