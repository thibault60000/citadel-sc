import { GameVersion } from '@/components/game-version'
import { DataBackup } from '@/components/data-backup'
import { CompareEmpty, ComparePanel } from '@/components/compare-panel'
import { compareFamilies, familyRefs, parseKeys, suggestions } from '@/lib/compare/build'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Comparateur'),
  description: t(
    'Vaisseaux, armes, armures, composants et matériel de minage côte à côte : toutes les stats, les forces par catégorie et un verdict selon ton usage.',
  ),
  path: '/compare',
}))

type Props = { searchParams: Promise<{ items?: string }> }

export default async function ComparePage({ searchParams }: Props) {
  await initLang()
  const items = parseKeys((await searchParams).items)
  const first = items[0]
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Comparateur')} title={first ? t('{family} côte à côte', { family: t(first.familyLabel) }) : t('Comparer')}>
        {first ? <GameVersion /> : null}
      </PageHead>
      {first ? (
        <ComparePanel items={items} suggestions={suggestions(items)} catalogue={familyRefs(first)} families={compareFamilies()} />
      ) : (
        <CompareEmpty families={compareFamilies()} />
      )}
      <DataBackup groups={['compare']} what={t('ta sélection du comparateur')} />
    </>
  )
}
