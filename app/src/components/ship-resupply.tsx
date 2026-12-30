// ship sheet block on a full restock from a service bay and its cost (lib/ships/resupply.ts)
// each figure opens a card explaining its price: places scanned, prices asked, the one kept and why
import type { ReactNode } from 'react'
import Link from '@/components/link'
import { FloatTip } from '@/components/float-tip'
import { Icon } from '@/components/icon'
import { StatGlyph, type StatIcon } from '@/components/stat-glyph'
import type { Resupply, SupplyLine, SupplyPrice } from '@/lib/ships/resupply'
import { num, plural } from '@/lib/ui'
import { msg, t } from '@/i18n/runtime'

const RESUPPLY_GUIDE = '/guides/hangar-services'

// 59,8 SCU, 1,6 SCU, 0,72 SCU, 0,024 SCU
const scu = (v: number) => `${num(v, v >= 10 ? 1 : v >= 0.1 ? 2 : 3)} SCU`

const NAME: Record<Exclude<SupplyLine['kind'], 'missile' | 'ammo'>, string> = {
  hydrogen: 'Hydrogène',
  quantum: 'Carburant quantique',
  decoy: msg('Leurres'),
  noise: msg('Paillettes'),
}

// fuels in cold colours, ammunition in warm ones, protection in green
const LOOK: Record<SupplyLine['kind'] | 'rmc', { icon: StatIcon; tone: 'cyan' | 'violet' | 'amber' | 'red' | 'green' | 'muted' }> = {
  hydrogen: { icon: 'fuel', tone: 'cyan' },
  quantum: { icon: 'quantum', tone: 'violet' },
  ammo: { icon: 'dps', tone: 'amber' },
  missile: { icon: 'missile', tone: 'red' },
  decoy: { icon: 'flare', tone: 'green' },
  noise: { icon: 'em', tone: 'green' },
  rmc: { icon: 'salvage', tone: 'muted' },
}
const Glyph = ({ kind }: { kind: keyof typeof LOOK }) => (
  <span className={`rs-ico rs-ico--${LOOK[kind].tone}`}>
    <StatGlyph name={LOOK[kind].icon} size={15} />
  </span>
)

const lineName = (l: SupplyLine) =>
  l.kind === 'missile' ? `${num(l.units)} × ${l.name}` : l.kind === 'ammo' ? t('Munitions taille {n}', { n: l.size ?? 0 }) : t(NAME[l.kind])
const places = (n: number) => `${num(n)} ${plural(n, 'lieu', 'lieux')}`
const per = (p: SupplyPrice) => (p.basis === 'min' ? t('pièce') : t('le SCU'))

// one bar per price (the kept one and the most common, six at most, cheapest first), the kept one highlighted
// places at other prices are counted below
function Spread({ p }: { p: SupplyPrice }) {
  const top = Math.max(...p.groups.map((g) => g.count))
  const kept = p.groups.find((g) => g.price === p.value)
  const shown = [...(kept ? [kept] : []), ...[...p.groups].filter((g) => g !== kept).sort((a, b) => b.count - a.count)]
    .slice(0, 6)
    .sort((a, b) => a.price - b.price)
  const hidden = p.places - shown.reduce((n, g) => n + g.count, 0)
  return (
    <span className="rs-dist" role="list">
      {shown.map((g) => (
        <span key={g.price} className={`rs-dist-row${g.price === p.value ? ' is-kept' : ''}`} role="listitem">
          <b>{num(g.price)}</b>
          <span className="rs-dist-bar" aria-hidden="true">
            <i style={{ width: `${Math.max(6, (g.count / top) * 100)}%` }} />
          </span>
          <span>{places(g.count)}</span>
        </span>
      ))}
      {hidden > 0 ? (
        <span className="rs-dist-more">{t('et {n} à d’autres prix, de {min} à {max} aUEC', { n: places(hidden), min: num(p.min), max: num(p.max) })}</span>
      ) : null}
    </span>
  )
}

