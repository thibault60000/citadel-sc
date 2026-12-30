'use client'

import { Icon } from '@/components/icon'
import { useT } from '@/i18n/client'
import { ACCENT_IDS, ACCENTS, FORMAT_IDS, FORMATS, MAX_FRAMES, newId } from '@/lib/armada/model'
import { Hint, Section, Toggle } from './controls'
import { ACCENT_LABEL, BG_FAMILIES, BG_LABEL, FORMAT_HINT } from './labels'
import type { PanelProps } from './panel'

// « Image » tab (format, background, texts)
export function PicturePane({ p }: { p: PanelProps }) {
  const t = useT()
  const { scene, patch } = p
  return (
    <>
      <Section
        title={t('Format')}
        aside={
          <span className="arm-sec-meta">
            {FORMATS[scene.format].w} × {FORMATS[scene.format].h}
          </span>
        }
      >
        <div className="arm-formats" role="radiogroup" aria-label={t('Format')}>
          {FORMAT_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={scene.format === id}
              className={scene.format === id ? 'is-on' : ''}
              onClick={() => patch({ format: id })}
            >
              <i style={{ aspectRatio: `${FORMATS[id].w} / ${FORMATS[id].h}` }} aria-hidden="true" />
              <b>{FORMATS[id].ratio}</b>
              <small>{t(FORMAT_HINT[id])}</small>
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('Fond')}>
        {BG_FAMILIES.map((f) => (
          <div key={f.label} className="arm-bg-family">
            <span>{t(f.label)}</span>
            <div className="arm-swatches" role="radiogroup" aria-label={t(f.label)}>
              {f.ids.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={scene.bg === id}
                  className={`arm-bg arm-bg--${id}${scene.bg === id ? ' is-on' : ''}`}
                  title={t(BG_LABEL[id])}
                  onClick={() => patch({ bg: id })}
                >
                  <span>{t(BG_LABEL[id])}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="arm-accents" role="radiogroup" aria-label={t('Couleur')}>
          <span>{t('Couleur')}</span>
          {ACCENT_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={scene.accent === id}
              className={scene.accent === id ? 'is-on' : ''}
              aria-label={t(ACCENT_LABEL[id])}
              title={t(ACCENT_LABEL[id])}
              style={{ '--dot': ACCENTS[id] }}
              onClick={() => patch({ accent: id })}
            />
          ))}
        </div>
      </Section>

      <Section title={t('Titre')}>
        <input
          className="arm-input"
          value={scene.title}
          maxLength={60}
          placeholder={t('Le nom de ta flotte')}
          aria-label={t('Titre')}
          onChange={(e) => patch({ title: e.target.value }, 'title')}
        />
        <input
          className="arm-input"
          value={scene.subtitle}
          maxLength={80}
          placeholder={t('Sous-titre : ton pseudo, ton organisation…')}
          aria-label={t('Sous-titre')}
          onChange={(e) => patch({ subtitle: e.target.value }, 'subtitle')}
        />
      </Section>

      {p.simple ? null : (
        <>
          <Section title={t('Sur l’image')}>
            <div className="arm-toggles">
              <Toggle checked={scene.halo} onChange={(halo) => patch({ halo })} label={t('Halo lumineux')} hint={t('Une lueur autour de chaque vaisseau.')} />
              <Toggle checked={scene.ruler} onChange={(ruler) => patch({ ruler })} label={t('Règle d’échelle')} />
              <Toggle checked={scene.stats} onChange={(stats) => patch({ stats })} label={t('Nombre de vaisseaux et de constructeurs')} />
            </div>
          </Section>

          <Section
            title={t('Textes libres')}
            aside={
              scene.texts.length < 24 ? (
                <button
                  type="button"
                  className="arm-link"
                  onClick={() =>
                    patch({
                      texts: [
                        ...scene.texts,
                        { id: newId(), text: t('Nouveau texte'), x: FORMATS[scene.format].w * 0.38, y: FORMATS[scene.format].h * 0.45, size: 44 },
                      ],
                    })
                  }
                >
                  + {t('Ajouter')}
                </button>
              ) : null
            }
          >
            {scene.texts.length ? (
              scene.texts.map((x) => (
                <div key={x.id} className="arm-text">
                  <input
                    className="arm-input"
                    value={x.text}
                    maxLength={80}
                    aria-label={t('Texte')}
                    onChange={(e) => patch({ texts: scene.texts.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)) }, `text-${x.id}`)}
                  />
                  <button
                    type="button"
                    className="arm-icon"
                    aria-label={t('Supprimer ce texte')}
                    onClick={() => patch({ texts: scene.texts.filter((y) => y.id !== x.id) })}
                  >
                    <Icon name="i-trash" size={14} />
                  </button>
                  <input
                    type="range"
                    min={14}
                    max={160}
                    value={x.size}
                    aria-label={t('Taille du texte')}
                    onChange={(e) => patch({ texts: scene.texts.map((y) => (y.id === x.id ? { ...y, size: Number(e.target.value) } : y)) }, `size-${x.id}`)}
                  />
                </div>
              ))
            ) : (
              <Hint>{t('Un texte se déplace sur la scène comme un vaisseau.')}</Hint>
            )}
          </Section>

          <Section
            title={t('Cadres')}
            aside={
              scene.frames.length < MAX_FRAMES ? (
                <span className="arm-frame-add">
                  {(['rect', 'round'] as const).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      className="arm-link"
                      onClick={() => {
                        const { w, h } = FORMATS[scene.format]
                        const side = shape === 'round' ? Math.min(w, h) * 0.4 : 0
                        const fw = side || w * 0.32
                        const fh = side || h * 0.36
                        const id = newId()
                        patch({
                          frames: [
                            ...scene.frames,
                            { id, shape, x: Math.round((w - fw) / 2), y: Math.round((h - fh) / 2), w: Math.round(fw), h: Math.round(fh), label: '', size: 32 },
                          ],
                        })
                        p.select([`f:${id}`])
                      }}
                    >
                      + {shape === 'rect' ? t('Rectangle') : t('Rond')}
                    </button>
                  ))}
                </span>
              ) : null
            }
          >
            {scene.frames.length ? (
              scene.frames.map((f) => (
                <div key={f.id} className="arm-text">
                  <input
                    className="arm-input"
                    value={f.label}
                    maxLength={60}
                    placeholder={f.shape === 'round' ? t('Rond sans légende') : t('Rectangle sans légende')}
                    aria-label={t('Légende du cadre')}
                    onFocus={() => p.select([`f:${f.id}`])}
                    onChange={(e) => patch({ frames: scene.frames.map((y) => (y.id === f.id ? { ...y, label: e.target.value } : y)) }, `frame-${f.id}`)}
                  />
                  <button
                    type="button"
                    className="arm-icon"
                    aria-label={t('Supprimer ce cadre')}
                    onClick={() => (patch({ frames: scene.frames.filter((y) => y.id !== f.id) }), p.select([]))}
                  >
                    <Icon name="i-trash" size={14} />
                  </button>
                  {f.label.trim() ? (
                    <input
                      type="range"
                      min={14}
                      max={120}
                      value={f.size}
                      aria-label={t('Taille de la légende')}
                      onChange={(e) =>
                        patch({ frames: scene.frames.map((y) => (y.id === f.id ? { ...y, size: Number(e.target.value) } : y)) }, `frame-size-${f.id}`)
                      }
                    />
                  ) : null}
                </div>
              ))
            ) : (
              <Hint>
                {t(
                  'Un cadre regroupe des vaisseaux, avec ou sans légende : sélectionne-les puis « Encadrer », ou ajoute un cadre vide. Il emporte ce qu’il contient quand tu le déplaces, ses coins le redimensionnent.',
                )}
              </Hint>
            )}
          </Section>
        </>
      )}
    </>
  )
}
