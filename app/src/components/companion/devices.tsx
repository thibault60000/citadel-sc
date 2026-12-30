'use client'

// Clean, straight-on real hardware showcase (no distorted CSS 3D tilt):
// - Gaming Monitor (16:9) with live preset switcher (4 MFD, 3D StarMap Levski, Ground Vehicle, Borderless HUD)
// - Corsair Xeneon Edge panoramic touch strip (32:9)
// - PC Case USB display / Trofeo Vision (4:1)
// - Wi-Fi Tablet & Phone side by side
import { useState, type ReactNode } from 'react'
import { ThemePick } from 'citadelle-app/core/components/cockpit/ThemePick'
import { themeOf } from 'citadelle-app/core/components/cockpit/themes'
import { Icon, type IconName } from '@/components/icon'
import { useT } from '@/i18n/client'
import { useInstrumentT } from './instrument-text'
import { msg } from '@/i18n/runtime'
import type { Skin } from 'citadelle-app/core/lib/board'
import type { DesktopShip } from 'citadelle-app/core/lib/pack'
import { MAKER_ACCENTS, SCREEN_PRESETS } from 'citadelle-app/core/lib/scene'
import type { Template } from 'citadelle-app/core/components/cockpit/scenes'
import { Cockpit, LiveScreen } from './cockpit'

import '@/styles/companion-devices.css'

type DeviceId = 'monitor' | 'strip' | 'case' | 'mobile'
type PresetId = 'mfd' | 'map' | 'ground' | 'overlay'

const DEVICES: { id: DeviceId; name: string; sub: string; icon: IconName }[] = [
  { id: 'monitor', name: msg('Moniteur PC'), sub: msg('Overlay ou écran dédié'), icon: 'i-layout' },
  { id: 'strip', name: 'Xeneon Edge', sub: msg('Bandeau tactile 32:9'), icon: 'i-grid' },
  { id: 'case', name: msg('Écran boîtier USB'), sub: 'Trofeo Vision 4:1', icon: 'i-chip' },
  { id: 'mobile', name: msg('Tablette & Mobile'), sub: msg('Par Wi-Fi, sans appli'), icon: 'i-globe' },
]

const PRESETS: { id: PresetId; label: string; template: Template; skin: Skin; borderless?: boolean }[] = [
  { id: 'mfd', label: msg('Poste 4 MFD'), template: 'mfdQuad', skin: 'hud' },
  { id: 'map', label: msg('Carte 3D · Levski'), template: 'map', skin: 'hud' },
  { id: 'ground', label: msg('Véhicule terrestre'), template: 'ground', skin: 'hud' },
  { id: 'overlay', label: msg('Overlay sans bordure'), template: 'hud', skin: 'glass', borderless: true },
]

const PRESET_NAMES: Record<string, string> = {
  fhd: 'Full HD 16:9',
  qhd: 'QHD 16:9',
  uw21: 'Ultrawide 21:9',
  hdp: msg('Fenêtre HD+'),
  hd: msg('Fenêtre HD compacte'),
  xeneon: 'Corsair Xeneon Edge (32:9)',
  trofeo: msg('Trofeo Vision / Boîtier USB (4:1)'),
  bar88: msg('Bandeau 8,8" (4:1)'),
  bar79: msg('Bandeau 7,9" (3,2:1)'),
  ipad13: msg('iPad Pro 13" (paysage)'),
  ipad11: msg('iPad Air / 11" (paysage)'),
  tab10: msg('Tablette 10" (16:10)'),
  mini7: msg('Mini-écran 7"'),
  mini5: msg('Mini-écran 5"'),
  sq: msg('Fenêtre carrée MFD'),
  sm: msg('Petite fenêtre'),
  port1080: msg('Écran portrait 9:16'),
  phone: msg('Smartphone (portrait)'),
}

