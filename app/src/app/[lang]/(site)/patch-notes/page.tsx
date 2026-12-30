import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { gameBuilds } from '@/lib/data'
import { PATCHES, PATCH_ERAS, patchEra, patchId, versionAtLeast } from '@/lib/patches'
import { PatchRail } from '@/components/patch-rail'
import { PatchCards, type PatchView } from '@/components/patch-cards'
import { OFFICIAL, PATCH_DETAILS } from '@/lib/patch-details'
import { nb } from '@/lib/ui'
import { PageHead } from '@/components/page-head'
import '@/styles/patch-notes.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Patch notes SC : l’histoire des mises à jour, de l’alpha 2 à aujourd’hui'),
  description: t('Les grandes mises à jour de SC version après version, avec leur date de sortie en LIVE et l’essentiel de ce qu’elles ont apporté.'),
  path: '/patch-notes',
}))

export default async function PatchNotesPage() {
  await initLang()
  const fmt = new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const builds = gameBuilds()
  const live = builds?.current?.match(/^\d+(?:\.\d+)+/)?.[0] ?? null
  // a release written ahead shows up with the first LIVE build that reaches it, dated by that build
  const patches = PATCHES.filter((p) => !p.upcoming || (live && versionAtLeast(live, p.v))).map((p) => {
    const seen = builds?.since?.match(/^\d{4}-\d{2}-\d{2}/)?.[0]
    return p.upcoming && seen ? { ...p, date: seen } : p
  })
  const liveMajor = live?.split('.').slice(0, 2).join('.') ?? patches[0].v
  const eras = PATCH_ERAS.map((e) => ({
    id: e.id,
    label: t(e.label),
    items: patches
      .filter((p) => patchEra(p.v) === e.id)
      .map((p) => ({
        id: patchId(p.v),
        v: p.v,
        year: p.date.slice(0, 4),
        major: !!p.major,
        live: p.v === liveMajor,
      })),
  })).filter((e) => e.items.length)
  const views: PatchView[] = patches.map((p) => {
    const d = PATCH_DETAILS[p.v]
    const off = OFFICIAL[p.v]
    return {
      id: patchId(p.v),
      v: p.v,
      date: p.date,
      dateLabel: fmt.format(new Date(`${p.date}T12:00:00Z`)),
      name: p.name ?? null,
      head: t(p.head),
      points: p.points.map((x) => t(x)),
      more: (d?.more ?? []).map((x) => t(x)),
      subs: (d?.subs ?? []).map(([v, date, note]) => ({ v, date, dateLabel: fmt.format(new Date(`${date}T12:00:00Z`)), note: note ? t(note) : null })),
      major: !!p.major,
      live: p.v === liveMajor,
      wiki: `https://starcitizen.tools/Update:Star_Citizen_Alpha_${p.v}.0`,
      official: off ? `https://robertsspaceindustries.com/comm-link/Patch-Notes/${off[0]}-Star-Citizen-Alpha-${off[1]}` : null,
    }
  })
  // « n sous-versions », translated once per count used on the cards
  const subCount: string[] = []
  for (const v of views) if (v.subs.length && !subCount[v.subs.length]) subCount[v.subs.length] = nb(v.subs.length, 'sous-version', 'sous-versions')
  const labels = {
    jalon: t('Jalon'),
    live: t('LIVE'),
    detail: t('Voir le détail'),
    subCount,
    essentials: t('L’essentiel'),
    more: t('Pour aller plus loin'),
    subs: t('Sous-versions'),
    wiki: t('Notes complètes sur le wiki'),
    official: t('Notes officielles'),
    close: t('Fermer'),
    newer: t('Version plus récente'),
    older: t('Version plus ancienne'),
  }
  return (
    <>
      <PageHead eyebrow={t('Notes de version du jeu')} title={t('Patch notes')} />
      <div className="pn">
        <PatchRail eras={eras} label={t('Frise des versions')} />
        <PatchCards patches={views} labels={labels} />
      </div>
      <p className="muted pn-src">{t('Dates de sortie en LIVE et noms officiels d’après le wiki communautaire du jeu ; résumés rédigés par nos soins.')}</p>
    </>
  )
}
