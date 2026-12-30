import { t } from '@/i18n/runtime'

// ten notches lighting in turn like the glance gauges, mono label under them (design/HANGAR.md, « Motion »)
export function Loader({ label, size = 'md' }: { label?: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={`ldr ldr--${size}`} role="status" aria-live="polite">
      <span className="ldr-notches" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${i * 80}ms` }} />
        ))}
      </span>
      <span className="ldr-label">{label ?? t('Chargement…')}</span>
    </div>
  )
}
