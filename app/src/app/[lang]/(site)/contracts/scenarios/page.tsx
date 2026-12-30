import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { PAGE_IMAGES } from '@/lib/images/pages'
import Link from '@/components/link'
import { MissionCard } from '@/components/cards'
import { Linked } from '@/components/linked'
import { Pic } from '@/components/pic'
import { mission } from '@/lib/data'
import story from '@/lib/story/storylines.json'
import { nb } from '@/lib/ui'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import '@/styles/page-contrats-scenarios.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Scénarios Star Citizen : l’histoire de Recco Battaglia'),
  description: t('Les missions scénarisées de Star Citizen en français : chapitres, rangs à atteindre, commanditaires et récompenses, dans l’ordre.'),
  path: '/contracts/scenarios',
}))

const PORTRAIT = PAGE_IMAGES.reccoPortrait
const WIDE = PAGE_IMAGES.reccoWide

export default async function StoryPage() {
  await initLang()
  const s = story.storylines[0]
  const top = Math.max(...s.ranks.map((r) => r.points ?? 0))
  const others = story.otherStory.map((o) => mission(o.missionId)).filter((m): m is NonNullable<typeof m> => Boolean(m))

  return (
    <>
      <WidePage />
      <Link className="back" href="/contracts">
        ← {t('Contrats')}
      </Link>

      <section className="hero story-hero" style={{ minHeight: 380 }}>
        <div className="hero-bg">
          <Pic src={WIDE} alt="" icon="i-event" eager />
        </div>
        <div className="hero-body" style={{ maxWidth: 760 }}>
          <p className="eyebrow">{t('Scénario')} · Nyx</p>
          <h1>{s.giver}</h1>
          <div className="hero-meta">
            <span className="chip">{nb(s.chapters.length, 'chapitre')}</span>
            <span className="chip">{nb(s.repeatables.length, 'contrat répétable', 'contrats répétables')}</span>
            <span className="chip chip--amber">{t('3 vaisseaux Alliance à gagner')}</span>
          </div>
        </div>
      </section>

      <section className="panel story-where">
        <span className="story-where-pic">
          <Pic src={PORTRAIT} alt={s.giver} icon="i-event" width={64} />
        </span>
        <div>
          <p className="eyebrow">{t('Où la trouver')}</p>
          <p>{t(s.where)}</p>
        </div>
      </section>

      <Section title={t('Les rangs')}>
        <div className="rank-ladder">
          {s.ranks.map((r, i) => (
            <div key={r.name} className="rank-step" style={{ '--p': `${((r.points ?? 0) / top) * 100}%` }}>
              <span className="rank-n">{i + 1}</span>
              <b>{t(r.name.replace(/\s*\(.*\)$/, ''))}</b>
              <span className="rank-pts">
                {(r.points ?? 0).toLocaleString(intlLocale())} {t('pts')}
              </span>
              <span className="rank-bar">
                <i />
              </span>
              <p>{t(r.unlocks)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('Les chapitres, dans l’ordre')}>
        <ol className="story-chapters">
          {s.chapters.map((c) => (
            <li key={c.order} className="panel story-chapter">
              <span className="story-n">{c.order}</span>
              <div>
                <p className="eyebrow">{c.titleEn}</p>
                <h3 title={c.titleEn}>{c.missionId ? <Link href={`/contracts/${c.missionId}`}>{t(c.titleFr)}</Link> : t(c.titleFr)}</h3>
                <p className="story-req">
                  <b>{t('Pour la débloquer :')}</b> {t(c.requires)}
                </p>
                <p>
                  <Linked text={t(c.what)} />
                </p>
                <div className="story-cols">
                  <div>
                    <span>{t('Récompenses')}</span>
                    <p>
                      <Linked text={t(c.rewards)} />
                    </p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={t('Contrats pour monter en réputation')}>
        <div className="story-repeat">
          {s.repeatables.map((r) => (
            <Link key={r.missionId ?? r.titleEn} href={r.missionId ? `/contracts/${r.missionId}` : '/contracts'} className="panel story-rep">
              <span className="chip chip--violet">{t(r.rank)}</span>
              <b title={r.titleEn}>{t((r.missionId && mission(r.missionId)?.title) || r.titleEn)}</b>
              <span className="muted">{t(r.what)}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title={t('À savoir')}>
        <ul className="panel guide-list story-tips">
          {s.tips.map((tip) => (
            <li key={tip}>{t(tip)}</li>
          ))}
        </ul>
      </Section>

      {others.length ? (
        <Section title={t('Autres missions scénarisées')}>
          <div className="grid grid--wide">
            {others.slice(0, 24).map((m) => (
              <MissionCard key={m.id} m={m} />
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
