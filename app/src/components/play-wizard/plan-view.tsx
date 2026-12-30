'use client'

import Link, { MoreLink } from '@/components/link'
import { CLASS_LABEL, fmt, PART_LABEL, type SessionPlan } from '@/lib/play/engine'
import type { PlayActivity, Start } from '@/lib/play/types'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { Pic } from '../pic'
import { Select } from '../select'
import { duration } from './time'

const SOURCE = { owned: 'Ton vaisseau', rent: 'Location', buy: 'Achat' }

export function PlanView({
  plan,
  activity,
  start,
  onShip,
  onHangar,
}: {
  plan: SessionPlan
  activity: PlayActivity
  start: Start
  onShip: (s: string) => void
  onHangar: () => void
}) {
  const t = useT()
  const ev = activity.event
  const played = new Set(plan.runs.map((r) => r.mission.id))
  // contracts the plan does not play, best first, as alternatives
  const others = plan.ranked.filter((m) => !played.has(m.id)).slice(0, 3)
  const best = plan.loop
  const loopPlayed = Boolean(best && plan.steps.some((s) => s.kind === 'run' && s.href === best.href && s.label.endsWith(best.label)))
  const loops = plan.loops.filter((l) => !(loopPlayed && l === best)).slice(0, 3)
  const upgradeCost = plan.upgrades.reduce((s, u) => s + u.cost, 0)
  const loadout = activity.mode === 'loadout'
  const figures = [
    { label: t('Durée'), value: duration(Math.min(plan.used, plan.budget)) },
    plan.gain ? { label: t('Gain estimé'), value: `+${fmt(plan.gain)}`, good: true } : null,
    ev ? { label: t('Points {activity}', { activity: t(activity.label) }), value: `${fmt(plan.points)} / ${fmt(ev.cap)}` } : null,
    ev ? { label: t('Paliers atteints'), value: `${plan.tiers} / ${ev.tiers.length}` } : null,
    { label: t('Mise de départ'), value: plan.cost ? fmt(plan.cost) : '0' },
  ].filter((f): f is { label: string; value: string; good?: boolean } => Boolean(f))
  const onSite = activity.steps.length + activity.tips.length + activity.extras.length

  const upgradeList = (
    <ul className="ss-rows">
      {plan.upgrades.map((u, i) => (
        <li key={i}>
          <span className="ss-row-kicker">
            {t(PART_LABEL[u.type])} S{u.stock.size}
            {u.stock.count > 1 ? ` ×${u.stock.count}` : ''}
          </span>
          <span>
            <s>
              {u.stock.name} {u.stock.grade ?? ''}
            </s>{' '}
            → <b>{u.part.name}</b> {u.part.grade} <small>{t(CLASS_LABEL[u.part.cls])}</small>
          </span>
          <span className="ss-row-meta">
            {u.near ? u.near.point.href ? <Link href={u.near.point.href}>{u.near.point.name}</Link> : u.near.point.name : '—'} · {fmt(u.cost)} aUEC
          </span>
        </li>
      ))}
    </ul>
  )

  return (
    <section className="ss-plan">
      <header className="ss-plan-head">
        <p className="eyebrow">{t('Ton plan')}</p>
        <h2 tabIndex={-1}>{t('{activity} depuis {start}', { activity: t(activity.label), start: start.label })}</h2>
        <dl className="ss-figs">
          {figures.map((f) => (
            <div key={f.label} className={f.good ? 'is-good' : ''}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        {plan.warnings.length ? (
          <ul className="ss-warn">
            {plan.warnings.map((w) => (
              <li key={w}>
                <Icon name="i-alert" size={15} />
                {t(w)}
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      <div className="ss-cols">
        <div className="ss-main">
          <section className="ss-block">
            <h3>{t('Déroulé')}</h3>
            <ol className="ss-timeline">
              {plan.steps.map((s, i) => (
                <li key={i} className={`is-${s.kind}`}>
                  <span className="ss-min">{duration(s.minutes)}</span>
                  <div>
                    {s.href ? <Link href={s.href}>{t(s.label)}</Link> : <b>{t(s.label)}</b>}
                    {s.detail ? <small>{t(s.detail)}</small> : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {others.length ? (
            <section className="ss-block">
              <h3>{plan.runs.length ? t('Autres contrats') : t('Contrats conseillés')}</h3>
              <ul className="ss-rows">
                {others.map((m) => (
                  <li key={m.id}>
                    <Link href={m.href}>
                      <b title={m.titleEn}>{t(m.title)}</b>
                    </Link>
                    <span className="ss-row-meta">
                      {[
                        duration(m.minutes),
                        m.points ? t('{n} pts', { n: fmt(m.points) }) : null,
                        m.reward ? `${fmt(m.reward)} aUEC` : null,
                        m.scu ? `${m.scu} SCU` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    {m.badge || m.required || m.split ? (
                      <span className="ss-labs">
                        {m.badge ? <em>{t(m.badge)}</em> : null}
                        {m.required ? <em className="is-warn">{t('débloqué à {n} pts', { n: fmt(m.required) })}</em> : null}
                        {m.split ? <em className="is-warn">{t('points divisés en groupe')}</em> : null}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {loops.length ? (
            <section className="ss-block">
              <h3>{loopPlayed ? t('Autres boucles') : t('Boucles conseillées')}</h3>
              <ul className="ss-rows">
                {loops.map((l) => (
                  <li key={l.label}>
                    {l.href ? (
                      <Link href={l.href}>
                        <b>{t(l.label)}</b>
                      </Link>
                    ) : (
                      <b>{t(l.label)}</b>
                    )}
                    <span className="ss-row-meta">
                      {t('{d} la boucle, retour compris', { d: duration(l.again) })} · +{fmt(l.reward)} aUEC · {t('mise {n}', { n: fmt(l.cost) })}
                    </span>
                    {l.trips < 10 ? (
                      <span className="ss-labs">
                        <em className="is-warn">{t('{n} avant rupture', { n: nb(l.trips, 'aller') })}</em>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
              <MoreLink href="/routes">{t('Toutes les routes autour de toi')}</MoreLink>
            </section>
          ) : null}

          {onSite ? (
            <details className="ss-block ss-fold">
              <summary>
                <h3>{t('Sur place')}</h3>
                <small>{t('marche à suivre et astuces')}</small>
                <Icon name="i-chevron" size={12} className="ss-caret" />
              </summary>
              {activity.steps.length ? (
                <ol className="ss-how">
                  {activity.steps.map((s) => (
                    <li key={s}>{t(s)}</li>
                  ))}
                </ol>
              ) : null}
              {activity.tips.length ? (
                <ul className="ss-tips">
                  {activity.tips.map((x) => (
                    <li key={x}>{t(x)}</li>
                  ))}
                </ul>
              ) : null}
              {activity.extras.length ? (
                <>
                  <h4>{t('Idées sur place')}</h4>
                  <ul className="ss-rows">
                    {activity.extras.map((x) => (
                      <li key={x.title}>
                        {x.href ? (
                          <Link href={x.href}>
                            <b>{t(x.title)}</b>
                          </Link>
                        ) : (
                          <b>{t(x.title)}</b>
                        )}
                        <small>{t(x.text)}</small>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {activity.links.length ? (
                <p className="ss-links">
                  {activity.links.map((l) => (
                    <MoreLink key={l.href} href={l.href}>
                      {t(l.label)}
                    </MoreLink>
                  ))}
                </p>
              ) : null}
            </details>
          ) : null}
        </div>

        <aside className="ss-side">
          <section className="ss-block ss-ship">
            <h3>{t('Vaisseau')}</h3>
            {plan.ship ? (
              <>
                <span className="ss-ship-pic">
                  <Pic key={plan.ship.ship.slug} src={plan.ship.ship.image} alt="" icon="i-ship" eager />
                  <em className={`ss-source is-${plan.ship.source}`}>{t(SOURCE[plan.ship.source])}</em>
                </span>
                <Link href={plan.ship.ship.href} className="ss-ship-name">
                  {plan.ship.ship.name}
                </Link>
                <span className="ss-row-meta">
                  {[
                    plan.ship.ship.cargo ? `${plan.ship.ship.cargo} SCU` : null,
                    plan.ship.ship.crew > 1 ? t('équipage {n}', { n: plan.ship.ship.crew }) : t('solo'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {plan.ship.near ? (
                  <p className="ss-ship-where">
                    {plan.ship.source === 'rent' ? t('Au comptoir de location de') : t('En vente à')}{' '}
                    {plan.ship.near.point.href ? <Link href={plan.ship.near.point.href}>{plan.ship.near.point.name}</Link> : plan.ship.near.point.name} :{' '}
                    <b>
                      {fmt(plan.ship.near.spot.price)} aUEC{plan.ship.source === 'rent' ? ` / ${t('jour')}` : ''}
                    </b>
                  </p>
                ) : null}
                {plan.ships.length > 1 ? (
                  <Select
                    size="sm"
                    prefix={t('Autre vaisseau')}
                    value={plan.ship.ship.slug}
                    onChange={onShip}
                    options={plan.ships.slice(0, 10).map((o) => ({
                      value: o.ship.slug,
                      label: o.ship.name,
                      hint: o.source === 'owned' ? t('à toi') : o.near ? `${o.source === 'rent' ? t('loc.') : t('achat')} ${o.near.point.name}` : undefined,
                    }))}
                  />
                ) : null}
              </>
            ) : (
              <p className="muted">{t('Aucun vaisseau trouvé.')}</p>
            )}
            {plan.ship?.source !== 'owned' ? (
              <button type="button" className="ss-link" onClick={onHangar}>
                {t('Tu as ton propre vaisseau ? Ajoute-le à ton hangar')}
              </button>
            ) : null}
          </section>

          {plan.upgrades.length ? (
            loadout ? (
              <section className="ss-block">
                <h3>{t('Les améliorations')}</h3>
                {upgradeList}
              </section>
            ) : (
              <details className="ss-block ss-fold">
                <summary>
                  <h3>{t('Stock ou amélioré')}</h3>
                  <small>
                    {nb(plan.upgrades.length, 'achat')} · {fmt(upgradeCost)} aUEC
                  </small>
                  <Icon name="i-chevron" size={12} className="ss-caret" />
                </summary>
                {plan.ship?.source === 'rent' ? (
                  <p className="ss-note">{t('En location, garde le vaisseau stock : ces achats valent pour quand il sera à toi.')}</p>
                ) : null}
                {upgradeList}
              </details>
            )
          ) : plan.ship ? (
            <section className="ss-block">
              <h3>{loadout ? t('Les améliorations') : t('Stock ou amélioré')}</h3>
              <p className="muted">{t('Rien de mieux en boutique pour ce rôle : le vaisseau stock fait l’affaire.')}</p>
            </section>
          ) : null}

          {plan.kit.length ? (
            <section className="ss-block">
              <h3>{activity.buyKit ? t('Équipement à prendre') : t('Pour aller plus loin')}</h3>
              <ul className="ss-rows">
                {plan.kit.map(({ item, near }) => (
                  <li key={item.name}>
                    {item.href ? (
                      <Link href={item.href}>
                        <b>{item.name}</b>
                      </Link>
                    ) : (
                      <b>{item.name}</b>
                    )}
                    <small>{t(item.what)}</small>
                    {near ? (
                      <span className="ss-row-meta">
                        {near.point.name} · {fmt(near.spot.price)} aUEC
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>

      <p className="ss-fine">
        {t('Durées estimées à la louche (même lune, même planète, autre planète, saut de système), prix indicatifs : ils bougent dans la journée.')}
      </p>
    </section>
  )
}
