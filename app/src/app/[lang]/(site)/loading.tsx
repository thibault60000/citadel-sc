import { Loader } from '@/components/loader'
import { WidePage } from '@/components/wide-switch'
import { t } from '@/i18n/runtime'

// spreads out like the pages it stands in for, so the width does not jump (src/styles/wide.css)
export default function Loading() {
  return (
    <div className="page-loading" aria-busy="true">
      <WidePage />
      <Loader size="lg" label={t('Chargement de la page…')} />
      <div className="skel skel--title" />
      <div className="skel skel--line" />
      <div className="skel-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skel skel--card" />
        ))}
      </div>
    </div>
  )
}
