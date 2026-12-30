'use client'

// Dedicated "Adapts live to your session" showcase for mfd.citadelsc.com:
// 1. Live 3D Quantum Jump (rear chase cam + warp streaks + destination ETA)
// 2. Real Star Citizen 3D Modular Pilot + Worn Gear + T2 Injury Highlight
// 3. Context-adaptive Salvage / Mining (switch Ship -> ROC -> On-Foot and see widgets morph in place)
import { useState } from 'react'
import { Glyph } from 'citadelle-app/core/components/cockpit/glyphs'
import { useT } from '@/i18n/client'
import type { DesktopShip } from 'citadelle-app/core/lib/pack'
import { Cockpit, useRoom, Widget } from './cockpit'

function Slot({ id, h, interactive = false }: { id: Parameters<typeof Widget>[0]['id']; h: number; interactive?: boolean }) {
  const [ref, room] = useRoom<HTMLDivElement>()
  return (
    <div ref={ref} className="mad-slot" style={{ height: h }}>
      {room.w > 0 && <Widget id={id} w={room.w} h={h} skin="hud" interactive={interactive} />}
    </div>
  )
}

export function AdaptiveShowcase({ ship }: { ship: DesktopShip | null }) {
  const t = useT()
  const [job, setJob] = useState<'mining' | 'salvage'>('mining')
  const [ctx, setCtx] = useState<'ship' | 'ground' | 'foot'>('ship')

  return (
    <div className="mad">
      {/* 1. 3D Quantum Travel */}
      <article className="mad-card mad-card--qt">
        <div className="mad-head">
          <p className="eyebrow">{t('Effets temps réel')}</p>
          <h3>{t('Saut Quantum en 3D')}</h3>
          <p>{t('Dès le spooling, l’hologramme passe en vue arrière fixe avec tunnel Quantum, destination et ETA en direct.')}</p>
        </div>
        <Cockpit ship={ship} t0={40} className="mad-stage">
          <div className="mad-qt-stack">
            <Slot id="shipHolo" h={240} interactive />
            <Slot id="quantum" h={112} />
          </div>
        </Cockpit>
      </article>

      {/* 2. Real SC Modular 3D Pilot + Worn Gear */}
      <article className="mad-card mad-card--pilot">
        <div className="mad-head">
          <p className="eyebrow">{t('À pied & FPS')}</p>
          <h3>{t('Ton personnage 3D et son équipement')}</h3>
          <p>{t('Armure, casque, sac à dos, armes équipées et blessures T1–T3 lus en direct dans le jeu, sans rien saisir à la main.')}</p>
        </div>
        <Cockpit ship={ship} t0={18} demo={{ foot: true }} className="mad-stage">
          <div className="mad-pilot-grid">
            <Slot id="bodyHolo" h={364} interactive />
            <div className="mad-pilot-side">
              <Slot id="gear" h={228} />
              <Slot id="vitals" h={124} />
            </div>
          </div>
        </Cockpit>
      </article>

      {/* 3. Context-Adaptive Salvage & Mining */}
      <article className="mad-card mad-card--wide mad-card--job">
        <div className="mad-head mad-head--row">
          <div>
            <p className="eyebrow">{t('Couches conditionnelles intelligentes')}</p>
            <h3>{t('Un seul onglet Salvage ou Minage : il s’adapte à ton siège')}</h3>
            <p>
              {t(
                'Tu restes sur ton onglet métier en sortant du cockpit ou en montant dans un ROC : les widgets de vaisseau, de véhicule terrestre et à pied partagent les mêmes cases et permutent tout seuls.',
              )}
            </p>
          </div>
          <div className="mad-switches">
            <div className="mad-seg" role="group" aria-label={t('Métier')}>
              <button type="button" className={job === 'mining' ? 'is-on' : undefined} onClick={() => setJob('mining')}>
                <Glyph name="g-drill" size={14} /> {t('Minage')}
              </button>
              <button type="button" className={job === 'salvage' ? 'is-on' : undefined} onClick={() => setJob('salvage')}>
                <Glyph name="g-salvage" size={14} /> {t('Salvage')}
              </button>
            </div>
            <div className="mad-seg" role="group" aria-label={t('Contexte')}>
              <button type="button" className={ctx === 'ship' ? 'is-on' : undefined} onClick={() => setCtx('ship')}>
                <Glyph name="g-hull" size={14} /> {t('En vaisseau')}
              </button>
              <button type="button" className={ctx === 'ground' ? 'is-on' : undefined} onClick={() => setCtx('ground')}>
                <Glyph name="g-ground" size={14} /> {t('Véhicule')}
              </button>
              <button type="button" className={ctx === 'foot' ? 'is-on' : undefined} onClick={() => setCtx('foot')}>
                <Glyph name="g-person" size={14} /> {t('À pied')}
              </button>
            </div>
          </div>
        </div>

        <Cockpit
          key={`${job}-${ctx}`}
          ship={ship}
          t0={18}
          demo={ctx === 'ground' ? { ground: true } : ctx === 'foot' ? { foot: true } : undefined}
          className="mad-stage"
        >
          <div className="mad-job-grid">
            {ctx === 'ship' && (
              <>
                <Slot id={job === 'mining' ? 'miningScan' : 'salvage'} h={230} interactive />
                <Slot id="shipHolo" h={230} interactive />
                <Slot id={job === 'mining' ? 'refinery' : 'shipWheel'} h={230} interactive />
              </>
            )}
            {ctx === 'ground' && (
              <>
                <Slot id={job === 'mining' ? 'groundMining' : 'groundControls'} h={230} interactive />
                <Slot id="shipHolo" h={230} interactive />
                <Slot id={job === 'mining' ? 'groundSpeed' : 'groundArmor'} h={230} />
              </>
            )}
            {ctx === 'foot' && (
              <>
                <Slot id={job === 'mining' ? 'groundMining' : 'gear'} h={230} interactive />
                <Slot id="bodyHolo" h={230} interactive />
                <Slot id={job === 'mining' ? 'vitals' : 'cardio'} h={230} />
              </>
            )}
          </div>
        </Cockpit>
      </article>
    </div>
  )
}
