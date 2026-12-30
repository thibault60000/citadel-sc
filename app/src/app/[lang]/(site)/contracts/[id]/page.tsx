import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link, { MoreLink } from '@/components/link'
import { notFound } from 'next/navigation'
import { MissionCard, MissionTags } from '@/components/cards'
import { Icon } from '@/components/icon'
import { Chip, L } from '@/components/linked'
import { liveEvents, mission, missions, ships } from '@/lib/data'
import { blueprintHref, eventHref, goodsHref, itemHref, placeHref, shipHref } from '@/lib/links'
import { difficultyLabel, faction, minutes, nb, num, pay, plural, uec } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { TimerStart } from '@/components/timers'
import story from '@/lib/story/storylines.json'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { BOARDS, BoardOffers } from '@/components/contract-boards'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const m = mission((await params).id)
  if (!m) return { title: t('Contrat') }
  const reward = m.rewardMax ? ` ${t('Jusqu’à {reward} aUEC.', { reward: uec(m.rewardMin, m.rewardMax) })}` : ''
  return pageMeta({
    title: `${t(m.title)} : ${t('contrat {type}', { type: t(m.typeLabel).toLowerCase() })} — Star Citizen`,
    description: `${t(m.typeLabel)}${m.contractor ? ` ${t('pour {contractor}', { contractor: t(m.contractor) })}` : ''}${m.systems.length ? ` ${t('dans {systems}', { systems: m.systems.join(', ') })}` : ''}.${reward}`,
    path: `/contracts/${m.id}`,
  })
}

// story line contracts (chapters, repeatables, side stories)
const STORY_IDS = new Set<string>([
  ...story.storylines.flatMap((x) => [...x.chapters.map((c) => c.missionId), ...x.repeatables.map((r) => r.missionId)]),
  ...story.otherStory.map((o) => o.missionId),
])

const byContractor = (name: string) => `/contracts?by=${encodeURIComponent(name)}`

function Fact({ label, value, tone }: { label: string; value: string | null; tone?: string }) {
  if (!value) return null
  return (
    <div className="fact">
      <span>{label}</span>
      <b style={{ color: tone, fontSize: value.length > 9 ? 17 : undefined }}>{value}</b>
    </div>
  )
}

// a chip that `link` finds no page for stays plain text
function Chips({ items, tone = '', link }: { items: (string | { label: string; name: string })[]; tone?: string; link?: (name: string) => string | null }) {
  return (
    <div className="chips">
      {items.map((x) => {
        const { label, name } = typeof x === 'string' ? { label: t(x), name: x } : x
        return (
          <Chip key={label} href={link?.(name)} tone={tone}>
            {label}
          </Chip>
        )
      })}
    </div>
  )
}

// biggest models first, so a bounty's capital ship leads its fighter waves
function bigFirst(names: string[]): string[] {
  const size = new Map(ships().flatMap((s) => [[s.nameEn, s.size ?? 0] as const, [s.name, s.size ?? 0] as const]))
  return [...names].sort((a, b) => (size.get(b) ?? 0) - (size.get(a) ?? 0))
}

// a wave contract can bring fifty models; the rest wait behind a fold
const SHOWN = 20
function EnemyShips({ names }: { names: string[] }) {
  if (names.length <= SHOWN + 4) return <Chips items={names} tone="chip--red" link={shipHref} />
  return (
    <>
      <Chips items={names.slice(0, SHOWN)} tone="chip--red" link={shipHref} />
      <details className="chips-more">
        <summary>{t('{n} autres modèles', { n: names.length - SHOWN })}</summary>
        <Chips items={names.slice(SHOWN)} tone="chip--red" link={shipHref} />
      </details>
    </>
  )
}

