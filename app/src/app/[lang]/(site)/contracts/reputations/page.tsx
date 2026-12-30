import { Upcoming5 } from '@/components/alpha5'
import Link, { MoreLink } from '@/components/link'
import { Pic } from '@/components/pic'
import { Icon } from '@/components/icon'
import { liveEvents, missions, reputations, reputationsFr } from '@/lib/data'
import type { Faction, ReputationsFr, Standing } from '@/lib/reputations/types'
import { nb, num, pageLink } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'
import '@/styles/page-contrats-reputations.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Toutes les réputations de SC : factions, rangs et paliers'),
  description: t(
    'Les factions de SC qui ont une réputation : leur histoire, leurs rangs, la réputation à atteindre pour chaque palier et les contrats qu’elles donnent.',
  ),
  path: '/contracts/reputations',
}))

const KINDS: Record<string, { label: string; chip: string }> = {
  legal: { label: 'Légales', chip: 'chip--green' },
  illegal: { label: 'Illégales', chip: 'chip--red' },
}
const kindOf = (f: Faction) => (f.lawful ? 'legal' : 'illegal')

// emblem for a faction without a picture, two letters at most
const initials = (name: string) =>
  name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w && !/^(of|for|and|the)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

// ranks below 0 sit outside the ladder (hostile, not eligible)
const climb = (f: Pick<Faction, 'standings'>) => f.standings.filter((s) => s.min >= 0)
const outside = (f: Pick<Faction, 'standings'>) => f.standings.filter((s) => s.min < 0)

function rankName(fr: ReputationsFr, s: Standing, n: number): string {
  if (!s.name) return t('Niveau {n}', { n })
  return t(fr.ranks[s.name] ?? s.name)
}

function Steps({ f, fr }: { f: Pick<Faction, 'standings' | 'ceiling'>; fr: ReputationsFr }) {
  const steps = climb(f)
  const top = Math.max(1, ...steps.map((s) => s.min))
  const aside = outside(f)
  return (
    <>
      <ol className="rep-steps">
        {steps.map((s, i) => (
          <li key={s.key} style={{ '--w': `${Math.max(4, Math.round(Math.sqrt(s.min / top) * 100))}%` }}>
            <span className="rep-step-n">{i + 1}</span>
            <span className="rep-step-name">{rankName(fr, s, i + 1)}</span>
            <span className="rep-step-pts">{s.min === 0 ? t('départ') : t('{n} pts', { n: num(s.min) })}</span>
            <i className="rep-step-bar" aria-hidden="true" />
          </li>
        ))}
      </ol>
      {aside.length ? (
        <p className="rep-aside">
          {t('Hors échelle')} :{' '}
          {aside
            .map((s) => (s.min <= -1000 ? t(fr.ranks[s.name ?? ''] ?? s.name ?? '') : `${t(fr.ranks[s.name ?? ''] ?? s.name ?? '')} (${t('sous 0')})`))
            .join(' · ')}
        </p>
      ) : null}
    </>
  )
}

