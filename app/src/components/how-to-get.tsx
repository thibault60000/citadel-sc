import Link, { MoreLink } from '@/components/link'
import { miningGear, ship } from '@/lib/data'
import { placeHref, placeRef, shortGear } from '@/lib/links'
import { ORE_NOTES } from '@/lib/mining/notes'
import { obtainPlan, shownPower, type Setup, type VehicleFit } from '@/lib/mining/obtain'
import type { Ore } from '@/lib/mining/types'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { Icon } from './icon'
import { L } from './linked'
import { spotShare } from './mining'
import { Pic } from './pic'
import '@/styles/how-to-get.css'
import { shipUrlSlug } from '@/lib/ships/url'

const VERDICT: Record<VehicleFit['verdict'], { label: string; tone: string; mark: string }> = {
  ok: { label: 'Suffit', tone: 'green', mark: '✓' },
  hard: { label: 'Possible, avec réglages', tone: 'amber', mark: '!' },
  no: { label: 'Ne peut pas', tone: 'red', mark: '✕' },
}

// from the raw rock value to what is left once the setup is fitted
function Meter({ label, from, to, max, fmt }: { label: string; from: number; to: number; max: number; fmt: (n: number) => string }) {
  const w = (n: number) => `${Math.min(100, Math.max(2, (n / max) * 100))}%`
  const better = to < from
  return (
    <div className="htg-meter">
      <span className="htg-meter-label">{label}</span>
      <span className="htg-meter-bar">
        <i className="htg-meter-from" style={{ width: w(from) }} />
        <i className={`htg-meter-to${better ? '' : ' is-worse'}`} style={{ width: w(to) }} />
      </span>
      <span className="htg-meter-val">
        <s>{fmt(from)}</s> → <b>{fmt(to)}</b>
      </span>
    </div>
  )
}

const kit = (slug: string) => `/mining/gear/${slug}`

function SetupCard({ s, ore }: { s: Setup; ore: Ore }) {
  const shop = s.laser.shops.slice().sort((a, b) => a.price - b.price)[0]
  const where = shop ? placeRef(shop.name, shop.system) : null
  return (
    <div className="htg-setup panel">
      <p className="eyebrow">{t(s.label)}</p>
      <p className="muted htg-setup-hint">{t(s.hint)}</p>
      <ul className="htg-parts">
        <li>
          <span className="htg-part-kind">{t('Tête')}</span>
          <b>
            <L href={kit(s.laser.slug)}>{shortGear(s.laser.name)}</L>
          </b>
          <span className="muted">
            S{s.laser.size} · {t('{n} de puissance', { n: num(shownPower(s.laser)) })}
          </span>
        </li>
        {s.modules.map((m, i) => (
          <li key={m.slug + i}>
            <span className="htg-part-kind">{m.kind === 'active' ? t('Module actif') : t('Module')}</span>
            <b>
              <L href={kit(m.slug)}>{shortGear(m.name)}</L>
            </b>
            <span className="muted">
              {m.kind === 'active'
                ? t('{uses} charges de {duration} s, à déclencher', { uses: m.uses ?? '?', duration: m.duration ?? '?' })
                : t('toujours actif')}
            </span>
          </li>
        ))}
        {s.gadget ? (
          <li>
            <span className="htg-part-kind">{t('Gadget')}</span>
            <b>
              <L href={kit(s.gadget.slug)}>{s.gadget.name}</L>
            </b>
            <span className="muted">{t('à coller sur le rocher')}</span>
          </li>
        ) : null}
      </ul>
      <Meter label={t('Résistance')} from={Math.max(ore.resistance, 0)} to={s.resistance} max={1.2} fmt={(n) => `${Math.round(n * 100)} %`} />
      <Meter label={t('Instabilité')} from={ore.instability} to={s.instability} max={1300} fmt={(n) => num(n)} />
      <p className="htg-setup-foot">
        <b>{num(s.price)} aUEC</b>
        {shop ? (
          <span className="muted">
            {' '}
            · {t('tête en vente à')} <L href={where?.href}>{where?.name ?? shop.name.replace(/^.*? - /, '')}</L>
          </span>
        ) : null}
      </p>
    </div>
  )
}