export default async function ContractPage({ params }: Props) {
  await initLang()
  const m = mission((await params).id)
  if (!m) notFound()
  const related = missions()
    .missions.filter((x) => x.id !== m.id && !x.retired && m.contractor && x.contractor === m.contractor)
    .slice(0, 3)
  const enemies = m.enemies
  const asleep = Boolean(m.event && !liveEvents().has(m.event))
  // a single system tells apart places that share a name (the gateways)
  const sys = m.systems.length === 1 ? m.systems[0] : null
  const eventPage = m.event ? eventHref(m.event) : null
  const access = [
    m.standing ? t('Rang {standing}', { standing: t(m.standing) }) : null,
    m.requiredContracts
      ? t('{n} chez ce commanditaire', {
          n: nb(m.requiredContracts, 'contrat réussi', 'contrats réussis'),
        })
      : null,
    m.crimeStatMax != null ? (m.crimeStatMax === 0 ? t('Casier vierge') : t('Casier judiciaire ≤ {n}', { n: m.crimeStatMax })) : null,
    m.onceOnly ? t('Une seule fois') : null,
  ].filter((x): x is string => Boolean(x))

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          [t('Contrats'), '/contracts'],
          [t(m.title), `/contracts/${m.id}`],
        ]}
      />
      <Link className="back" href={m.event ? (eventPage && eventPage !== '/events' ? eventPage : `/events#${encodeURIComponent(m.event)}`) : '/contracts'}>
        ← {t(m.event) ?? t('Contrats')}
      </Link>

      <header className="mission-head">
        <MissionTags m={m} />
        <h1 title={m.titleEn}>{t(m.title)}</h1>
        <p className="muted">
          {m.contractor ? (
            <>
              <L href={byContractor(m.contractor)}>
                <b style={{ color: 'var(--ink)' }}>{t(m.contractor)}</b>
              </L>{' '}
              ·{' '}
            </>
          ) : null}
          {t(m.typeLabel)}
          {m.event ? (
            <>
              {' '}
              · {t('événement')} <L href={eventHref(m.event)}>{t(m.event)}</L>
            </>
          ) : null}
          {m.board ? (
            <>
              {' '}
              · <L href={`/contracts?board=${m.board}`}>{BOARDS[m.board].name}</L>
            </>
          ) : null}
          {m.illegal ? (
            <span className="chip chip--red" style={{ marginLeft: 10 }}>
              {t('Illégal')}
            </span>
          ) : null}
        </p>
      </header>

      {asleep ? (
        <p className="panel note-asleep">
          {t('Contrat de l’événement')} <b>{t(m.event)}</b>
          {t(', qui n’est pas en cours : il ne s’affiche pas dans le jeu en dehors de l’événement.')}
        </p>
      ) : null}

      {m.retired ? (
        <p className="panel note-asleep">{t('Contrat retiré : ses fichiers sont encore dans le jeu, mais la 5.0 l’y indique comme non proposé.')}</p>
      ) : null}

      <section className="panel summary">
        <p className="eyebrow">{t('En bref')}</p>
        <div className="facts">
          <Fact label={t('Paie')} value={pay(m)} tone={m.rewardMin != null ? 'var(--green)' : undefined} />
          <Fact label={t('Réputation')} value={m.reputation ? `+${num(m.reputation)}` : null} />
          <Fact label={t('Difficulté')} value={difficultyLabel(m.difficulty)} />
          <Fact label={t('Durée estimée')} value={minutes(m.minutes)} />
          <Fact
            label={t('Ennemis')}
            value={
              enemies ? `${enemies.min === enemies.max ? enemies.max : `${enemies.min}–${enemies.max}`} ${plural(enemies.max, 'vaisseau', 'vaisseaux')}` : null
            }
            tone="var(--red)"
          />
          <Fact label={t('Mise de départ')} value={m.buyIn ? `${uec(m.buyIn)} aUEC` : null} />
          <Fact label={t('Joueurs')} value={m.maxPlayers ? t("jusqu'à {n}", { n: m.maxPlayers }) : m.shareable ? t('Partageable') : null} />
          <Fact label={t('Recharge')} value={m.cooldownMin ? minutes(m.cooldownMin) : null} />
        </div>
        {m.cooldownMin ? (
          <div className="where-row" style={{ marginTop: 14 }}>
            <span>{t('Recharge')}</span>
            <TimerStart id="contract" label={t(m.title)} s={m.cooldownMin * 60} />
          </div>
        ) : null}
        {access.length ? (
          <div className="where-row" style={{ marginTop: 14 }}>
            <span>{t('Accès')}</span>
            <Chips items={access} tone="chip--violet" />
          </div>
        ) : null}
      </section>

      <div className="detail-cols">
        <BoardOffers m={m} />
        {enemies ? (
          <section className="panel block" id="enemies">
            <h2>
              <Icon name="i-target" size={18} /> {t('Ce que tu affrontes')}
            </h2>
            <p className="muted">
              {faction(enemies.faction)} ·{' '}
              {enemies.min === enemies.max
                ? enemies.max
                : t('{min} à {max}', {
                    min: enemies.min,
                    max: enemies.max,
                  })}{' '}
              {plural(enemies.max, 'vaisseau', 'vaisseaux')}, {t('renforts compris. Modèles possibles :')}
            </p>
            <EnemyShips names={bigFirst(enemies.ships)} />
            {m.allies ? (
              <>
                <p className="muted" style={{ marginTop: 14 }}>
                  {t('À protéger ou à rejoindre : {ships}', {
                    ships: nb(m.allies.max, 'vaisseau', 'vaisseaux'),
                  })}
                </p>
                <Chips items={m.allies.ships.slice(0, 8)} tone="chip--cyan" link={shipHref} />
              </>
            ) : null}
          </section>
        ) : null}

        {m.items.length || m.blueprints.length ? (
          <section className="panel block" id="rewards">
            <h2>
              <Icon name="i-box" size={18} /> {t('Ce que tu gagnes en plus')}
            </h2>
            {m.items.length ? (
              <Chips
                items={m.items.map((i) => ({
                  label: `${i.amount > 1 ? `${i.amount}× ` : ''}${t(i.name)}`,
                  name: i.name,
                }))}
                tone="chip--amber"
                link={itemHref}
              />
            ) : null}
            {m.blueprints.length ? (
              <>
                <p className="muted" style={{ margin: '12px 0 8px' }}>
                  {t('Plans de fabrication possibles (un tiré au sort) :')}
                </p>
                <Chips items={m.blueprints} tone="chip--violet" link={(b) => blueprintHref(b) ?? itemHref(b)} />
              </>
            ) : null}
          </section>
        ) : null}

        {m.haul.length && !m.offers ? (
          <section className="panel block" id="cargo">
            <h2>
              <Icon name="i-box" size={18} /> {t('À transporter')}
            </h2>
            <Chips
              items={m.haul.map((h) => ({
                label: `${h.min ? `${h.max && h.max !== h.min ? `${h.min}–${h.max}` : h.min} SCU · ` : ''}${t(h.name)}`,
                name: h.name,
              }))}
              link={goodsHref}
            />
          </section>
        ) : null}

        <section className="panel block" id="where">
          <h2>
            <Icon name="i-compass" size={18} /> {t('Où')}
          </h2>
          <div className="where">
            {m.systems.length ? (
              <div className="where-row">
                <span>{t('Systèmes')}</span>
                <Chips items={m.systems} tone="chip--cyan" link={(x) => `/contracts?system=${encodeURIComponent(x)}`} />
              </div>
            ) : null}
            {m.regions.length ? (
              <div className="where-row">
                <span>{t('Régions')}</span>
                <Chips items={m.regions.map((r) => t('Région {r}', { r }))} />
              </div>
            ) : null}
            {m.places.length ? (
              <div className="where-row">
                <span>{t('Départ')}</span>
                <Chips items={m.places} link={(p) => placeHref(p, sys)} />
              </div>
            ) : null}
            {m.destinations.length ? (
              <div className="where-row">
                <span>{t('Destination')}</span>
                <Chips items={m.destinations} link={(p) => placeHref(p, sys)} />
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {STORY_IDS.has(m.id) ? (
        <p className="section">
          <MoreLink href="/contracts/scenarios">{t('Ce contrat fait partie d’un scénario')}</MoreLink>
        </p>
      ) : null}

      {related.length ? (
        <Section
          id="more"
          title={t('Autres contrats de {contractor}', {
            contractor: t(m.contractor),
          })}
          aside={<MoreLink href={byContractor(m.contractor!)}>{t('Tous les contrats')}</MoreLink>}
        >
          <div className="grid grid--wide">
            {related.map((r) => (
              <MissionCard key={r.id} m={r} />
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