function HardwareFrame({ kind, label, children }: { kind: 'monitor' | 'strip' | 'case' | 'tablet' | 'phone'; label?: string; children: ReactNode }) {
  return (
    <div className={`hw hw--${kind}`}>
      <div className="hw-chassis">
        {kind === 'phone' && <span className="hw-island" aria-hidden="true" />}
        {kind === 'tablet' && <span className="hw-cam" aria-hidden="true" />}
        <div className="hw-screen">{children}</div>
        {kind === 'monitor' && (
          <div className="hw-chin" aria-hidden="true">
            <span className="hw-led" />
          </div>
        )}
        {kind === 'case' && label && <span className="hw-bay-tag">{label}</span>}
      </div>
      {kind === 'monitor' && (
        <div className="hw-stand" aria-hidden="true">
          <i className="hw-neck" />
          <i className="hw-foot" />
        </div>
      )}
      {kind === 'strip' && <div className="hw-rail" aria-hidden="true" />}
    </div>
  )
}

const SpaceBackdrop = () => <span className="hw-space" aria-hidden="true" />

export function DeviceStage({ ship }: { ship: DesktopShip | null }) {
  const t = useT()
  const [device, setDevice] = useState<DeviceId>('monitor')
  const [preset, setPreset] = useState<PresetId>('mfd')
  const activePreset = PRESETS.find((p) => p.id === preset) ?? PRESETS[0]

  const demoOpts = device === 'monitor' && preset === 'ground' ? { ground: true } : device === 'monitor' && preset === 'map' ? { loc: 'levski' } : undefined

  return (
    <div className="dvs">
      <div className="dvs-tabs" role="tablist" aria-label={t('Appareils compatibles')}>
        {DEVICES.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={device === d.id}
            className={`dvs-tab${device === d.id ? ' is-on' : ''}`}
            onClick={() => setDevice(d.id)}
          >
            <Icon name={d.icon} size={18} />
            <span>
              <b>{t(d.name)}</b>
              <small>{t(d.sub)}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="dvs-stage">
        {device === 'monitor' && (
          <div className="dvs-presets" role="group" aria-label={t('Disposition affichée')}>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`dvs-pill${preset === p.id ? ' is-on' : ''}`}
                aria-pressed={preset === p.id}
                onClick={() => setPreset(p.id)}
              >
                {t(p.label)}
              </button>
            ))}
          </div>
        )}

        <Cockpit key={demoOpts ? `${demoOpts.ground ? 'g' : ''}-${demoOpts.loc ?? ''}` : 'ship'} ship={ship} t0={18} demo={demoOpts} className="dvs-cockpit">
          {device === 'monitor' && (
            <HardwareFrame kind="monitor">
              {activePreset.borderless && <SpaceBackdrop />}
              <LiveScreen
                kind={activePreset.borderless ? 'overlay' : 'display'}
                w={1280}
                h={720}
                template={activePreset.template}
                skin={activePreset.skin}
                borderless={activePreset.borderless}
                noBody
              />
            </HardwareFrame>
          )}

          {device === 'strip' && (
            <div className="dvs-strip-wrap">
              <HardwareFrame kind="strip">
                <LiveScreen kind="display" w={1600} h={450} skin="hud" noBody />
              </HardwareFrame>
              <p className="dvs-caption">
                {t(
                  'Format panoramique 32:9 détecté automatiquement : vitesse, hologramme, boucliers, touches rapides et constantes sur une seule ligne tactile.',
                )}
              </p>
            </div>
          )}

          {device === 'case' && (
            <div className="dvs-case-wrap">
              <div className="hw-pc-shell">
                <span className="hw-pc-mesh" aria-hidden="true" />
                <HardwareFrame kind="case" label="USB · 1920 × 440">
                  <LiveScreen kind="display" w={1920} h={440} skin="hud" noBody />
                </HardwareFrame>
              </div>
              <p className="dvs-caption">
                {t('Écran secondaire USB intégré au boîtier PC : grands chiffres lisibles à distance, bascule automatique entre vaisseau, véhicule et à pied.')}
              </p>
            </div>
          )}

          {device === 'mobile' && (
            <div className="dvs-mobile-wrap">
              <div className="dvs-mobile-pair">
                <HardwareFrame kind="tablet">
                  <LiveScreen kind="display" w={1180} h={820} template="controls" skin="hud" noBody />
                </HardwareFrame>
                <HardwareFrame kind="phone">
                  <LiveScreen kind="display" w={390} h={800} phone="flight" skin="hud" noBody />
                </HardwareFrame>
              </div>
              <p className="dvs-caption">
                {t('Un QR code à scanner depuis l’app sur ton réseau local : transforme une tablette ou un smartphone en pupitre tactile sans rien installer.')}
              </p>
            </div>
          )}
        </Cockpit>

        <div className="dvs-formats">
          <p className="dvs-formats-head">
            <b>{t('{n} formats prédéfinis + fenêtres personnalisées redimensionnables', { n: SCREEN_PRESETS.length })}</b>
            <span>{t('Une fenêtre custom s’ouvre hors plein écran pour la placer et la redimensionner facilement.')}</span>
          </p>
          <ul className="dvs-formats-list">
            {SCREEN_PRESETS.map((p) => (
              <li key={p.id}>
                <span>{t(PRESET_NAMES[p.id] ?? p.name)}</span>
                <em>
                  {p.w}×{p.h}
                </em>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

const MAKER_SAMPLES: { id: string; name: string; color: string | null }[] = [
  { id: 'default', name: 'Thème', color: null },
  { id: 'aegis', name: 'Aegis', color: MAKER_ACCENTS.aegis },
  { id: 'anvil', name: 'Anvil', color: MAKER_ACCENTS.anvil },
  { id: 'crusader', name: 'Crusader', color: MAKER_ACCENTS.crusader },
  { id: 'drake', name: 'Drake', color: MAKER_ACCENTS.drake },
  { id: 'origin', name: 'Origin', color: MAKER_ACCENTS.origin },
  { id: 'rsi', name: 'RSI', color: MAKER_ACCENTS.rsi },
  { id: 'argo', name: 'Argo', color: MAKER_ACCENTS.argo },
  { id: 'tumbril', name: 'Tumbril', color: MAKER_ACCENTS.tumbril },
]

export function ThemeStage() {
  const t = useT()
  const it = useInstrumentT()
  const [skin, setSkin] = useState<Skin>('hud')
  const [borderless, setBorderless] = useState(false)
  const [maker, setMaker] = useState<string>('default')
  const theme = themeOf(skin)
  const accent = MAKER_SAMPLES.find((m) => m.id === maker)?.color ?? null
  return (
    <div className="dvt">
      <div className="dvt-screen">
        <HardwareFrame kind="monitor">
          {borderless && <SpaceBackdrop />}
          <LiveScreen
            kind={borderless ? 'overlay' : 'display'}
            w={1280}
            h={720}
            template={borderless ? 'hud' : 'mfdQuad'}
            skin={skin}
            borderless={borderless}
            accent={accent}
            noBody
          />
        </HardwareFrame>
      </div>
      <div className="dvt-pick">
        <p className="dvt-name" aria-live="polite">
          <b>{it(theme.name)}</b> {it(theme.hint)}
        </p>
        <ThemePick t={it} value={skin} onPick={setSkin} />
        <div className="dvt-makers" role="group" aria-label={t('Teinte automatique par constructeur')}>
          <span className="dvt-makers-lbl">{t('Teinte constructeur')}</span>
          <div className="dvt-makers-list">
            {MAKER_SAMPLES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`dvt-maker${maker === m.id ? ' is-on' : ''}`}
                aria-pressed={maker === m.id}
                onClick={() => setMaker(m.id)}
              >
                <i style={{ background: m.color ?? 'var(--cyan)' }} aria-hidden="true" />
                {t(m.name)}
              </button>
            ))}
          </div>
        </div>
        <div className="dvt-opts">
          <button type="button" className={`dvt-toggle${borderless ? ' is-on' : ''}`} aria-pressed={borderless} onClick={() => setBorderless((v) => !v)}>
            <i aria-hidden="true" />
            <span>{t('Mode HUD flottant sans bordures')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
