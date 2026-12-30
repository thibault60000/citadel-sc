import { useT } from '@/i18n/client'
import type { Load } from './types'

const STEPS = ['Moteur 3D', 'Maquette', 'Décodage', 'Assemblage'] as const
// what each step does, in the player's words (no file sizes or format names)
const NOTES = ['Préparation de la vue', 'Téléchargement de la maquette', 'Décompression de la maquette', 'Mise en place du vaisseau']

// loader plate: a hexagon turning around the current step, the download in percent, the four steps ticked
// as they pass
export function HoloLoader({ load }: { load: Load }) {
  const t = useT()
  const pct = load.total ? Math.min(100, Math.round((load.loaded / load.total) * 100)) : null
  const bar = load.step >= 2 ? 100 : load.step === 1 ? (pct ?? 0) : 0
  return (
    <div className="holo-state holo-load" role="status" aria-live="polite">
      <svg className="holo-load-hex" viewBox="0 0 120 120" aria-hidden="true">
        <polygon className="holo-load-hex-frame" points="60,6 107,33 107,87 60,114 13,87 13,33" />
        <polygon className="holo-load-hex-run" points="60,6 107,33 107,87 60,114 13,87 13,33" pathLength="100" />
        <polygon className="holo-load-hex-in" points="60,30 86,45 86,75 60,90 34,75 34,45" />
      </svg>
      <p className="holo-load-step">{t(STEPS[load.step])}</p>
      <b className="holo-load-pct">{load.step === 1 ? `${pct ?? 0} %` : load.step === 0 ? '—' : '…'}</b>
      <div className="holo-load-bar" aria-hidden="true">
        <i style={{ width: `${bar}%` }} />
      </div>
      <p className="holo-load-note">{t(NOTES[load.step])}</p>
      <ol className="holo-load-steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < load.step ? 'is-done' : i === load.step ? 'is-on' : undefined}>
            {t(s)}
          </li>
        ))}
      </ol>
    </div>
  )
}
