'use client'

// Curated best-of feature showcases for /companion:
// 1. Live 3D StarMap (Stanton, Pyro, Nyx — Delamar / Levski)
// 2. Real-time Notifications & Tactical Warnings (interactive ThreatBanner + HUD Friend/Beacon toasts)
// 3. Multi-Contracts Tracker & Com-Links (Contract + ShipWheel + EventLog)
// 4. Dedicated Ground Vehicle Mode (Cyclone km/h, Blindage, Commandes, Console ROC)
import { useState } from 'react'
import { Glyph } from 'citadelle-app/core/components/cockpit/glyphs'
import { useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import type { DesktopShip } from 'citadelle-app/core/lib/pack'
import { Cockpit, useRoom, Widget } from './cockpit'

import '@/styles/companion-highlights.css'

type AlertDemo = 'ok' | 'missile' | 'shields' | 'oxygen'

const ALERT_PRESETS: {
  id: AlertDemo
  tab: string
  level: 'ok' | 'critical' | 'major'
  label: string
  glyph: 'g-check' | 'g-missile' | 'g-noshield' | 'g-helmet'
}[] = [
  { id: 'ok', tab: msg('Nominal'), level: 'ok', label: msg('SYSTÈMES NOMINAUX'), glyph: 'g-check' },
  { id: 'missile', tab: msg('Missile'), level: 'critical', label: msg('MISSILE EN APPROCHE'), glyph: 'g-missile' },
  { id: 'shields', tab: msg('Boucliers'), level: 'major', label: msg('BOUCLIERS À ZÉRO'), glyph: 'g-noshield' },
  { id: 'oxygen', tab: msg('Casque / O₂'), level: 'critical', label: msg('CASQUE / OXYGÈNE'), glyph: 'g-helmet' },
]

function LiveBox({ id, h, interactive = false, text }: { id: Parameters<typeof Widget>[0]['id']; h: number; interactive?: boolean; text?: string }) {
  const [ref, room] = useRoom<HTMLDivElement>()
  return (
    <div ref={ref} className="cmf-box" style={{ height: h }}>
      {room.w > 0 && <Widget id={id} w={room.w} h={h} skin="hud" interactive={interactive} text={text} />}
    </div>
  )
}

function NotificationDemo() {
  const t = useT()
  const [alertId, setAlertId] = useState<AlertDemo>('missile')
  const [friendState, setFriendState] = useState<'pending' | 'accepted' | 'declined'>('pending')
  const [beaconAck, setBeaconAck] = useState(false)
  const alert = ALERT_PRESETS.find((a) => a.id === alertId) ?? ALERT_PRESETS[0]

  return (
    <div className="cmf-notif-stage">
      <div className="cmf-alert-bar">
        <div className="cmf-alert-tabs" role="group" aria-label={t('Tester une alerte tactique')}>
          {ALERT_PRESETS.map((a) => (
            <button key={a.id} type="button" className={alertId === a.id ? 'is-on' : undefined} onClick={() => setAlertId(a.id)}>
              {t(a.tab)}
            </button>
          ))}
        </div>
        <div className={`wd-threat is-${alert.level} cmf-threat-preview`} role="status">
          <Glyph name={alert.glyph} size={18} />
          <strong>{t(alert.label)}</strong>
        </div>
      </div>

      <div className="cmf-toasts">
        <div className="cmf-toast">
          <Glyph name="g-friends" size={18} />
          <div className="cmf-toast-txt">
            <small>{t('DEMANDE D’AMI')}</small>
            <b>Orion_K</b>
            <span>{t('Shubin SMO-10 · Daymar')}</span>
          </div>
          {friendState === 'pending' ? (
            <div className="cmf-toast-acts">
              <button type="button" className="is-yes" onClick={() => setFriendState('accepted')}>
                {t('Accepter')}
              </button>
              <button type="button" onClick={() => setFriendState('declined')}>
                {t('Refuser')}
              </button>
            </div>
          ) : (
            <button type="button" className="cmf-toast-done" onClick={() => setFriendState('pending')}>
              {friendState === 'accepted' ? t('Ami ajouté ✓') : t('Refusée · Revoir')}
            </button>
          )}
        </div>

        <div className="cmf-toast is-warn">
          <Glyph name="g-beacon" size={18} />
          <div className="cmf-toast-txt">
            <small>{t('BALISE DE DÉTRESSE')}</small>
            <b>Kestrel-7 · Cutlass Black</b>
            <span>{t('Épave Daymar · Secours demandé')}</span>
          </div>
          <button type="button" className={beaconAck ? 'cmf-toast-done' : 'is-warn-btn'} onClick={() => setBeaconAck((v) => !v)}>
            {beaconAck ? t('Route prête ✓') : t('Tracer route')}
          </button>
        </div>

        <div className="cmf-toast is-danger">
          <Glyph name="g-danger" size={18} />
          <div className="cmf-toast-txt">
            <small>{t('SIGNALEMENT ESCADRE')}</small>
            <b>{t('Interdiction Quantum · Yela')}</b>
            <span>{t('Évitement proposé automatiquement sur la carte 3D')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function FeatureHighlights({ ship }: { ship: DesktopShip | null }) {
  const t = useT()

  return (
    <div className="cmf">
      {/* 1. Real-time 3D StarMap */}
      <article className="cmf-card cmf-card--wide">
        <div className="cmf-head">
          <div>
            <p className="eyebrow">{t('Navigation · Stanton, Pyro, Nyx')}</p>
            <h3>{t('Carte stellaire 3D temps réel & routage Quantum')}</h3>
            <p>
              {t(
                'Planètes en relief, stations 3D, calcul d’itinéraire multi-sauts selon ton moteur Quantum, suivi de ta position directe (Levski, Orison, Seraphim…) et contournement des zones dangereuses signalées.',
              )}
            </p>
          </div>
          <ul className="cmf-tags">
            <li>{t('3 systèmes · 140+ lieux')}</li>
            <li>{t('Routes multi-sauts & ETA')}</li>
            <li>{t('Panneau latéral escamotable')}</li>
          </ul>
        </div>
        <Cockpit ship={ship} t0={18} demo={{ loc: 'levski' }} className="cmf-stage">
          <LiveBox id="starMap" h={430} interactive />
        </Cockpit>
      </article>

      {/* 2 & 3. Notifications + Multi-Contracts & Com-Links */}
      <div className="cmf-pair">
        <article className="cmf-card">
          <div className="cmf-head">
            <div>
              <p className="eyebrow">{t('Alertes & Social')}</p>
              <h3>{t('Notifications en jeu & alertes tactiques')}</h3>
              <p>
                {t(
                  'Demandes d’amis, invitations d’escouade et balises s’affichent en bandeau discret sans quitter le jeu. Les alertes critiques (missile, boucliers, casque, pull-up) combinent bandeau HUD, bips et voix.',
                )}
              </p>
            </div>
          </div>
          <Cockpit ship={ship} t0={18} className="cmf-stage">
            <NotificationDemo />
          </Cockpit>
        </article>

        <article className="cmf-card">
          <div className="cmf-head">
            <div>
              <p className="eyebrow">{t('Missions & Comms')}</p>
              <h3>{t('Contrats multi-objectifs & Com-Links')}</h3>
              <p>
                {t(
                  'Épingle ton contrat prioritaire, suis chaque étape et le chrono restant, et déclenche ATC, Hail, amarrage, portes ou ping radar automatique en un clic.',
                )}
              </p>
            </div>
          </div>
          <Cockpit ship={ship} t0={18} className="cmf-stage">
            <div className="cmf-stack">
              <LiveBox id="contract" h={210} interactive />
              <LiveBox id="shipWheel" h={175} interactive />
            </div>
          </Cockpit>
        </article>
      </div>

      {/* 4. Dedicated Ground Vehicle Mode */}
      <article className="cmf-card cmf-card--wide cmf-card--ground">
        <div className="cmf-head">
          <div>
            <p className="eyebrow">{t('Nouveau · Détection automatique')}</p>
            <h3>{t('Mode véhicule terrestre dédié')}</h3>
            <p>
              {t(
                'Cyclone, Ursa, Nova, Storm, Ballista, ROC, ATLS, motos gravlev : l’app distingue ton véhicule terrestre du vaisseau et du jeu à pied, et affiche ses propres widgets (vitesse km/h, blindage, commandes sol, console minage ROC).',
              )}
            </p>
          </div>
          <ul className="cmf-tags cmf-tags--amber">
            <li>{t('Bascule auto Vaisseau / Véhicule / À pied')}</li>
            <li>{t('Compteur km/h & Boost')}</li>
            <li>{t('Console ROC · RS base 620')}</li>
          </ul>
        </div>
        <Cockpit ship={ship} t0={18} demo={{ ground: true }} className="cmf-stage">
          <div className="cmf-ground-grid">
            <div className="cmf-ground-top">
              <LiveBox id="groundStrip" h={70} />
            </div>
            <LiveBox id="groundSpeed" h={215} />
            <LiveBox id="groundArmor" h={215} />
            <LiveBox id="groundControls" h={245} interactive />
            <LiveBox id="groundMining" h={245} interactive />
          </div>
        </Cockpit>
      </article>
    </div>
  )
}
