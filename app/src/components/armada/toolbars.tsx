'use client'

import { useState, type Dispatch, type SetStateAction } from 'react'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { Select } from '@/components/select'
import { useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { currentLang } from '@/i18n/runtime'
import type { Entry } from '@/lib/armada/entries'
import { reshaped } from '@/lib/armada/frames'
import { ACCENT_IDS, ACCENTS, MAX_FRAMES, MAX_SCENES, type Scene, type SceneFrame } from '@/lib/armada/model'
import { addScene, openScene, removeScene } from '@/lib/armada/store'
import type { FleetShip } from '@/lib/fleet/model'
import { addShips } from '@/lib/fleet/store'
import { nb } from '@/lib/ui'
import type { SceneEditing } from './editing'
import { ACCENT_LABEL } from './labels'

// the bar above the stage (scenes, undo, workshop, export) and the tools for what is selected on it

export function ArmadaBar({
  scene,
  scenes,
  viewer,
  studio,
  phone,
  full,
  owner,
  ships,
  entries,
  canUndo,
  canRedo,
  undo,
  redo,
  panelOpen,
  setPanelOpen,
  setStudio,
  toggleFull,
  setSharing,
  setSelected,
  patch,
}: {
  scene: Scene
  scenes: Scene[]
  viewer: boolean
  studio: boolean
  phone: boolean
  full: boolean
  owner: string
  ships: FleetShip[]
  entries: Entry[]
  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void
  panelOpen: boolean
  setPanelOpen: Dispatch<SetStateAction<boolean>>
  setStudio: (on: boolean) => void
  toggleFull: () => void
  setSharing: (on: boolean) => void
  setSelected: (ids: string[]) => void
  patch: SceneEditing['patch']
}) {
  const t = useT()
  const [taken, setTaken] = useState(false)
  const site = siteName(currentLang())

  return (
    <div className="arm-bar">
      {studio ? (
        <Link href="/" className="arm-home" title={t('Revenir à {site}', { site })}>
          <Icon name="i-chevron" size={14} /> <span>{t('Revenir à {site}', { site })}</span>
        </Link>
      ) : null}
      {viewer ? (
        <p className="arm-guest">
          <b>{scene.title || t('Une scène partagée')}</b>
          {owner ? <span className="muted">{t('partagée par {owner}', { owner })}</span> : null}
        </p>
      ) : (
        <div className="arm-scenes">
          {phone && scenes.length < 2 ? null : (
            <Select
              className="arm-select"
              aria-label={t('Scène')}
              value={scene.id}
              onChange={(v) => (openScene(v), setSelected([]))}
              options={scenes.map((s, i) => ({ value: s.id, label: s.name || t('Scène {n}', { n: i + 1 }), icon: 'i-layout' as const }))}
            />
          )}
          {phone ? null : (
            <input
              className="arm-input arm-scene-name"
              value={scene.name}
              maxLength={40}
              aria-label={t('Nom de la scène')}
              placeholder={t('Nom de la scène')}
              onChange={(e) => patch({ name: e.target.value }, 'name')}
            />
          )}
          {scenes.length < MAX_SCENES && !phone ? (
            <>
              <button type="button" className="btn btn--ghost" onClick={() => (addScene(undefined, t('Scène {n}', { n: scenes.length + 1 })), setSelected([]))}>
                {t('Nouvelle')}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => (addScene(scene, t('{name} (copie)', { name: scene.name || t('Scène') })), setSelected([]))}
              >
                {t('Dupliquer')}
              </button>
            </>
          ) : null}
          {scenes.length > 1 && !phone ? (
            <button
              type="button"
              className="arm-icon"
              aria-label={t('Supprimer cette scène')}
              title={t('Supprimer cette scène')}
              onClick={() => window.confirm(t('Supprimer cette scène ?')) && (removeScene(scene.id), setSelected([]))}
            >
              <Icon name="i-trash" size={15} />
            </button>
          ) : null}
        </div>
      )}
      <div className="arm-actions">
        {viewer ? (
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                // the scene carries its ships, so it becomes one of this visitor's scenes
                addScene(scene, scene.title || t('Scène partagée'))
                window.location.assign(window.location.pathname)
              }}
            >
              <Icon name="i-layout" size={15} /> {t('Reprendre cette scène')}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={taken}
              onClick={() => {
                addShips(ships.map(({ slug, nickname, paint }) => ({ slug, nickname, origin: null, build: null, ...(paint ? { paint } : {}) })))
                setTaken(true)
              }}
            >
              <Icon name={taken ? 'i-check' : 'i-download'} size={15} /> {taken ? t('Ajoutés à ta flotte') : t('Ajouter à ma flotte')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="arm-icon" disabled={!canUndo} aria-label={t('Annuler')} title={t('Annuler (Ctrl+Z)')} onClick={undo}>
              <Icon name="i-undo" size={15} />
            </button>
            <button
              type="button"
              className="arm-icon arm-redo"
              disabled={!canRedo}
              aria-label={t('Rétablir')}
              title={t('Rétablir (Ctrl+Maj+Z)')}
              onClick={redo}
            >
              <Icon name="i-undo" size={15} />
            </button>
            {studio && !full ? (
              <button type="button" className="btn btn--ghost" onClick={() => setStudio(false)} title={t('Revenir à la page, avec le menu du site')}>
                {t('Quitter l’atelier')}
              </button>
            ) : null}
            {!studio && !phone ? (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setStudio(true)}
                title={t('Toute la fenêtre pour ta scène, sans le menu du site')}
              >
                <Icon name="i-layout" size={15} /> {t('Atelier')}
              </button>
            ) : null}
            {studio ? (
              <button type="button" className="btn btn--ghost arm-wideonly" aria-pressed={!panelOpen} onClick={() => setPanelOpen((o) => !o)}>
                {panelOpen ? t('Masquer les réglages') : t('Réglages')}
              </button>
            ) : null}
          </>
        )}
        <button type="button" className="btn btn--ghost arm-wideonly" onClick={toggleFull}>
          {full ? t('Quitter le plein écran') : t('Plein écran')}
        </button>
        <button type="button" className="btn" onClick={() => setSharing(true)} disabled={!entries.length}>
          <Icon name="i-share" size={15} /> {viewer ? t('Exporter') : t('Exporter et partager')}
        </button>
      </div>
    </div>
  )
}

