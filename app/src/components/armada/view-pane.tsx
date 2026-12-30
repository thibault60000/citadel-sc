'use client'

import { useMemo } from 'react'
import { Icon } from '@/components/icon'
import { useT } from '@/i18n/client'
import { renderOf } from '@/lib/armada/entries'
import { GROUPS, LABEL_SIZES, LABELS, newId, SCALES, SORTS, type Scene } from '@/lib/armada/model'
import { VIEW_IDS } from '@/lib/fleet/media'
import { Hint, Pick, Section, Seg, thumb, Toggle } from './controls'
import { GROUP_ICON, GROUP_LABEL, LABELS_LABEL, SCALE_HINT, SCALE_LABEL, SIZE_LABEL, SORT_ICON, SORT_LABEL, VIEW_LABEL, VIEW_SHORT } from './labels'
import type { PanelProps } from './panel'

// « Vue » tab (side, size, order and captions of the ships)
export function ViewPane({ p }: { p: PanelProps }) {
  const t = useT()
  const { scene, patch } = p
  const flat = scene.view === 'top' || scene.view === 'bottom'
  // each side shown on the scene's largest ship that FleetYards has drawn
  const sample = useMemo(() => {
    const drawn = p.entries.filter((e) => Object.keys(p.media.get(e.ship.slug)?.flight ?? {}).length)
    return drawn.sort((a, b) => b.len - a.len)[0] ?? null
  }, [p.entries, p.media])
  const sm = sample ? p.media.get(sample.ship.slug) : undefined
  return (
    <>
      <Section title={t('Angle de vue')}>
        <div className="arm-angles" role="radiogroup" aria-label={t('Angle de vue')}>
          {VIEW_IDS.map((id) => {
            const src = thumb(renderOf(sm, id, scene.landed)?.render[0])
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={scene.view === id}
                aria-label={t(VIEW_LABEL[id])}
                title={t(VIEW_LABEL[id])}
                className={scene.view === id ? 'is-on' : ''}
                onClick={() => patch({ view: id })}
              >
                <span className="arm-angle-pic">{src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <Icon name="i-ship" size={18} />}</span>
                <small aria-hidden="true">{t(VIEW_SHORT[id])}</small>
              </button>
            )
          })}
        </div>
        <div className="arm-toggles">
          <Toggle
            checked={scene.landed}
            onChange={(landed) => patch({ landed })}
            label={t('Posés, train sorti')}
            hint={t('Ailes repliées : la taille des vaisseaux au sol.')}
          />
          {flat ? <Toggle checked={scene.noseUp} onChange={(noseUp) => patch({ noseUp })} label={t('Nez vers le haut')} /> : null}
        </div>
      </Section>

      {p.simple ? null : (
        <Section title={t('Échelle')}>
          <Seg
            label={t('Échelle')}
            value={scene.scale}
            onChange={(scale) => patch({ scale })}
            options={SCALES.map((id) => ({ id, label: t(SCALE_LABEL[id]) }))}
          />
          <Hint>{t(SCALE_HINT[scene.scale])}</Hint>
        </Section>
      )}

      {p.simple && scene.arrange !== 'free' ? null : (
        <Section
          title={t('Disposition')}
          aside={
            scene.arrange === 'free' ? (
              <button type="button" className="arm-link" onClick={p.tidy}>
                {t('Ranger automatiquement')}
              </button>
            ) : null
          }
        >
          {scene.arrange === 'free' ? (
            <>
              <Hint>{t('Disposition libre : chaque vaisseau reste où tu l’as posé.')}</Hint>
              <label className="arm-range">
                <span>{t('Taille des vaisseaux')}</span>
                <input
                  type="range"
                  min={-3}
                  max={3}
                  step={0.02}
                  value={Math.log2(scene.zoom / 4)}
                  onChange={(e) => patch({ zoom: Math.round(4 * 2 ** Number(e.target.value) * 1000) / 1000 }, 'zoom')}
                />
              </label>
            </>
          ) : (
            <>
              <Pick
                label={t('Ordre')}
                value={scene.sort}
                onChange={(sort) => patch({ sort })}
                options={SORTS.map((id) => ({ id, label: t(SORT_LABEL[id]), icon: SORT_ICON[id] }))}
              />
              <Pick
                label={t('Regrouper')}
                value={scene.groupBy}
                onChange={(groupBy) => patch({ groupBy })}
                options={GROUPS.map((id) => ({ id, label: t(GROUP_LABEL[id]), icon: GROUP_ICON[id] }))}
              />
              {scene.groupBy === 'custom' ? <GroupList scene={scene} patch={patch} /> : null}
              <Hint>{t('Fais glisser un vaisseau sur la scène pour le placer toi-même.')}</Hint>
            </>
          )}
        </Section>
      )}

      <Section title={t('Légendes')}>
        <Seg
          label={t('Légendes')}
          value={scene.labels}
          onChange={(labels) => patch({ labels })}
          options={LABELS.map((id) => ({ id, label: t(LABELS_LABEL[id]) }))}
        />
        {scene.labels !== 'none' && !p.simple ? (
          <div className="arm-sizes" role="radiogroup" aria-label={t('Taille des légendes')}>
            <span>{t('Taille')}</span>
            {LABEL_SIZES.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={scene.labelSize === id}
                className={`arm-size-${id}${scene.labelSize === id ? ' is-on' : ''}`}
                title={t(SIZE_LABEL[id])}
                onClick={() => patch({ labelSize: id })}
              >
                A
              </button>
            ))}
          </div>
        ) : null}
        <div className="arm-toggles" hidden={p.simple}>
          <Toggle
            checked={scene.merge}
            onChange={(merge) => patch({ merge })}
            label={t('Regrouper les doublons')}
            hint={t('Un seul dessin pour deux Gladius, marqué ×2.')}
          />
        </div>
      </Section>
    </>
  )
}

function GroupList({ scene, patch }: { scene: Scene; patch: PanelProps['patch'] }) {
  const t = useT()
  return (
    <div className="arm-groups">
      {scene.groups.map((g) => (
        <div key={g.id} className="arm-text">
          <input
            className="arm-input"
            value={g.name}
            maxLength={40}
            placeholder={t('Nom du groupe')}
            aria-label={t('Nom du groupe')}
            onChange={(e) => patch({ groups: scene.groups.map((x) => (x.id === g.id ? { ...x, name: e.target.value } : x)) }, `group-${g.id}`)}
          />
          <button
            type="button"
            className="arm-icon"
            aria-label={t('Supprimer ce groupe')}
            onClick={() => patch({ groups: scene.groups.filter((x) => x.id !== g.id) })}
          >
            <Icon name="i-trash" size={14} />
          </button>
        </div>
      ))}
      {scene.groups.length < 24 ? (
        <button
          type="button"
          className="arm-link"
          onClick={() => patch({ groups: [...scene.groups, { id: newId(), name: t('Groupe {n}', { n: scene.groups.length + 1 }) }] })}
        >
          + {t('Ajouter un groupe')}
        </button>
      ) : null}
      <Hint>{t('Range ensuite chaque vaisseau dans un groupe depuis l’onglet Vaisseaux, ou en le sélectionnant sur la scène.')}</Hint>
    </div>
  )
}
