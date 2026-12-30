import Link from '@/components/link'
import { refFor } from '@/lib/compare/build'
import { ArmorOwnedCheck, ArmorSetCardOwned } from './armor-owned'
import { CompareCard } from './compare-buttons'
import { inWikelo, type GearSet } from '@/lib/data'
import type { Gear } from '@/lib/gear/types'
import { PIECE_LABEL, RARITY_GEAR, WEIGHT_LABEL, nb, num, weaponClass, weaponType } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { Pic } from './pic'
import { gameName } from '@/lib/game-name'
import '@/styles/cards.css'

export function GearCard({ g }: { g: Gear }) {
  const r = RARITY_GEAR[g.rarity ?? '']
  return (
    <CompareCard cref={refFor('gear', g.slug)}>
      <Link href={`/gear/${g.slug}`} className="card gear-card" style={{ '--rar': r?.color ?? '#475569' }}>
        {/* weapon shots are wide (about 2.3:1): a landscape frame from the full file, not the 600px thumbnail */}
        <div className={g.kind === 'weapon' ? 'gear-media gear-media--wide' : 'gear-media'}>
          {g.kind === 'weapon' ? (
            <Pic src={g.image ?? g.thumb} alt={gameName(g.name, g.nameFr)} icon="i-target" width={560} />
          ) : (
            <Pic src={g.thumb} alt={gameName(g.name, g.nameFr)} icon="i-hex" width={320} />
          )}
          {r ? <span className={`badge-corner chip ${r.tone}`}>{t(r.label)}</span> : null}
          <span className="badge-corner-r chip">{g.kind === 'weapon' ? weaponType(g.weapon?.type ?? null) : t(PIECE_LABEL[g.piece ?? ''])}</span>
        </div>
        <div className="gear-body">
          <h3>{g.family}</h3>
          {g.kind === 'armor' ? (
            // name the piece too, since four cards of one set all read « Arden-SL »
            <p className="card-sub">
              <b className="gear-piece">{t(PIECE_LABEL[g.piece ?? ''] ?? 'Pièce')}</b>
              {' · '}
              {g.variant ?? (g.weight ? t('Armure {weight}', { weight: t(WEIGHT_LABEL[g.weight])?.toLowerCase() }) : (g.manufacturer ?? ''))}
            </p>
          ) : (
            <p className="card-sub">{g.variant ?? g.manufacturer ?? ''}</p>
          )}
          {g.kind === 'weapon' && g.weapon ? (
            <div className="stat-row">
              {g.weapon.dps ? (
                <span>
                  <b>{num(g.weapon.dps)}</b> DPS
                </span>
              ) : null}
              {g.weapon.magazine ? (
                <span>
                  <b>{g.weapon.magazine}</b> {t('balles')}
                </span>
              ) : null}
              {g.weapon.class ? <span>{weaponClass(g.weapon.class)}</span> : null}
            </div>
          ) : g.armor?.reduction ? (
            <div className="stat-row">
              <span>
                <b>{g.armor.reduction} %</b> {t('réduction')}
              </span>
              {g.armor.tempMin != null ? (
                <span>
                  <b>
                    {g.armor.tempMin}/{g.armor.tempMax}
                  </b>{' '}
                  °C
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="gear-flags">
            {g.loot ? <span className="flag flag--loot">{t('Loot localisé')}</span> : g.lootable ? <span className="flag">{t('Loot')}</span> : null}
            {g.shops.length ? <span className="flag flag--shop">{t('En boutique')}</span> : null}
            {g.blueprintFrom.length ? <span className="flag flag--bp">{t('Plan')}</span> : null}
            {inWikelo(g) ? <span className="flag flag--wk">Wikelo</span> : null}
            {g.event.length ? <span className="flag flag--ev">{g.event[0]}</span> : null}
          </div>
        </div>
      </Link>
      {g.kind === 'armor' ? <ArmorOwnedCheck slug={g.slug} name={gameName(g.name, g.nameFr)} /> : null}
    </CompareCard>
  )
}

const PIECE_ORDER = ['helmet', 'core', 'arms', 'legs', 'backpack', 'undersuit']

// the piece names under the set strip's small tiles
const STRIP_LABEL: Record<string, string> = { undersuit: 'Combi', backpack: 'Sac' }

export function SetCard({ s }: { s: GearSet }) {
  const r = RARITY_GEAR[s.rarity ?? '']
  const base =
    s.kind === 'armor'
      ? PIECE_ORDER.map((p) => s.items.find((i) => i.piece === p && !i.variant) ?? s.items.find((i) => i.piece === p)).filter((x): x is Gear => Boolean(x))
      : []
  const w = s.kind === 'weapon' ? (s.items.find((i) => !i.variant) ?? s.items[0]) : null
  return (
    <article className="card set-card" style={{ '--rar': r?.color ?? '#475569' }}>
      <Link href={`/gear/set/${s.slug}`} className="gear-media set-media">
        <Pic src={s.image} alt={s.family} icon={s.kind === 'weapon' ? 'i-target' : 'i-hex'} width={s.kind === 'weapon' ? 560 : 320} />
        {r ? <span className={`badge-corner chip ${r.tone}`}>{t(r.label)}</span> : null}
        {s.weight && WEIGHT_LABEL[s.weight] ? <span className="badge-corner-r chip">{t(WEIGHT_LABEL[s.weight])}</span> : null}
      </Link>
      <div className="gear-body">
        <h3>
          <Link href={`/gear/set/${s.slug}`}>{s.family}</Link>
        </h3>
        <p className="card-sub">
          {s.kind === 'weapon'
            ? `${weaponType(w?.weapon?.type ?? null) ?? ''} · ${nb(s.items.length, 'version')}`
            : `${nb(s.pieces.length, 'pièce')} · ${nb(s.variants.length, 'coloris', 'coloris')}`}
        </p>
        {w?.weapon?.dps ? (
          <div className="stat-row">
            <span>
              <b>{num(w.weapon.dps)}</b> DPS
            </span>
            {w.weapon.magazine ? (
              <span>
                <b>{w.weapon.magazine}</b> {t('balles')}
              </span>
            ) : null}
          </div>
        ) : null}
        {base.length ? (
          <>
            <ArmorSetCardOwned slugs={base.map((p) => p.slug)} allSlugs={s.items.map((i) => i.slug)} />
            <div className="set-strip">
              {base.map((p) => (
                <Link key={p.slug} href={`/gear/${p.slug}`} className="set-strip-item" title={`${t(PIECE_LABEL[p.piece ?? ''])} · ${p.name}`}>
                  <Pic src={p.thumb} alt="" icon="i-hex" width={72} />
                  <span>{t(STRIP_LABEL[p.piece ?? ''] ?? PIECE_LABEL[p.piece ?? ''])}</span>
                </Link>
              ))}
            </div>
          </>
        ) : null}
        <div className="gear-flags">
          {s.loot ? (
            <span className="flag flag--loot">{t('Loot localisé')}</span>
          ) : s.items.some((i) => i.lootable) ? (
            <span className="flag">{t('Loot')}</span>
          ) : null}
          {s.items.some((i) => i.shops.length) ? <span className="flag flag--shop">{t('En boutique')}</span> : null}
          {s.items.some((i) => i.blueprintFrom.length) ? <span className="flag flag--bp">{t('Plan')}</span> : null}
          {s.items.some((i) => inWikelo(i)) ? <span className="flag flag--wk">Wikelo</span> : null}
        </div>
      </div>
    </article>
  )
}
