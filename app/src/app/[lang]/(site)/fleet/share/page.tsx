import type { Metadata } from 'next'
import Link from '@/components/link'
import { SharedFleetView, sharedView } from '@/components/fleet-shared'
import { Icon } from '@/components/icon'
import { fleetShips } from '@/lib/fleet/catalog'
import { decodeShare } from '@/lib/fleet/share'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { LANG_INFO, siteName } from '@/i18n/config'
import { nb } from '@/lib/ui'
import { WidePage } from '@/components/wide-switch'
import '@/styles/fleet-shared.css'

// the whole fleet is in `?d=`, read on the server so the link's preview names it
type Props = { searchParams: Promise<{ d?: string }> }

const read = async (sp: Props['searchParams']) => {
  const shared = decodeShare((await sp).d)
  return shared ? sharedView(shared, fleetShips({ concepts: true })) : null
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = await initLang()
  const v = await read(searchParams)
  const robots = { index: false, follow: false }
  if (!v) return { title: t('Flotte partagée'), robots }
  const title = `${v.owner ? t('La flotte de {owner}', { owner: v.owner }) : t('Une flotte Star Citizen')} · ${nb(v.count, 'vaisseau', 'vaisseaux')}`
  const description = `${v.lead.map((s) => s.name).join(', ')}${v.count > v.lead.length ? '…' : ''} — ${t('à voir sur {site}.', { site: siteName(lang) })}`
  const images = v.flagship?.image ? [{ url: v.flagship.image }] : undefined
  return {
    title,
    description,
    robots,
    openGraph: { title, description, siteName: siteName(lang), locale: LANG_INFO[lang].og, type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

export default async function SharedFleetRoute({ searchParams }: Props) {
  await initLang()
  const v = await read(searchParams)
  if (!v)
    return (
      <div className="panel fs-broken">
        <span className="flt-empty-icon">
          <Icon name="i-share" size={28} />
        </span>
        <div>
          <h1>{t('Ce lien de flotte ne s’ouvre pas')}</h1>
          <Link href="/fleet" className="btn">
            <Icon name="i-ship" size={15} /> {t('Voir ma flotte')}
          </Link>
        </div>
      </div>
    )
  return (
    <>
      <WidePage />
      <SharedFleetView v={v} />
    </>
  )
}
