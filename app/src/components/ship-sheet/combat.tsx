import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { Pill, Resist, Stat, StatGroup } from '@/components/ship-stats'
import type { Ship } from '@/lib/data'
import { compact, nb, num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import type { Rank } from './figures'

export function CombatPanel({ s, rank }: { s: Ship; rank: Rank }) {
  const bombs = s.missiles.filter((m) => m.bomb).length
  // share of damage the armour lets through, when the files give it
  const armorTaken = s.armor && (s.armor.physical != null || s.armor.energy != null)
  const plural = nb
  return (
    <section className="panel block" id="combat">
      <h2>
        <Icon name="i-target" size={18} /> {t('Combat')}
      </h2>
      {s.dps.pilot || s.dps.turret || s.dps.alpha || s.dps.missiles ? (
        <StatGroup title={t('Attaque')}>
          {s.dps.pilot ? (
            <Stat
              icon="dps"
              tone="red"
              label={t('DPS pilote')}
              value={compact(s.dps.pilot)}
              sub={t('canons du pilote, par seconde')}
              st={rank((x) => x.dps.pilot)}
            />
          ) : null}
          {s.dps.turret ? <Stat icon="turret" tone="red" label={t('DPS tourelles')} value={compact(s.dps.turret)} st={rank((x) => x.dps.turret)} /> : null}
          {s.dps.alpha ? (
            <Stat icon="alpha" tone="red" label={t('Alpha')} value={compact(s.dps.alpha)} sub={t('dégâts d’une salve')} st={rank((x) => x.dps.alpha)} />
          ) : null}
          {s.dps.missiles ? (
            <Stat
              icon="missile"
              tone="red"
              label={bombs ? t('Missiles et bombes') : t('Missiles')}
              value={compact(s.dps.missiles)}
              sub={t('dégâts de toute la réserve')}
              st={rank((x) => x.dps.missiles)}
            />
          ) : null}
        </StatGroup>
      ) : null}
      {s.shield?.hp || s.hull || s.armor?.hp ? (
        <StatGroup title={t('Défense')}>
          {s.shield?.hp ? (
            <Stat
              icon="shield"
              label={t('Bouclier')}
              value={compact(s.shield.hp)}
              unit={t('PV')}
              sub={
                <>
                  {s.shield.faces ? <span className="chip mini">{s.shield.faces === 'Bubble' ? t('bulle') : t('quadrants')}</span> : null}
                  {s.shield.regen ? ` +${compact(s.shield.regen)} PV/s` : ''}
                  {s.shield.full ? ` · ${t('plein en {n} s', { n: num(s.shield.full, 1) })}` : ''}
                </>
              }
              st={rank((x) => x.shield?.hp)}
            />
          ) : null}
          {s.hull ? <Stat icon="hull" label={t('Coque')} value={compact(s.hull)} unit={t('PV')} st={rank((x) => x.hull)} /> : null}
          {s.armor?.hp || armorTaken ? (
            <Stat
              icon="armor"
              label={t('Blindage')}
              value={s.armor?.hp ? compact(s.armor.hp) : '—'}
              unit={s.armor?.hp ? t('PV') : undefined}
              sub={
                armorTaken ? (
                  <span className="resists">
                    <span className="resists-head">{t('Dégâts reçus')}</span>
                    <Resist label={t('Physique')} taken={s.armor?.physical ?? 1} />
                    <Resist label={t('Énergie')} taken={s.armor?.energy ?? 1} />
                    <span>
                      <Link className="ilink" href="/guides/armor">
                        {t('Comprendre le blindage')} →
                      </Link>
                    </span>
                  </span>
                ) : undefined
              }
            />
          ) : null}
          {s.armor?.deflect?.physical || s.armor?.deflect?.energy ? (
            <Stat
              icon="alpha"
              label={t('Seuil de déflexion')}
              value={`${num(s.armor.deflect.physical)} / ${num(s.armor.deflect.energy)}`}
              sub={
                <>
                  {t('balistique / énergie')}
                  <span>
                    {' '}
                    {t(': un projectile plus faible est dévié.')}{' '}
                    <Link className="ilink" href="/guides/armor#deflexion">
                      {t('Comprendre')} →
                    </Link>
                  </span>
                </>
              }
              st={rank((x) => x.armor?.deflect?.physical)}
              verb={t('plus coriace que')}
            />
          ) : null}
        </StatGroup>
      ) : null}
      {s.turrets.manned || s.turrets.remote || s.turrets.pdc || s.countermeasures ? (
        <div className="chips pills">
          {s.turrets.manned ? <Pill icon="turret">{plural(s.turrets.manned, 'tourelle pilotée', 'tourelles pilotées')}</Pill> : null}
          {s.turrets.remote ? <Pill icon="turret">{plural(s.turrets.remote, 'tourelle à distance', 'tourelles à distance')}</Pill> : null}
          {s.turrets.pdc ? (
            <Pill icon="pdc">
              {plural(s.turrets.pdc, 'défense rapprochée', 'défenses rapprochées')}
              <span className="muted"> · {t('anti-missiles auto')}</span>
            </Pill>
          ) : null}
          {s.decoys ? (
            <Pill icon="flare">
              {num(s.decoys)} {plural(s.decoys, 'leurre')}
              {s.noise ? ` · ${num(s.noise)} ${plural(s.noise, 'paillette')}` : ''}
            </Pill>
          ) : s.countermeasures ? (
            <Pill icon="flare">{plural(s.countermeasures, 'contre-mesure')}</Pill>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export function StealthPanel({ s, rank }: { s: Ship; rank: Rank }) {
  if (!s.signature) return null
  return (
    <section className="panel block">
      <h2>
        <Icon name="i-eye-off" size={18} /> {t('Discrétion')}
      </h2>
      <p className="muted block-note">
        {t('Ce que les scanners voient. Plus la barre est longue, plus il passe inaperçu.')}{' '}
        <Link href="/guides/emissions">{t('Comprendre les signatures')} →</Link>
      </p>
      <div className="sstats sstats--side">
        {s.signature.ir ? (
          <Stat
            icon="ir"
            tone="amber"
            label={t('Infrarouge')}
            value={compact(s.signature.ir)}
            sub={t('chaleur')}
            st={rank((x) => x.signature?.ir, true)}
            verb={t('plus discret que')}
          />
        ) : null}
        {s.signature.emIdle ? (
          <Stat
            icon="em"
            tone="violet"
            label={t('EM en SCM')}
            value={compact(s.signature.emIdle)}
            sub={t('électromagnétique, boucliers levés')}
            st={rank((x) => x.signature?.emIdle, true)}
            verb={t('plus discret que')}
          />
        ) : null}
        {s.signature.em ? (
          <Stat
            icon="em"
            tone="violet"
            label={t('EM en NAV')}
            value={compact(s.signature.em)}
            sub={t('électromagnétique, quantique prêt')}
            st={rank((x) => x.signature?.em, true)}
            verb={t('plus discret que')}
          />
        ) : null}
        {s.signature.cs ? (
          <Stat
            icon="cs"
            label={t('Section radar')}
            value={compact(s.signature.cs)}
            sub={t('taille vue au radar')}
            st={rank((x) => x.signature?.cs, true)}
            verb={t('plus discret que')}
          />
        ) : null}
      </div>
    </section>
  )
}
