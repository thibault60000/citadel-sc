import { Icon } from '@/components/icon'
import { LADDER, SpeedLadder, Stat, StatGroup } from '@/components/ship-stats'
import type { Ship } from '@/lib/data'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { crossNoteFor, type Rank } from './figures'

export function FlightPanel({ s, rank }: { s: Ship; rank: Rank }) {
  const crossNote = crossNoteFor(s)
  return (
    <section className="panel block" id="flight-panel">
      <h2>
        <Icon name="i-compass" size={18} /> {t('Pilotage')}
      </h2>
      <SpeedLadder scm={s.speed?.scm ?? null} boost={s.speed?.boost ?? null} max={s.speed?.max ?? null} />
      <div className="sstats">
        {s.speed?.scm ? (
          <Stat
            icon="speed"
            label={t('Croisière (SCM)')}
            swatch={LADDER.scm}
            value={num(s.speed.scm)}
            unit="m/s"
            st={rank((x) => x.speed?.scm)}
            verb={t('plus rapide que')}
            title={crossNote('scmSpeed')}
          />
        ) : null}
        {s.speed?.boost ? (
          <Stat
            icon="boost"
            label={t('Boost')}
            swatch={LADDER.boost}
            value={num(s.speed.boost)}
            unit="m/s"
            st={rank((x) => x.speed?.boost)}
            verb={t('plus rapide que')}
          />
        ) : null}
        {s.speed?.max ? (
          <Stat
            icon="max"
            label={t('Vitesse max')}
            swatch={LADDER.max}
            value={num(s.speed.max)}
            unit="m/s"
            st={rank((x) => x.speed?.max)}
            verb={t('plus rapide que')}
            title={crossNote('maxSpeed')}
          />
        ) : null}
        {s.speed?.toScm ? (
          <Stat
            icon="accel"
            label="0 → SCM"
            value={num(s.speed.toScm, 1)}
            unit="s"
            sub={t('pour atteindre la croisière')}
            st={rank((x) => x.speed?.toScm, true)}
            verb={t('accélère mieux que')}
          />
        ) : null}
      </div>
      {s.agility?.pitch || s.agility?.yaw || s.agility?.roll ? (
        <StatGroup title={t('Maniabilité')}>
          {s.agility.pitch ? (
            <Stat
              icon="agility"
              label={t('Tangage')}
              value={num(s.agility.pitch)}
              unit="°/s"
              sub={t('lever ou baisser le nez')}
              st={rank((x) => x.agility?.pitch)}
              verb={t('plus vif que')}
            />
          ) : null}
          {s.agility.yaw ? (
            <Stat
              icon="agility"
              label={t('Lacet')}
              value={num(s.agility.yaw)}
              unit="°/s"
              sub={t('tourner à gauche ou à droite')}
              st={rank((x) => x.agility?.yaw)}
              verb={t('plus vif que')}
            />
          ) : null}
          {s.agility.roll ? (
            <Stat
              icon="agility"
              label={t('Roulis')}
              value={num(s.agility.roll)}
              unit="°/s"
              sub={t('tourner sur lui-même')}
              st={rank((x) => x.agility?.roll)}
              verb={t('plus vif que')}
            />
          ) : null}
        </StatGroup>
      ) : null}
    </section>
  )
}

export function TravelPanel({ s, rank }: { s: Ship; rank: Rank }) {
  const qSpeed = s.quantum?.speed ? s.quantum.speed / 1000 : null
  return (
    <section className="panel block">
      <h2>
        <Icon name="i-fuel" size={18} /> {t('Voyage')}
      </h2>
      <div className="sstats sstats--side">
        {qSpeed ? (
          <Stat icon="quantum" label={t('Saut quantique')} value={num(qSpeed)} unit="km/s" st={rank((x) => x.quantum?.speed)} verb={t('saute plus vite que')} />
        ) : null}
        {s.quantum?.range ? (
          <Stat
            icon="range"
            label={t('Autonomie')}
            value={num(s.quantum.range / 1e9)}
            unit="Gm"
            sub={t('millions de km')}
            st={rank((x) => x.quantum?.range)}
            verb={t('va plus loin que')}
          />
        ) : null}
        {s.quantum?.spool ? (
          <Stat
            icon="spool"
            label={t('Mise en route')}
            value={num(s.quantum.spool, 1)}
            unit="s"
            sub={t('avant de pouvoir sauter')}
            st={rank((x) => x.quantum?.spool, true)}
            verb={t('prêt plus tôt que')}
          />
        ) : null}
        {s.quantum?.fuel ? <Stat icon="fuel" label={t('Carburant quantique')} value={num(s.quantum.fuel, 1)} unit="SCU" /> : null}
        {s.fuel ? <Stat icon="fuel" label={t('Hydrogène')} value={num(s.fuel, 1)} unit="SCU" sub={t('pour les moteurs')} /> : null}
      </div>
    </section>
  )
}