export function HowToGet({ ore }: { ore: Ore }) {
  const gear = miningGear()
  if (!gear.vehicles.length) return null
  const plan = obtainPlan(ore, gear)
  const notes = ORE_NOTES[ore.slug] ?? []
  const spots = ore.spots.filter((s) => s.method === plan.method).slice(0, 4)
  const bestRefinery = ore.refineries[0]
  const tools = plan.method === 'fps' ? gear.handTools : []
  const vehicles = plan.vehicles
  const no = vehicles.filter((f) => f.verdict === 'no')

  return (
    <section className={`section htg htg--${plan.level.id}`} id="get">
      <div className="htg-head panel">
        <div>
          <p className="eyebrow">{t('Comment l’obtenir')}</p>
          <h2>{t('Le pas-à-pas pour {ore}', { ore: t(ore.name.replace(/\s*\(brut\)$/i, '')) })}</h2>
          {plan.method === 'ship' ? (
            <p className="htg-calc">
              <Link href={`/mining/calculator#break=${ore.slug}`} className="chip chip--link">
                {t('Mon laser casse-t-il ce rocher ?')}
              </Link>
              {ore.tradeRefined ? (
                <Link href={`/mining/calculator#refining=${ore.slug}`} className="chip chip--link">
                  {t('Quelle méthode de raffinage ?')}
                </Link>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="htg-level" aria-label={t('Difficulté : {level}', { level: t(plan.level.label) })}>
          <span className="htg-level-bars">
            {['facile', 'moyen', 'difficile', 'extreme'].map((l, i) => (
              <i key={l} className={i <= ['facile', 'moyen', 'difficile', 'extreme'].indexOf(plan.level.id) ? 'is-on' : ''} />
            ))}
          </span>
          <b>{t(plan.level.label)}</b>
        </div>
      </div>

      <ol className="htg-steps">
        <li className="htg-step">
          <span className="htg-num">1</span>
          <div className="htg-step-body">
            <h3>{plan.method === 'fps' ? t('L’outil') : t('Le véhicule')}</h3>
            {plan.method === 'fps' ? (
              <>
                <div className="htg-vehicles">
                  {tools.map((tool) => (
                    <Link key={tool.slug} href={kit(tool.slug)} className="htg-vehicle is-ok">
                      <span className="htg-vehicle-pic">
                        <Pic src={tool.image} alt="" icon="i-chip" width={160} />
                      </span>
                      <span className="htg-vehicle-body">
                        <b>{tool.name}</b>
                        <span className="htg-verdict htg-verdict--green">✓ {t('Indispensable')}</span>
                        <span className="muted">{tool.price ? `${num(tool.price)} aUEC` : ''}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="htg-vehicles">
                  {vehicles
                    .filter((f) => f.verdict !== 'no')
                    .map((f) => {
                      const s = ship(f.v.slug)
                      const V = VERDICT[f.verdict]
                      return (
                        <Link key={f.v.slug} href={`/ships/${shipUrlSlug(f.v.slug)}`} className={`htg-vehicle is-${f.verdict}`}>
                          <span className="htg-vehicle-pic">
                            <Pic src={s?.images[0]} alt="" icon="i-ship" width={160} />
                          </span>
                          <span className="htg-vehicle-body">
                            <b>{f.v.name}</b>
                            <span className={`htg-verdict htg-verdict--${V.tone}`}>
                              {V.mark} {t(V.label)}
                            </span>
                            <span className="muted">{t(f.why)}</span>
                            {f.v.price ? <span className="htg-price">{num(f.v.price)} aUEC</span> : null}
                          </span>
                        </Link>
                      )
                    })}
                </div>
                {no.length ? (
                  <p className="htg-no">
                    <span className="htg-verdict htg-verdict--red">✕ {t('Ne peuvent pas')}</span>
                    {no.map((f, i) => (
                      <span key={f.v.slug}>
                        {i ? ', ' : ''}
                        <Link href={`/ships/${shipUrlSlug(f.v.slug)}`}>{f.v.name}</Link>
                      </span>
                    ))}
                    <span className="muted"> — {t(no[0].why)}</span>
                  </p>
                ) : null}
              </>
            )}
          </div>
        </li>

        {plan.method === 'ship' ? (
          <li className="htg-step">
            <span className="htg-num">2</span>
            <div className="htg-step-body">
              <h3>{t('La tête de minage et les modules')}</h3>
              {plan.setups.length ? (
                <>
                  <div className="htg-setups">
                    {plan.setups.map((s) => (
                      <SetupCard key={s.label} s={s} ore={ore} />
                    ))}
                  </div>
                  <MoreLink href="/mining/gear">{t('Comparer toutes les têtes et tous les modules')}</MoreLink>
                </>
              ) : (
                <p className="muted">{t('Rien à changer : la tête d’origine du Prospector ou du MOLE fait très bien l’affaire sur ce minerai.')}</p>
              )}
            </div>
          </li>
        ) : null}

        <li className="htg-step">
          <span className="htg-num">{plan.method === 'ship' ? 3 : 2}</span>
          <div className="htg-step-body">
            <h3>{t('Où aller')}</h3>
            <div className="htg-spots">
              {spots.map((s) => {
                // "Pyro V-a (Ignis)": the world is the name in brackets
                const href = placeHref(s.location, s.system)
                const content = (
                  <>
                    <b>{s.location}</b>
                    <span className="muted">{s.system}</span>
                    <span className="htg-chance">{t('{pct} des rochers', { pct: spotShare(s) })}</span>
                    <span className="muted">{t('teneur {min} à {max} %', { min: Math.round(s.minPct), max: Math.round(s.maxPct) })}</span>
                  </>
                )
                return href ? (
                  <Link key={s.location} href={href} className="htg-spot">
                    {content}
                  </Link>
                ) : (
                  <span key={s.location} className="htg-spot">
                    {content}
                  </span>
                )
              })}
            </div>
            <a className="link-more" href="#ou">
              {t('Tous les lieux')} ↓
            </a>
          </div>
        </li>

        <li className="htg-step">
          <span className="htg-num">{plan.method === 'ship' ? 4 : 3}</span>
          <div className="htg-step-body">
            <h3>{t('À savoir avant de partir')}</h3>
            <div className="htg-warns">
              {[...notes, ...plan.warnings].map((w) => (
                <p key={w.title} className={`htg-warn htg-warn--${w.tone}`}>
                  <Icon name={w.tone === 'cyan' ? 'i-check' : 'i-alert'} size={16} />
                  <span>
                    <b>{t(w.title)}.</b> {t(w.text)}
                  </span>
                </p>
              ))}
            </div>
          </div>
        </li>

        <li className="htg-step">
          <span className="htg-num">{plan.method === 'ship' ? 5 : 4}</span>
          <div className="htg-step-body">
            <h3>{plan.method === 'ship' ? t('Raffiner, puis vendre') : t('Vendre')}</h3>
            <p className="muted">
              {plan.method === 'ship' && bestRefinery ? (
                <>
                  {t('meilleur rendement à')} <L href={placeHref(bestRefinery.name, bestRefinery.system)}>{bestRefinery.name}</L> (+{bestRefinery.bonus} %).
                </>
              ) : (
                t('Les gemmes se revendent telles quelles, sans raffinage, aux terminaux de commerce qui les achètent.')
              )}
            </p>
            <a className="link-more" href="#sell">
              {t('Où le vendre')} ↓
            </a>
          </div>
        </li>
      </ol>
    </section>
  )
}