export function ShipTools({
  scene,
  picked,
  byId,
  extraIds,
  phone,
  edit,
}: {
  scene: Scene
  // the selected ships, without texts and frames
  picked: string[]
  byId: Map<string, Entry>
  extraIds: Set<string>
  phone: boolean
  edit: SceneEditing
}) {
  const t = useT()
  const { patchShips, idsOf, resize, stack, align, frameSelection, removeExtra } = edit
  const one = picked.length === 1 ? byId.get(picked[0]) : undefined
  const sized = picked.some((id) => scene.ships[id]?.s)

  return (
    <div className="arm-tools" role="toolbar" aria-label={t('Vaisseaux sélectionnés')}>
      <b>{one ? one.name : nb(picked.length, 'vaisseau sélectionné', 'vaisseaux sélectionnés')}</b>
      <button
        type="button"
        className="btn btn--ghost"
        onClick={() => patchShips(idsOf(picked), { flip: picked.every((id) => scene.ships[id]?.flip) ? undefined : true })}
      >
        <Icon name="i-swap" size={14} /> {t('Retourner')}
      </button>
      <span className="arm-align" role="group" aria-label={t('Taille')}>
        <button type="button" title={t('Plus petit (plus loin)')} aria-label={t('Plus petit (plus loin)')} onClick={() => resize(1 / 1.12)}>
          −
        </button>
        <button type="button" title={t('Plus grand (plus près)')} aria-label={t('Plus grand (plus près)')} onClick={() => resize(1.12)}>
          +
        </button>
        {sized ? (
          <button type="button" className="arm-align-text" title={t('Revenir à l’échelle de la scène')} onClick={() => resize(0)}>
            1:1
          </button>
        ) : null}
      </span>
      {scene.arrange === 'free' && !phone ? (
        <>
          <button type="button" className="btn btn--ghost" onClick={() => stack(true)}>
            {t('Devant')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => stack(false)}>
            {t('Derrière')}
          </button>
        </>
      ) : null}
      {picked.length > 1 && !phone ? (
        <span className="arm-align" role="group" aria-label={t('Aligner')}>
          <button type="button" title={t('Aligner à gauche')} aria-label={t('Aligner à gauche')} onClick={() => align('left')}>
            ⇤
          </button>
          <button type="button" title={t('Centrer horizontalement')} aria-label={t('Centrer horizontalement')} onClick={() => align('cx')}>
            ↔
          </button>
          <button type="button" title={t('Aligner à droite')} aria-label={t('Aligner à droite')} onClick={() => align('right')}>
            ⇥
          </button>
          <button type="button" title={t('Aligner en haut')} aria-label={t('Aligner en haut')} onClick={() => align('top')}>
            ⤒
          </button>
          <button type="button" title={t('Centrer verticalement')} aria-label={t('Centrer verticalement')} onClick={() => align('cy')}>
            ↕
          </button>
          <button type="button" title={t('Aligner les quilles')} aria-label={t('Aligner les quilles')} onClick={() => align('bottom')}>
            ⤓
          </button>
          {picked.length > 2 ? (
            <>
              <button
                type="button"
                title={t('Espacer régulièrement en largeur')}
                aria-label={t('Espacer régulièrement en largeur')}
                onClick={() => align('spreadX')}
              >
                ⋯
              </button>
              <button
                type="button"
                title={t('Espacer régulièrement en hauteur')}
                aria-label={t('Espacer régulièrement en hauteur')}
                onClick={() => align('spreadY')}
              >
                ⋮
              </button>
            </>
          ) : null}
        </span>
      ) : null}
      {scene.frames.length < MAX_FRAMES && !phone ? (
        <span className="arm-align" role="group" aria-label={t('Encadrer')}>
          <button type="button" className="arm-align-text" title={t('Encadrer dans un rectangle')} onClick={() => frameSelection('rect')}>
            ▭ {t('Encadrer')}
          </button>
          <button type="button" title={t('Encadrer dans un rond')} aria-label={t('Encadrer dans un rond')} onClick={() => frameSelection('round')}>
            ◯
          </button>
        </span>
      ) : null}
      {scene.groupBy === 'custom' && scene.groups.length && !phone ? (
        <Select
          size="sm"
          className="arm-select"
          aria-label={t('Groupe')}
          value=""
          placeholder={t('Ranger dans…')}
          icon="i-bookmark"
          onChange={(v) => patchShips(idsOf(picked), { group: v === '-' ? undefined : v })}
          options={[
            ...scene.groups.map((g) => ({ value: g.id, label: g.name, icon: 'i-bookmark' as const })),
            { value: '-', label: t('Aucun groupe'), icon: 'i-undo' as const },
          ]}
        />
      ) : null}
      {picked.every((id) => extraIds.has(id)) ? (
        <button type="button" className="btn btn--ghost" onClick={() => removeExtra(idsOf(picked))}>
          <Icon name="i-trash" size={14} /> {t('Retirer')}
        </button>
      ) : (
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() =>
            patchShips(
              idsOf(picked).filter((id) => !extraIds.has(id)),
              { hidden: true },
            )
          }
        >
          <Icon name="i-eye-off" size={14} /> {t('Masquer')}
        </button>
      )}
    </div>
  )
}