function PriceCard({ p, l, title, note }: { p: SupplyPrice; l: SupplyLine | null; title: string; note?: string }) {
  const single = p.groups.length === 1
  return (
    <span className="rs-pop">
      <span className="rs-pop-head">
        <small>{title}</small>
        <b>
          {num(p.value)} aUEC {per(p)}
        </b>
        <span>
          {p.basis === 'min'
            ? t('Le prix de la boutique la moins chère, sur {n} qui le vendent.', { n: p.places })
            : single
              ? t('Le même prix dans les {n} lieux de vente relevés.', { n: p.places })
              : t('Le prix médian des {n} lieux de vente relevés : un lieu isolé, bradé ou trop cher, ne le fausse pas.', { n: p.places })}
        </span>
      </span>
      {single ? null : <Spread p={p} />}
      {!single && p.basis === 'median' ? (
        <span className="rs-pop-facts">
          <span>{t('Moyenne : {price} aUEC', { price: num(p.mean) })}</span>
          {p.minAt ? (
            <span>{t('Le moins cher : {price} aUEC à {place}', { price: num(p.min), place: p.minSystem ? `${p.minAt} (${p.minSystem})` : p.minAt })}</span>
          ) : null}
        </span>
      ) : null}
      {p.basis === 'min' && p.minAt ? (
        <span className="rs-pop-facts">
          <span>{t('Chez : {place}', { place: p.minSystem ? `${p.minAt} (${p.minSystem})` : p.minAt })}</span>
        </span>
      ) : null}
      {l && l.cost != null ? (
        <span className="rs-calc">
          {l.kind === 'missile' ? `${num(l.units)} × ${num(p.value)} aUEC` : `${scu(l.scu ?? 0)} × ${num(p.value)} aUEC`}
          {' = '}
          <b>{num(l.cost)} aUEC</b>
        </span>
      ) : null}
      {note ? <span className="rs-pop-note">{note}</span> : null}
    </span>
  )
}

function Cost({ label, value, children }: { label: string; value: string | null; children: ReactNode }) {
  return (
    <FloatTip
      label={label}
      className={`rs-tip${value == null ? ' is-none' : ''}`}
      width={300}
      button={
        <>
          <span>{value ?? '—'}</span>
          <Icon name="i-help" size={13} />
        </>
      }
    >
      {children}
    </FloatTip>
  )
}

function Row({ l }: { l: SupplyLine }) {
  const name = lineName(l)
  const what: string[] = []
  if (l.kind === 'missile') {
    if (l.size) what.push(t('taille {n}', { n: l.size }))
  } else {
    if (l.scu != null) what.push(scu(l.scu))
    if (l.kind === 'ammo' && l.units) what.push(`${num(l.units)} ${plural(l.units, 'coup')}`)
    if (l.kind === 'decoy' && l.units) what.push(`${num(l.units)} ${plural(l.units, 'leurre')}`)
    if (l.kind === 'noise' && l.units) what.push(`${num(l.units)} ${plural(l.units, 'paillette')}`)
  }
  const cost = l.cost != null ? `${num(l.cost)} aUEC` : null
  return (
    <li className="rs-row">
      <Glyph kind={l.kind} />
      <div className="rs-what">
        <b>{l.price ? <Link href={l.price.href}>{name}</Link> : name}</b>
        <small>
          {what.join(' · ')}
          {what.length ? ' · ' : ''}
          {l.price ? `${num(l.price.value)} aUEC ${per(l.price)}` : t('prix non relevé')}
        </small>
      </div>
      <Cost label={cost ? t('{cost} : comment ce prix est calculé', { cost }) : t('Pourquoi cette ligne n’a pas de prix')} value={cost}>
        {l.price ? (
          <PriceCard p={l.price} l={l} title={name} />
        ) : (
          <span className="rs-pop">
            <span className="rs-pop-head">
              <small>{name}</small>
              <b>{t('Pas de prix')}</b>
              <span>
                {l.kind === 'missile'
                  ? t('Aucune boutique relevée ne vend ce missile : la ligne n’entre pas dans le total.')
                  : t('Aucun terminal relevé ne vend ce consommable : la ligne n’entre pas dans le total.')}
              </span>
            </span>
          </span>
        )}
      </Cost>
    </li>
  )
}

