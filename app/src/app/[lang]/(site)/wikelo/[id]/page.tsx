import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link, { MoreLink } from '@/components/link'
import { notFound } from 'next/navigation'
import { WikeloCard } from '@/components/cards'
import { Pic } from '@/components/pic'
import { OreGem } from '@/components/mining'
import { Chip, L } from '@/components/linked'
import { Obtain } from '@/components/obtain'
import { WhereToFind } from '@/components/where'
import { WikeloCount, WikeloTrackBox } from '@/components/wikelo-track-box'
import {
  CATEGORY_LABEL,
  obtainFor,
  baseShip,
  contractImage,
  item,
  itemName,
  rewardItem,
  rewardShip,
  shipImage,
  wikelo,
  wikeloContract,
  wikeloFrench,
  prose,
} from '@/lib/data'
import { wikeloContractHref, wikeloItemPage, placeHref } from '@/lib/links'
import { compact, initials, itemType, num, qty, wikeloRank } from '@/lib/ui'
import { CATEGORY_SLUG } from '@/lib/wikelo/types'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { shipUrlSlug } from '@/lib/ships/url'
import { gameName } from '@/lib/game-name'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const c = wikeloContract((await params).id)
  if (!c) return { title: 'Wikelo' }
  const reward = rewardShip(c)?.name ?? gameName(rewardItem(c)?.name ?? c.name, rewardItem(c)?.nameFr)
  const asks = c.orders.map((o) => `${o.quantity ?? ''} ${t(itemName(o.id, o.name))}`.trim()).join(', ')
  return pageMeta({
    title: t('{reward} : échange Wikelo, ce qu’il faut rapporter — Star Citizen', { reward }),
    description: t('Échange Wikelo pour obtenir {reward} dans Star Citizen. À rapporter : {asks}. Où trouver chaque objet et réputation requise.', {
      reward,
      asks,
    }),
    path: `/wikelo/${c.id}`,
    image: contractImage(c),
  })
}