export function FrameTools({
  scene,
  framed,
  edit,
  setSelected,
}: {
  scene: Scene
  framed: SceneFrame[]
  edit: SceneEditing
  setSelected: (ids: string[]) => void
}) {
  const t = useT()
  const { commit, patch, patchFrames } = edit
  const oneFrame = framed.length === 1 ? framed[0] : undefined
  const frameIds = framed.map((f) => f.id)

  return (
    <div className="arm-tools" role="toolbar" aria-label={t('Cadres sélectionnés')}>
      <b>{oneFrame ? t('Cadre') : nb(framed.length, 'cadre sélectionné', 'cadres sélectionnés')}</b>
      {oneFrame ? (
        <input
          key={oneFrame.id}
          className="arm-input arm-frame-label"
          autoFocus={!oneFrame.label}
          value={oneFrame.label}
          maxLength={60}
          placeholder={t('Légende (facultative)')}
          aria-label={t('Légende du cadre')}
          onChange={(e) => patchFrames([oneFrame.id], { label: e.target.value }, `frame-${oneFrame.id}`)}
        />
      ) : null}
      <span className="arm-align" role="radiogroup" aria-label={t('Forme')}>
        {(['rect', 'round'] as const).map((shape) => (
          <button
            key={shape}
            type="button"
            role="radio"
            aria-checked={framed.every((f) => f.shape === shape)}
            className={framed.every((f) => f.shape === shape) ? 'is-on' : ''}
            title={shape === 'rect' ? t('Rectangle') : t('Rond')}
            aria-label={shape === 'rect' ? t('Rectangle') : t('Rond')}
            onClick={() => commit({ ...scene, frames: scene.frames.map((f) => (frameIds.includes(f.id) ? reshaped(f, shape) : f)) })}
          >
            {shape === 'rect' ? '▭' : '◯'}
          </button>
        ))}
      </span>
      <button
        type="button"
        className="btn btn--ghost"
        aria-pressed={framed.every((f) => f.dashed)}
        onClick={() => patchFrames(frameIds, { dashed: framed.every((f) => f.dashed) ? undefined : true })}
      >
        {t('Pointillés')}
      </button>
      <span className="arm-accents arm-frame-colors" role="radiogroup" aria-label={t('Couleur')}>
        {ACCENT_IDS.map((id) => {
          const on = framed.every((f) => (f.color ?? scene.accent) === id)
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              className={on ? 'is-on' : ''}
              aria-label={t(ACCENT_LABEL[id])}
              title={t(ACCENT_LABEL[id])}
              style={{ '--dot': ACCENTS[id] }}
              onClick={() => patchFrames(frameIds, { color: id === scene.accent ? undefined : id })}
            />
          )
        })}
      </span>
      <button
        type="button"
        className="btn btn--ghost"
        onClick={() => (patch({ frames: scene.frames.filter((f) => !frameIds.includes(f.id)) }), setSelected([]))}
      >
        <Icon name="i-trash" size={14} /> {t('Supprimer')}
      </button>
    </div>
  )
}
