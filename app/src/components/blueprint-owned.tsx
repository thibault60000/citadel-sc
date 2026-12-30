'use client'

import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { useHydrated } from '@/lib/local-store'
import { setOwned, useOwned } from '@/lib/crafting/owned-store'
import { Icon } from './icon'

// owned blueprints (src/lib/crafting/owned-store.ts) on the plan lists and pages

// ticked plans show in the « Mes plans » tab
export function OwnedCheck({ slug, name, starter }: { slug: string; name: string; starter?: boolean }) {
  const t = useT()
  const s = useOwned()
  const ready = useHydrated()
  const on = starter || (ready && s.owned.includes(slug))
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={t('J’ai le plan {name}', { name })}
      title={starter ? t('Plan de départ') : on ? t('Retirer de mes plans') : t('Ajouter à mes plans')}
      className={`bp-check${on ? ' is-on' : ''}`}
      disabled={starter}
      onClick={() => setOwned(slug, !on)}
    >
      <span className="bp-check-box" aria-hidden="true">
        {on ? <Icon name="i-check" size={12} /> : null}
      </span>
      {on ? t('Je l’ai') : t('Je l’ai ?')}
    </button>
  )
}

export function OwnedToggle({ slug, starter }: { slug: string; starter?: boolean }) {
  const t = useT()
  const s = useOwned()
  const on = starter || s.owned.includes(slug)
  return (
    <button
      type="button"
      className={`btn ${on ? 'btn--ghost bp-own-on' : ''}`}
      aria-pressed={on}
      disabled={starter}
      onClick={() => setOwned(slug, !on)}
      title={starter ? t('Plan de départ') : on ? t('Retirer ce plan de ma liste') : t('Ajouter ce plan à ma liste')}
    >
      <Icon name={on ? 'i-check' : 'i-bookmark'} size={14} /> {on ? t('J’ai ce plan') : t('Je l’ai déjà')}
    </button>
  )
}

export function OwnedTabs({ mine, all, mineHref, allHref, starter }: { mine: boolean; all: number; mineHref: string; allHref: string; starter: string[] }) {
  const t = useT()
  const s = useOwned()
  const ready = useHydrated()
  return (
    <nav className="bp-tabs" aria-label={t('Plans affichés')}>
      <Link href={allHref} className={`bp-tab${mine ? '' : ' is-on'}`} aria-current={mine ? undefined : 'page'}>
        <Icon name="i-grid" size={15} /> {t('Tous les plans')}
        <span className="bp-tab-n">{all}</span>
      </Link>
      <Link href={mineHref} className={`bp-tab${mine ? ' is-on' : ''}`} aria-current={mine ? 'page' : undefined}>
        <Icon name="i-check" size={15} /> {t('Mes plans')}
        <span className="bp-tab-n">{ready ? new Set([...s.owned, ...starter]).size : '…'}</span>
      </Link>
    </nav>
  )
}