export default async function ReputationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  const sp = await searchParams
  const { factions, version } = reputations()
  const fr = reputationsFr()

  const kind = sp.type && KINDS[sp.type] ? sp.type : undefined
  const scopes = [...new Set(factions.map((f) => f.scope))]
  const scope = sp.scope && scopes.includes(sp.scope) ? sp.scope : undefined
  const shown = factions.filter((f) => (!kind || kindOf(f) === kind) && (!scope || f.scope === scope))
  const href = pageLink('/contracts/reputations', { type: kind, scope })

  // counted as the contracts page does (off-season events left out)
  const live = liveEvents()
  const given = new Map<string, number>()
  for (const m of missions().missions) {
    if (!m.contractor || m.retired || (m.event && !live.has(m.event))) continue
    given.set(m.contractor, (given.get(m.contractor) ?? 0) + 1)
    if (m.guild) given.set(m.guild, (given.get(m.guild) ?? 0) + 1)
  }

  return (
    <>
      <WidePage />
      <Link className="back" href="/contracts">
        ← {t('Contrats')}
      </Link>

      <PageHead eyebrow={t('Réputations')} title={t('Toutes les réputations')}>
        <div className="hero-meta" style={{ marginTop: 14 }}>
          <span className="chip">{nb(factions.length, 'faction')}</span>
          <span className="chip">{nb(scopes.length, 'échelle de rangs', 'échelles de rangs')}</span>
          <span className="chip">{t('Données du jeu, version {v}', { v: version.split('-')[0] })}</span>
        </div>
      </PageHead>

      <Upcoming5 spot="reputations" />

      {/* folded by default so the faction cards come first */}
      <details className="section rep-fold" style={{ marginTop: 28 }}>
        <summary className="section-head">
          <div>
            <h2>{t('Les échelles de rangs')}</h2>
            <p>{t('Beaucoup de factions partagent la même échelle : les paliers et les points à atteindre sont alors les mêmes.')}</p>
          </div>
        </summary>
        <div className="rep-ladders">
          {scopes.map((sc) => {
            const members = factions.filter((f) => f.scope === sc)
            const first = members[0]
            const info = fr.scopes[sc]
            return (
              <article key={sc} className="panel rep-ladder">
                <p className="eyebrow">{nb(climb(first).length, 'palier')}</p>
                <h3>{t(info?.title ?? sc)}</h3>
                {info && t(info.title) !== info.en ? <p className="rep-orig">{info.en}</p> : null}
                {info ? <p className="muted">{t(info.text)}</p> : null}
                <Steps f={first} fr={fr} />
                <p className="rep-members">
                  <b>{t('Factions')} :</b>{' '}
                  {members.map((m, i) => (
                    <span key={m.id}>
                      {i ? ', ' : ''}
                      <Link href={href({ scope: sc }) + `#${m.slug}`}>{m.name}</Link>
                    </span>
                  ))}
                </p>
              </article>
            )
          })}
        </div>
      </details>

      <Section title={t('Les factions')} intro={t('Leur histoire, leur siège et leurs rangs, tels que le jeu les décrit.')}>
        <div className="rep-filters">
          <div className="chips" role="group" aria-label={t('Légalité')}>
            <Link className={`chip${kind ? '' : ' chip--cyan'}`} href={href({ type: undefined })}>
              {t('Toutes')}
            </Link>
            {Object.entries(KINDS).map(([k, v]) => (
              <Link key={k} className={`chip${kind === k ? ` ${v.chip}` : ''}`} href={href({ type: kind === k ? undefined : k })}>
                {t(v.label)}
              </Link>
            ))}
          </div>
          <div className="chips" role="group" aria-label={t('Échelle de rangs')}>
            {scopes.map((sc) => (
              <Link key={sc} className={`chip${scope === sc ? ' chip--violet' : ''}`} href={href({ scope: scope === sc ? undefined : sc })}>
                {t(fr.scopes[sc]?.title ?? sc)}
              </Link>
            ))}
          </div>
        </div>

        {shown.length ? (
          <div className="rep-grid">
            {shown.map((f) => {
              const x = fr.factions[f.name]
              const k = kindOf(f)
              // the French name when the game has one, the English one under it unless the site is in English
              const title = x?.name ? t(x.name) : f.name
              const n = given.get(f.name) ?? 0
              const facts: [string, string | null | undefined][] = [
                [t('Siège'), x?.hq],
                [t('Fondée en'), x?.founded ?? f.founded],
                [t('Direction'), x?.leader],
                [t('Domaine'), x?.focus],
                [t('Zone'), x?.area],
              ]
              return (
                <article key={f.id} id={f.slug} className="panel rep-card">
                  <header className="rep-card-head">
                    <span className={`rep-logo${f.image ? '' : ` rep-mono rep-mono--${k}`}`}>
                      {f.image ? <Pic src={f.image} alt={f.name} icon="i-hex" width={72} /> : <b aria-hidden="true">{initials(f.name)}</b>}
                    </span>
                    <div>
                      <h3>{title}</h3>
                      {title !== f.name ? <p className="rep-orig">{f.name}</p> : null}
                      <div className="chips">
                        <span className={`chip ${KINDS[k].chip}`}>{k === 'legal' ? t('Légale') : t('Illégale')}</span>
                        <span className="chip">{nb(climb(f).length, 'palier')}</span>
                      </div>
                    </div>
                  </header>
                  {x?.focus ? (
                    <p className="rep-focus">
                      <Icon name="i-compass" size={14} /> {t(x.focus)}
                    </p>
                  ) : null}
                  {x?.lore ? <p className="rep-lore">{t(x.lore)}</p> : null}
                  <details className="rep-more">
                    <summary>{t('Voir les rangs et les infos')}</summary>
                    <Steps f={f} fr={fr} />
                    <dl className="rep-facts">
                      {facts
                        .filter((e): e is [string, string] => Boolean(e[1]))
                        .map(([label, value]) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>{t(value)}</dd>
                          </div>
                        ))}
                    </dl>
                  </details>
                  <footer className="rep-card-foot">
                    <span className="muted">{t(fr.scopes[f.scope]?.title ?? f.scope)}</span>
                    {n ? (
                      <MoreLink href={`/contracts?${f.scope === 'Guild' ? 'guild' : 'by'}=${encodeURIComponent(f.name)}`}>
                        {nb(n, 'contrat', 'contrats')}
                      </MoreLink>
                    ) : null}
                  </footer>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="muted">{t('Aucune faction ne correspond à ce filtre.')}</p>
        )}
      </Section>

      <p className="muted rep-credit">
        {t('Sources : données extraites du jeu, publiées par la communauté du wiki de SC. Les textes sont traduits et résumés par nos soins.')}
      </p>
    </>
  )
}
