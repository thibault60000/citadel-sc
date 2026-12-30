'use client'

import { useMemo, useState } from 'react'
import { FAMILY, KIND, SIZE_NAME, verdict, type LabGun, type LabShip } from '@/lib/guides/armor'
import { num } from '@/lib/ui'
import { Icon } from './icon'
import { StatGlyph } from './stat-glyph'
import { MoreLink } from './link'
import { shipUrlSlug } from '@/lib/ships/url'
import { useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import '@/styles/armor-lab.css'

// one gun against one ship at full armour, and which guns would get through when it does not

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

function Pick<T extends { slug: string; name: string }>({
  label,
  items,
  value,
  onPick,
  meta,
}: {
  label: string
  items: T[]
  value: T
  onPick: (x: T) => void
  meta: (x: T) => string
}) {
  const t = useT()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const hits = useMemo(() => {
    const w = fold(q).split(/\s+/).filter(Boolean)
    return items.filter((x) => w.every((p) => fold(`${x.name} ${meta(x)}`).includes(p))).slice(0, 40)
  }, [q, items, meta])
  return (
    <div className="arm-pick">
      <span className="arm-pick-label">{label}</span>
      <button type="button" className="arm-pick-now" onClick={() => setOpen(!open)} aria-expanded={open}>
        <b>{value.name}</b>
        <small>{meta(value)}</small>
        <Icon name="i-chevron" size={14} />
      </button>
      {open ? (
        <div className="arm-pick-pop">
          <label className="bld-pick-field">
            <Icon name="i-search" size={15} />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Chercher…')} aria-label={t('Chercher : {label}', { label })} />
          </label>
          <ul>
            {hits.map((x) => (
              <li key={x.slug}>
                <button
                  type="button"
                  className={x.slug === value.slug ? 'is-on' : ''}
                  onClick={() => {
                    onPick(x)
                    setOpen(false)
                    setQ('')
                  }}
                >
                  <b>{x.name}</b>
                  <small>{meta(x)}</small>
                </button>
              </li>
            ))}
            {!hits.length ? <li className="muted arm-pick-none">{t('Rien ne correspond.')}</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

// log scale so 5 and 500 both fit
function Gauge({ hit, threshold, color }: { hit: number; threshold: number; color: string }) {
  const t = useT()
  const lo = Math.log10(2)
  const hi = Math.log10(Math.max(hit, threshold) * 3)
  const at = (x: number) => `${((Math.log10(Math.max(2, x)) - lo) / (hi - lo)) * 100}%`
  return (
    <div className="arm-gauge" aria-hidden="true">
      <i className="arm-gauge-wall" style={{ left: at(threshold) }} />
      <i className="arm-gauge-shot" style={{ width: at(hit), background: color }} />
      <span className="arm-gauge-tag" style={{ left: at(threshold) }}>
        {t('seuil {n}', { n: num(threshold) })}
      </span>
    </div>
  )
}

const WORD = {
  deflect: msg('Dévié'),
  thin: msg('Perce de justesse'),
  pierce: msg('Perce'),
} as const

export function ArmorLab({ guns, ships }: { guns: LabGun[]; ships: LabShip[] }) {
  const t = useT()
  const [gun, setGun] = useState(() => guns.find((g) => /panther repeater/i.test(g.name)) ?? guns[0])
  const [ship, setShip] = useState(() => ships.find((s) => s.slug === 'drak-cutlass-black') ?? ships[0])
  const [rankSize, setRankSize] = useState<number | null>(null)
  const gunMeta = (g: LabGun) => `S${g.size} · ${t(KIND[g.kind].label)} · ${t('{n} par projectile', { n: num(g.hit, 1) })}`
  const shipMeta = (s: LabShip) => `${t(SIZE_NAME[s.size])} · ${t('seuils {physical} / {energy}', { physical: s.deflect.physical, energy: s.deflect.energy })}`

  const threshold = ship.deflect[gun.kind]
  const v = verdict(gun.hit, threshold)
  const color = KIND[gun.kind].color
  const wear = gun.hit * ship.wear[gun.kind]
  const through = gun.hit * ship.through[gun.kind]
  // the armor pool worn by this one gun at its rate (per pellet damage × pellets is in its dps)
  const strip = v !== 'deflect' && ship.armorHp && gun.dps ? ship.armorHp / (gun.dps * ship.wear[gun.kind]) : null
  // guns sold in game of the same damage type, smallest first
  const better = useMemo(
    () =>
      guns
        .filter((g) => g.kind === gun.kind && g.sold && g.hit >= threshold)
        .sort((a, b) => a.size - b.size || a.hit - b.hit)
        .slice(0, 4),
    [guns, gun.kind, threshold],
  )

  // margin of one projectile over each ship's threshold (negative = stopped), most resistant first
  const sizes = useMemo(() => [...new Set(ships.map((x) => x.size))].sort((a, b) => a - b), [ships])
  const ranked = useMemo(
    () =>
      ships
        .filter((x) => !rankSize || x.size === rankSize)
        .map((x) => ({ x, margin: gun.hit - x.deflect[gun.kind] }))
        .sort((a, b) => a.margin - b.margin || a.x.name.localeCompare(b.x.name)),
    [ships, gun, rankSize],
  )
  const spread = Math.max(1, ...ranked.map((r) => Math.abs(r.margin)))
  const pierced = ranked.filter((r) => r.margin >= 0).length

  return (
    <div className="arm-lab">
      <div className="arm-lab-picks">
        <Pick label={t('Ton arme')} items={guns} value={gun} onPick={setGun} meta={gunMeta} />
        <span className="arm-vs" aria-hidden="true">
          {t('contre')}
        </span>
        <Pick label={t('La cible')} items={ships} value={ship} onPick={setShip} meta={shipMeta} />
      </div>

      <div className={`panel arm-result arm-result--${v}`}>
        <div className="arm-verdict">
          <span className="arm-verdict-word">{t(WORD[v])}</span>
          <p>
            {gun.pellets > 1 ? t('Chaque plomb ({n} par tir) fait', { n: gun.pellets }) : t('Chaque projectile fait')} <b>{num(gun.hit, 1)}</b>{' '}
            {t('en {kind}, contre un seuil de', {
              kind: t(KIND[gun.kind].label).toLowerCase(),
            })}{' '}
            <b>{num(threshold)}</b> {t('pour un {ship} au blindage intact.', { ship: ship.name })}
          </p>
        </div>
        <Gauge hit={gun.hit} threshold={threshold} color={color} />
        <p className="more-links" style={{ margin: '8px 0 0' }}>
          <MoreLink href={`/components/${gun.slug}`}>{t('Fiche de l’arme')}</MoreLink>
          <MoreLink href={`/ships/${shipUrlSlug(ship.slug)}`}>{t('Fiche de la cible')}</MoreLink>
        </p>

        {v === 'deflect' ? (
          <div className="arm-next">
            <p>
              <StatGlyph name="shield" size={15} />{' '}
              {t(
                'Zéro dégât : ni au blindage, ni à la coque, ni aux composants. Vise un point faible (tourelle, propulseur), use d’abord le blindage avec une plus grosse arme, ou change d’arme.',
              )}
            </p>
            {better.length ? (
              <>
                <h4>{t('Vendues en jeu et assez fortes pour percer')}</h4>
                <ul className="arm-better">
                  {better.map((g) => (
                    <li key={g.slug}>
                      <button type="button" onClick={() => setGun(g)}>
                        <span className="bld-size">S{g.size}</span>
                        <b>{g.name}</b>
                        <small>{t('{n} par projectile', { n: num(g.hit, 1) })}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted">{t('Aucune arme vendue de ce type n’atteint ce seuil : il faut des missiles ou des torpilles.')}</p>
            )}
          </div>
        ) : (
          <dl className="arm-figures">
            <div>
              <dt>
                <StatGlyph name="hull" size={15} /> {t('Use le blindage de')}
              </dt>
              <dd>
                {num(wear, 1)}{' '}
                <small>
                  {t('par projectile (×{n})', {
                    n: num(ship.wear[gun.kind], 2),
                  })}
                </small>
              </dd>
            </div>
            <div>
              <dt>
                <StatGlyph name="alpha" size={15} /> {t('Passe à la coque')}
              </dt>
              <dd>
                {num(through, 1)}{' '}
                <small>
                  {t('par projectile ({n} %)', {
                    n: Math.round(ship.through[gun.kind] * 100),
                  })}
                </small>
              </dd>
            </div>
            {strip ? (
              <div>
                <dt>
                  <StatGlyph name="claim" size={15} /> {t('Blindage usé en')}
                </dt>
                <dd>
                  ≈ {strip < 90 ? `${num(strip)} s` : `${num(strip / 60, 1)} min`} <small>{t('avec cette arme seule, tout au but')}</small>
                </dd>
              </div>
            ) : null}
            {gun.pen ? (
              <div>
                <dt>
                  <StatGlyph name="range" size={15} /> {t('Pénétration')}
                </dt>
                <dd>
                  {gun.pen >= 1 ? `${num(gun.pen, 1)} m` : `${num(gun.pen * 100)} cm`} <small>{t('au point d’impact')}</small>
                </dd>
              </div>
            ) : null}
          </dl>
        )}

        <p className="arm-shield-note">
          <StatGlyph name="shield" size={14} />
          {ship.shieldHp ? t('Bouclier de {n} points d’abord :', { n: num(ship.shieldHp) }) : t('Bouclier d’abord :')}{' '}
          {gun.kind === 'energy'
            ? t('un tir d’énergie y est absorbé en entier tant que la face tient.')
            : t('un obus y perd jusqu’à 80 %, le reste frappe le blindage.')}{' '}
          {t(FAMILY[gun.family].label)} : {t(FAMILY[gun.family].hint)}.
        </p>
      </div>

      <section className="panel arm-rank" aria-label={t('Cette arme contre tous les vaisseaux')}>
        <header>
          <h3>{t('Cette arme contre tous les vaisseaux')}</h3>
          <p className="muted">{t('{n} sur {total} vaisseaux percés par un projectile de {gun}.', { n: pierced, total: ranked.length, gun: gun.name })}</p>
        </header>
        <div className="arm-rank-sizes" role="group" aria-label={t('Taille')}>
          <button type="button" className={`chip${rankSize == null ? ' chip--cyan' : ''}`} aria-pressed={rankSize == null} onClick={() => setRankSize(null)}>
            {t('Toutes')}
          </button>
          {sizes.map((n) => (
            <button
              key={n}
              type="button"
              className={`chip${rankSize === n ? ' chip--cyan' : ''}`}
              aria-pressed={rankSize === n}
              onClick={() => setRankSize(rankSize === n ? null : n)}
            >
              S{n}
            </button>
          ))}
        </div>
        <ol className="arm-rank-list">
          {ranked.map(({ x, margin }, i) => (
            <li key={x.slug} className={`${margin >= 0 ? 'is-pierce' : 'is-hold'}${x.slug === ship.slug ? ' is-now' : ''}`}>
              {i > 0 && ranked[i - 1].margin < 0 && margin >= 0 ? <span className="arm-rank-cut">{t('Seuil franchi')}</span> : null}
              <button type="button" onClick={() => setShip(x)} aria-label={t('Choisir la cible : {name}', { name: x.name })}>
                <span className="bld-size">S{x.size}</span>
                <span className="arm-rank-name">{x.name}</span>
                <span className="arm-rank-bar" aria-hidden="true">
                  <i style={{ width: `${(Math.abs(margin) / spread) * 50}%`, [margin >= 0 ? 'left' : 'right']: '50%' }} />
                </span>
                <span className="arm-rank-num">
                  {margin >= 0 ? '+' : '−'}
                  {num(Math.abs(margin), 1)} <small>{t('seuil {n}', { n: x.deflect[gun.kind] })}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
