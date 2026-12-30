import { TelemetryCta } from '@/components/telemetry-cta'
import Link from '@/components/link'
import { GuideArt } from '@/components/guide-hero'
import { Pic } from '@/components/pic'
import { guides } from '@/lib/data'
import { GUIDES, type PlayGuide } from '@/lib/guides/content'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'
import '@/styles/cards.css'
import '@/styles/guide-hero.css'
import '@/styles/guide-plan.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Guides Star Citizen : métiers et lieux pas à pas'),
  description: t('Guides Star Citizen en français : minage, salvage et lieux clés expliqués pas à pas, avec l’équipement à emporter et ce que ça rapporte.'),
  path: '/guides',
}))

function GuideCard({ g }: { g: PlayGuide }) {
  return (
    <Link href={`/guides/${g.slug}`} className="card guide-card">
      <div className={g.render ? 'guide-card-pic guide-card-pic--render' : 'guide-card-pic'}>
        <Pic src={g.cover} alt="" icon="i-compass" width={320} />
        <span className="chip">{t(g.system)}</span>
      </div>
      <div className="guide-card-body">
        <p className="eyebrow">{t(g.kicker)}</p>
        <h3>{t(g.title)}</h3>
        <p className="muted">{t(g.summary)}</p>
        <div className="chips">
          {g.facts.slice(0, 2).map((f) => (
            <span key={f.label} className={`chip${f.tone ? ` chip--${f.tone}` : ''}`}>
              {t(f.value)}
            </span>
          ))}
        </div>
      </div>
    </Link>
  )
}

export default async function GuidesPage() {
  await initLang()
  const events = guides()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Pas à pas')} title={t('Guides')} />

      <Link href="/guides/shortcuts" className="panel keys-teaser">
        <span className="keys-teaser-keys" aria-hidden="true">
          {['Z', 'Q', 'S', 'D'].map((k) => (
            <kbd key={k}>{k}</kbd>
          ))}
        </span>
        <div>
          <b>{t('Raccourcis clavier animés')}</b>
          <span className="muted guided">{t('Survole une touche pour voir ce qu’elle fait, depuis l’extérieur du vaisseau ou le cockpit.')}</span>
        </div>
        <span className="link-more">{t('Ouvrir')} →</span>
      </Link>

      <Link href="/guides/alpha-5" className="panel keys-teaser a5-teaser">
        <span className="a5-teaser-v" aria-hidden="true">
          5.0
        </span>
        <div>
          <b>{t('Alpha 5.0 : tout ce qui arrive')}</b>
          <span className="muted guided">
            {t('Nyx I, Genesis, Starchitect, halls de guilde et tableaux de missions : l’état des tests et des datamines, chaque info avec sa source.')}
          </span>
        </div>
        <span className="link-more">{t('Ouvrir')} →</span>
      </Link>

      <TelemetryCta
        from="guides"
        compact
        title={t('La télémétrie : ton vaisseau en direct')}
        lead={t('Le guide pour allumer la télémétrie officielle du jeu, les étapes de l’app et chaque donnée expliquée.')}
      />

      <Section title={t('Métiers')}>
        <div className="grid grid--wide">
          {GUIDES.filter((g) => g.kind === 'activite').map((g) => (
            <GuideCard key={g.slug} g={g} />
          ))}
        </div>
      </Section>

      <Section title={t('Mécaniques de jeu')}>
        <div className="grid grid--wide">
          <Link href="/guides/emissions" className="card guide-card">
            <div className="guide-card-pic guide-card-pic--art" aria-hidden="true">
              <GuideArt art="emissions" />
            </div>
            <div className="guide-card-body">
              <p className="eyebrow">{t('Combat et furtivité')}</p>
              <h3>{t('Émissions et scan : voir sans être vu')}</h3>
              <p className="muted">{t('Les trois signatures, le radar en 3D, le ping, les missiles et les leurres, puis un quiz pour vérifier.')}</p>
              <div className="chips">
                <span className="chip chip--violet">{t('Radar 3D')}</span>
                <span className="chip">{t('Quiz')}</span>
              </div>
            </div>
          </Link>
          <Link href="/guides/armor" className="card guide-card">
            <div className="guide-card-pic guide-card-pic--art" aria-hidden="true">
              <GuideArt art="armor" />
            </div>
            <div className="guide-card-body">
              <p className="eyebrow">{t('Combat spatial')}</p>
              <h3>{t('Boucliers, blindage et déflexion')}</h3>
              <p className="muted">
                {t('Le seuil par projectile, énergie contre balistique, les points faibles et les boucliers, avec un labo arme contre cible.')}
              </p>
              <div className="chips">
                <span className="chip chip--amber">{t('Labo')}</span>
                <span className="chip">{t('Quiz')}</span>
              </div>
            </div>
          </Link>
          <Link href="/guides/pledges" className="card guide-card">
            <div className="guide-card-pic guide-card-pic--art" aria-hidden="true">
              <GuideArt art="pledges" />
            </div>
            <div className="guide-card-body">
              <p className="eyebrow">{t('Boutique RSI')}</p>
              <h3>{t('Pledge, Warbond et upgrades')}</h3>
              <p className="muted">{t('Le jargon de la boutique expliqué simplement : Warbond, CCU, fonte, crédit, avec un calculateur d’upgrade.')}</p>
              <div className="chips">
                <span className="chip chip--amber">{t('Débutant')}</span>
                <span className="chip">{t('Calculateur')}</span>
              </div>
            </div>
          </Link>
        </div>
      </Section>

      <Section title={t('Lieux importants')}>
        <div className="grid grid--wide">
          {GUIDES.filter((g) => g.kind === 'lieu').map((g) => (
            <GuideCard key={g.slug} g={g} />
          ))}
        </div>
      </Section>

      <Section title={t('Véhicules à débloquer')}>
        <div className="grid grid--wide">
          {GUIDES.filter((g) => g.kind === 'vehicule').map((g) => (
            <GuideCard key={g.slug} g={g} />
          ))}
        </div>
      </Section>

      {events.length ? (
        <Section title={t('Événements : paliers et récompenses')}>
          <div className="grid grid--wide">
            {events.map((e) => (
              <Link key={e.key} href={`/events/guide/${e.key}`} className="card guide-card">
                <div className="guide-card-pic">
                  <Pic src={e.image} alt="" icon="i-event" width={320} />
                </div>
                <div className="guide-card-body">
                  <p className="eyebrow">{t('Guide d’événement')}</p>
                  <h3>{e.name}</h3>
                  <p className="muted">{t(e.intro)}</p>
                </div>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
