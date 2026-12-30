import { useT } from '@/i18n/client'
import { sized } from '@/lib/images/key'
import { prefetchTexture } from '@/lib/ships/paint-textures'
import { paintSize } from './engine'
import type { HoloSkinPaint, HoloSkins, SkinLoad } from './types'

// progress of the textured model and the paint being applied, over the stage
export function PaintLoad({ skinLoad }: { skinLoad: SkinLoad }) {
  const t = useT()
  return (
    <div className={`holo-skin-load${skinLoad.state === 'error' ? ' is-error' : ''}`} role={skinLoad.state === 'error' ? 'alert' : 'status'} aria-live="polite">
      {skinLoad.state === 'error' ? (
        t('Cette peinture n’a pas pu être chargée.')
      ) : skinLoad.state === 'model' ? (
        <>
          <span>{skinLoad.ratio < 1 ? t('Maquette texturée : {pct} %', { pct: Math.round(skinLoad.ratio * 100) }) : t('Décompression de la maquette')}</span>
          <i aria-hidden="true">
            <b style={{ width: `${Math.round(skinLoad.ratio * 100)}%` }} />
          </i>
        </>
      ) : (
        t('Application de la peinture')
      )}
    </div>
  )
}

// the factory livery and the official paints, under the stage
export function PaintPicker({ skins, paint, onPick }: { skins: HoloSkins; paint: string | null; onPick: (slug: string | null) => void }) {
  const t = useT()
  // paints are fetched as the pointer reaches them
  const warmPaint = (p: HoloSkinPaint) => {
    const size = paintSize()
    for (const u of [p.base, p.orm, p.stencil]) if (u) prefetchTexture(u, size)
  }
  return (
    <div className="holo-skins" role="radiogroup" aria-label={t('Peinture')}>
      <button type="button" role="radio" aria-checked={paint == null} className={`holo-skin${paint == null ? ' is-on' : ''}`} onClick={() => onPick(null)}>
        <i className="holo-skin-none" aria-hidden="true" />
        <span>{t('D’origine')}</span>
      </button>
      {skins.paints.map((p) => (
        <button
          key={p.slug}
          type="button"
          role="radio"
          aria-checked={paint === p.slug}
          className={`holo-skin${paint === p.slug ? ' is-on' : ''}`}
          title={p.name}
          onPointerEnter={() => warmPaint(p)}
          onFocus={() => warmPaint(p)}
          onClick={() => onPick(p.slug)}
        >
          {p.image ? <img src={sized(p.image, 240)} alt="" loading="lazy" decoding="async" /> : <i aria-hidden="true" />}
          <span>{p.name}</span>
        </button>
      ))}
    </div>
  )
}