export default async function WikeloContractPage({ params }: Props) {
  await initLang()
  const c = wikeloContract((await params).id)
  if (!c) notFound()
  const reward = rewardItem(c)
  const ship = rewardShip(c)
  const base = ship ? baseShip(ship.nameEn) : undefined
  const frText = wikeloFrench(c)
  const quote = prose(`wikelo:${c.id}`)
  const totalScu = c.orders.filter((o) => o.unit === 'SCU').reduce((s, o) => s + (o.quantity ?? 0), 0)
  const favors = c.orders.find((o) => o.id === 'wikelo-favor')?.quantity ?? 0
  const similar = wikelo()
    .contracts.filter((x) => x.category === c.category && x.id !== c.id)
    .slice(0, 3)
  const unlocks = wikelo().contracts.filter((x) => x.id !== c.id && x.requires.some((r) => r === c.name || r === c.id))

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          ['Wikelo', '/wikelo'],
          [t(CATEGORY_LABEL[c.category]), `/wikelo?cat=${CATEGORY_SLUG[c.category]}`],
          [t(frText?.title ?? c.name), `/wikelo/${c.id}`],
        ]}
      />
      <Link className="back" href={`/wikelo?cat=${CATEGORY_SLUG[c.category]}`}>
        ← Wikelo · {t(CATEGORY_LABEL[c.category])}
      </Link>
      <div className="detail">
        <div>
          <div className="showcase">
            <Pic src={contractImage(c)} alt={gameName(reward?.name ?? c.name, reward?.nameFr)} tone="amber" icon="i-ship" eager />
          </div>
          {quote ? (
            <blockquote className="quote" style={{ whiteSpace: 'pre-line' }}>
              {quote}
              <cite>— Wikelo</cite>
            </blockquote>
          ) : null}
        </div>
        <aside className="side">
          <div className="chips">
            <span className="chip chip--amber">{t(CATEGORY_LABEL[c.category])}</span>
            {c.reputationMin ? <span className="chip chip--violet">{t('Rang : {rank}', { rank: wikeloRank(c.reputationMin) })}</span> : null}
          </div>
          {/* several bundles: no single reward to name the page after */}
          <h1>{ship?.name ?? (c.alternatives?.length ? t(frText?.title ?? c.name) : gameName(reward?.name ?? c.name, reward?.nameFr))}</h1>
          <p className="lead keep" title={c.name}>
            {t('Contrat « {title} »', { title: t(frText?.title ?? c.name) })}
          </p>
          {c.source === 'game' ? (
            <p className="muted" style={{ fontSize: 13.5 }}>
              {t('Relevé dans les fichiers du jeu, pas encore sur le wiki : le rang de réputation demandé n’est pas connu.')}
            </p>
          ) : null}
          <div className="facts">
            <div className="fact">
              <span>{t('Objets')}</span>
              <b>{c.orders.length}</b>
            </div>
            {favors ? (
              <div className="fact">
                <span>{t('Faveurs')}</span>
                <b style={{ color: 'var(--amber-ink)' }}>{favors}</b>
              </div>
            ) : null}
            {totalScu ? (
              <div className="fact">
                <span>{t('Cargaison')}</span>
                <b>{num(totalScu, 2)} SCU</b>
              </div>
            ) : null}
            {c.reputationGain ? (
              <div className="fact">
                <span>{t('Réputation')}</span>
                <b>+{num(c.reputationGain)}</b>
              </div>
            ) : null}
          </div>
          {c.alternatives?.length ? (
            <div className="reward-sets">
              <span className="eyebrow">{t('Récompense : un seul de ces lots')}</span>
              <ol>
                {c.alternatives.map((set, i) => (
                  <li key={i}>
                    {set.map((r, j) => (
                      <span key={r.id + r.unit}>
                        {j ? ' + ' : ''}
                        <Link href={wikeloItemPage(item(r.id) ?? r)}>
                          {r.quantity && r.quantity > 1 ? `${r.quantity} × ` : ''}
                          {t(itemName(r.id, r.name))}
                        </Link>
                      </span>
                    ))}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          {(c.alternatives?.length ? [] : c.rewards).map((r) => {
            const it = item(r.id)
            // the ship it gives lends its picture when the item card has none
            const pic = it?.image ?? (ship && r.name === ship.nameEn ? shipImage(ship) : null)
            return (
              <Link key={r.id + r.unit} href={wikeloItemPage(item(r.id) ?? r)} className="reward-card">
                {pic ? (
                  <span className="reward-card-pic">
                    <Pic src={pic} alt="" width={92} />
                  </span>
                ) : (
                  <span className="ph" />
                )}
                <div>
                  <span className="eyebrow">{r.unit === 'blueprint' ? t('Plan de fabrication') : t('Récompense')}</span>
                  <b>
                    {r.unit !== 'blueprint' && r.quantity && r.quantity > 1 ? `${r.quantity} × ` : ''}
                    {r.name === ship?.nameEn ? ship.name : t(itemName(r.id, r.name))}
                  </b>
                  {it?.type ? <span className="muted">{itemType(it.type)}</span> : null}
                </div>
              </Link>
            )
          })}
          {ship ? (
            <div className="ship-stats" style={{ marginTop: 14 }}>
              <div>
                <span>DPS</span>
                <b>{compact(ship.dps.pilot)}</b>
              </div>
              <div>
                <span>{t('Bouclier')}</span>
                <b>{compact(ship.shield?.hp)}</b>
              </div>
              <div>
                <span>SCM</span>
                <b>{ship.speed?.scm ? num(ship.speed.scm) : '—'}</b>
              </div>
              <div>
                <span>{t('Cargo')}</span>
                <b>{ship.cargo ? num(ship.cargo) : '—'}</b>
              </div>
            </div>
          ) : null}
          {ship ? (
            <MoreLink href={`/ships/${shipUrlSlug(ship.slug)}`} style={{ display: 'inline-block', marginTop: 14 }}>
              {t('Fiche complète : armement, composants')}
            </MoreLink>
          ) : null}
          {base ? (
            <MoreLink
              href={`/compare?items=${[`ship:${base.slug}`, `ship:${ship!.slug}`].map(encodeURIComponent).join(',')}`}
              style={{ display: 'block', marginTop: 8 }}
            >
              {t('Comparer au {name} de base', { name: base.name })}
            </MoreLink>
          ) : null}
          <WikeloTrackBox
            id={c.id}
            orders={c.orders.map((o) => ({
              id: o.id,
              quantity: o.quantity,
              unit: o.unit,
            }))}
          />
          {c.requires.length ? (
            <p className="muted" style={{ marginTop: 16, fontSize: 14 }}>
              {t("Nécessite d'avoir terminé :")}{' '}
              {c.requires.map((r, i) => (
                <span key={r}>
                  {i ? ', ' : ''}
                  <L href={wikeloContractHref(r)}>{t(wikeloFrench({ ...c, name: r })?.title ?? r)}</L>
                </span>
              ))}
            </p>
          ) : null}
          {unlocks.length ? (
            <p className="muted" style={{ marginTop: 12, fontSize: 14 }}>
              {t('Débloque :')}{' '}
              {unlocks.map((x, i) => (
                <span key={x.id}>
                  {i ? ', ' : ''}
                  <L href={`/wikelo/${x.id}`}>{t(wikeloFrench(x)?.title ?? x.name)}</L>
                </span>
              ))}
            </p>
          ) : null}
        </aside>
      </div>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow eyebrow--amber">{t('La liste de Wikelo')}</p>
            <h2>{t('À rapporter')}</h2>
            <div className="chips" style={{ marginTop: 10 }}>
              {['Dasi', 'Selo', 'Kinga'].map((n) => (
                <Chip key={n} href={placeHref(`Wikelo Emporium ${n} Station`)}>
                  {n} Station
                </Chip>
              ))}
            </div>
          </div>
        </div>
        <div className="ingredients">
          {c.orders.map((o) => {
            const it = item(o.id)
            return (
              <article key={o.id} className="ingredient">
                <Link href={wikeloItemPage(item(o.id) ?? o)} className="ingredient-img" aria-label={t(itemName(o.id, o.name))}>
                  {it?.image ? (
                    <Pic src={it.image} alt="" tone="amber" width={64} />
                  ) : obtainFor(o.name).ore ? (
                    <OreGem rarity={obtainFor(o.name).ore!.rarity} size={64} />
                  ) : (
                    <b>{initials(o.name)}</b>
                  )}
                </Link>
                <div style={{ minWidth: 0 }}>
                  <span className="ingredient-qty">{qty(o.quantity, o.unit)}</span>
                  <h3>
                    <Link href={wikeloItemPage(item(o.id) ?? o)}>{t(itemName(o.id, o.name))}</Link>
                  </h3>
                  {it && prose(`item:${it.id}`) ? null : null}
                  <WikeloCount id={o.id} need={Math.max(1, o.quantity ?? 1)} name={t(itemName(o.id, o.name))} />

                  <Obtain name={o.name} />
                  {it ? <WhereToFind it={it} compact /> : null}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {similar.length ? (
        <Section title={t('Autres échanges')}>
          <div className="grid">
            {similar.map((x) => (
              <WikeloCard key={x.id} c={x} />
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