export function ShipResupply({ r, rmc }: { r: Resupply; rmc: SupplyPrice | null }) {
  const lines = [...r.refuel, ...r.rearm]
  const priced = lines.filter((l) => l.cost != null)
  const unpriced = lines.filter((l) => l.cost == null)
  return (
    <section className="panel block rs" id="resupply-panel">
      <h2>
        <Icon name="i-wrench" size={18} /> {t('Ravitailler et réarmer')}
      </h2>
      <p className="muted rs-lead">
        {t('Ce qu’un plein complet, de 0 à 100 %, prélève dans la soute d’un vaisseau à baie de service, avec l’équipement d’origine.')}
      </p>
      {r.refuel.length ? (
        <>
          <h3 className="lo-title">{t('Carburant')}</h3>
          <ul className="rs-list">
            {r.refuel.map((l) => (
              <Row key={l.kind} l={l} />
            ))}
          </ul>
        </>
      ) : null}
      {r.rearm.length ? (
        <>
          <h3 className="lo-title">{t('Réarmement')}</h3>
          <ul className="rs-list">
            {r.rearm.map((l, i) => (
              <Row key={`${l.kind}-${l.size ?? ''}-${l.name ?? ''}-${i}`} l={l} />
            ))}
          </ul>
        </>
      ) : null}
      <h3 className="lo-title">{t('Réparation')}</h3>
      <ul className="rs-list">
        <li className="rs-row">
          <Glyph kind="rmc" />
          <div className="rs-what">
            <b>{rmc ? <Link href={rmc.href}>RMC</Link> : 'RMC'}</b>
            <small>
              {t('quantité non chiffrée')}
              {rmc ? ` · ${num(rmc.value)} aUEC ${per(rmc)}` : ''}
            </small>
          </div>
          <Cost label={t('Pourquoi la réparation n’a pas de prix')} value={null}>
            {rmc ? (
              <PriceCard p={rmc} l={null} title="RMC" note={t('Pas de coût : la quantité de RMC qu’une réparation consomme n’est pas connue.')} />
            ) : (
              <span className="rs-pop">
                <span>{t('Pas de coût : la quantité de RMC qu’une réparation consomme n’est pas connue.')}</span>
              </span>
            )}
          </Cost>
        </li>
      </ul>
      <div className="rs-total">
        <span>
          <Icon name="i-coins" size={16} /> {r.partial ? t('Total chiffré, hors réparation') : t('Total, hors réparation')}
        </span>
        <Cost label={t('{cost} : ce que compte le total', { cost: `${num(r.total)} aUEC` })} value={`${num(r.total)} aUEC`}>
          <span className="rs-pop">
            <span className="rs-pop-head">
              <small>{t('Total')}</small>
              <b>{num(r.total)} aUEC</b>
              <span>{t('La somme des {n} lignes chiffrées, chacune au prix expliqué sur sa ligne.', { n: priced.length })}</span>
            </span>
            <span className="rs-pop-facts">
              <span>{t('Hors réparation : la quantité de RMC n’est pas connue.')}</span>
              {unpriced.length ? <span>{t('Hors, faute de prix : {lines}.', { lines: unpriced.map(lineName).join(', ') })}</span> : null}
            </span>
            <span className="rs-pop-foot">{t('Le total suppose que la baie consomme exactement ces volumes.')}</span>
          </span>
        </Cost>
      </div>
      <p className="muted rs-note">
        {t(
          'Le coût suppose que la baie consomme exactement ces volumes, au prix des terminaux. La quantité de RMC qu’une réparation consomme n’est pas connue.',
        )}{' '}
        <Link href={RESUPPLY_GUIDE}>{t('Comment marchent les baies de service')}</Link>
      </p>
    </section>
  )
}
