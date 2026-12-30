import { staticMeta } from '@/lib/static-meta'
import Link, { MoreLink } from '@/components/link'
import { Pic } from '@/components/pic'
import { HANGAR_SHIPS, KEYCARDS, ZONES } from '@/lib/contested/zones'
import { ship } from '@/lib/data'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'
import '@/styles/page-zones-contestees.css'
import { shipUrlSlug } from '@/lib/ships/url'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import '@/styles/cards.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Zones contestées Star Citizen : plans 3D, portes et butin'),
  description: t('Les zones contestées de Pyro dans Star Citizen en français : plans 3D, portes et cartes d’accès, itinéraires et butin, zone par zone.'),
  path: '/contested-zones',
}))

export default async function ContestedPage() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={<>Pyro · {t('JcJcE')}</>} title={t('Zones contestées')} />

      <section className="cz-route" aria-label={t('Ordre conseillé')}>
        {ZONES.map((z, i) => (
          <Link key={z.slug} href={`/contested-zones/${z.slug}`} className="cz-step">
            <span className="cz-step-n">{i + 1}</span>
            <b>{t(z.name)}</b>
            <span className="muted">{t(z.kicker)}</span>
            <span className="cz-boards">
              {z.boards.length ? (
                z.boards.length === 7 ? (
                  <em>7 / 7</em>
                ) : (
                  z.boards.map((b) => <i key={b}>{b}</i>)
                )
              ) : (
                <i className="cz-card cz-card--red" title={t('Carte rouge')} />
              )}
            </span>
          </Link>
        ))}
      </section>

      <Section title={t('Les zones, en 3D')} aside={<MoreLink href="/guides/contested-zones">{t('Guide complet')}</MoreLink>}>
        <div className="grid grid--wide">
          {ZONES.map((z) => (
            <Link key={z.slug} href={`/contested-zones/${z.slug}`} className="card guide-card">
              <div className="guide-card-pic">
                <Pic src={z.cover} alt="" icon="i-target" width={320} />
                <span className="chip">{z.boards.length ? t('Cartes mères {list}', { list: z.boards.join(', ') }) : t('Cartes rouges')}</span>
              </div>
              <div className="guide-card-body">
                <p className="eyebrow">{t(z.kicker)}</p>
                <h3>{t(z.name)}</h3>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t('Clés et cartes')}>
        <div className="cz-keys">
          {KEYCARDS.map((k) => (
            <div key={k.name} className="panel cz-key" style={{ '--key': k.color }}>
              <span className="cz-key-card" />
              <div>
                <b>{t(k.name)}</b>
                <p>
                  <span>{t('Où :')}</span> {t(k.from)}
                </p>
                <p>
                  <span>{t('Ouvre :')}</span> {t(k.opens)}
                </p>
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          {t('Les imprimantes de cartes ont une recharge de 30 minutes. Une porte à fusible se referme seule au bout de 30 à 60 secondes.')}
        </p>
      </Section>

      <Section title={t('Ce qu’il y a au bout')}>
        <div className="grid">
          {HANGAR_SHIPS.map((h) => {
            const s = ship(h.slug)
            const base = ship(h.base)
            return (
              <Link key={h.slug} href={`/ships/${shipUrlSlug(s ? h.slug : h.base)}`} className="card guide-card">
                <div className="guide-card-pic">
                  <Pic src={h.image ?? s?.images[0] ?? base?.images[0]} alt="" icon="i-ship" width={320} />
                </div>
                <div className="guide-card-body">
                  <p className="eyebrow">{t('Hangar exécutif')}</p>
                  <h3 style={{ fontSize: 18 }}>{h.name}</h3>
                </div>
              </Link>
            )
          })}
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          {t('Un seul vaisseau par ouverture, pour un seul joueur, plus des composants de grade A et des armes rares dans le hangar.')}
        </p>
      </Section>
    </>
  )
}
