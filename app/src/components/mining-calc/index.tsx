'use client'

import { useEffect, useState } from 'react'
import { useHydrated } from '@/lib/local-store'
import { Icon, type IconName } from '../icon'
import { Breaker } from './breaker'
import { Orders, type OrderDraft } from './orders'
import { RefineCompare } from './refine-compare'
import { CrewSplit } from './split'
import type { CalcData, CalcTab } from './types'
import '@/styles/mining-calc.css'
import { useT } from '@/i18n/client'
import { LEGACY_ANCHORS } from '@/lib/legacy-urls'

const TABS: { id: CalcTab; label: string; icon: IconName }[] = [
  { id: 'break', label: 'Ça casse ?', icon: 'i-pick' },
  { id: 'refining', label: 'Quelle méthode ?', icon: 'i-gem' },
  { id: 'my-refining', label: 'Mes raffinages', icon: 'i-clock' },
  { id: 'split', label: 'Partage des gains', icon: 'i-coins' },
]

// the tab lives in the hash (#refining, #split=…) so links and the back button work
function fromHash(): { tab: CalcTab; arg: string } {
  const h = decodeURIComponent(location.hash.slice(1))
  const [raw, ...rest] = h.split(/[=:]/)
  // links from before the anchors went English (#raffinage)
  const id = LEGACY_ANCHORS[raw] ?? raw
  const tab = TABS.some((x) => x.id === id) ? (id as CalcTab) : 'break'
  return { tab, arg: rest.join('=') }
}

export function MiningCalc({ data }: { data: CalcData }) {
  const t = useT()
  const hydrated = useHydrated()
  const [tab, setTab] = useState<CalcTab>('break')
  const [arg, setArg] = useState('')
  // handed from one tab to the next (a method picked in the comparison, a haul to share)
  const [draft, setDraft] = useState<OrderDraft | null>(null)
  const [haul, setHaul] = useState<number | null>(null)

  useEffect(() => {
    const read = () => {
      const h = fromHash()
      setTab(h.tab)
      setArg(h.arg)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const go = (x: CalcTab) => {
    setTab(x)
    setArg('')
    history.replaceState(null, '', x === 'break' ? location.pathname : `#${x}`)
  }

  return (
    <div className="mc">
      <div className="mc-tabs" role="tablist" aria-label={t('Outils de minage')}>
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            id={`mc-tab-${x.id}`}
            aria-selected={tab === x.id}
            aria-controls={`mc-panel-${x.id}`}
            className={tab === x.id ? 'is-on' : ''}
            onClick={() => go(x.id)}
          >
            <Icon name={x.icon} size={16} />
            {t(x.label)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`mc-panel-${tab}`} aria-labelledby={`mc-tab-${tab}`} className="mc-panel">
        {!hydrated ? (
          <div className="mc-wait" aria-hidden="true" />
        ) : tab === 'break' ? (
          <Breaker key={arg} data={data} ore={arg} />
        ) : tab === 'refining' ? (
          <RefineCompare
            key={arg}
            data={data}
            ore={arg}
            onStart={(d) => {
              setDraft(d)
              go('my-refining')
            }}
          />
        ) : tab === 'my-refining' ? (
          <Orders
            data={data}
            draft={draft}
            onDraftUsed={() => setDraft(null)}
            onShare={(total) => {
              setHaul(total)
              go('split')
            }}
          />
        ) : (
          <CrewSplit key={arg} link={arg} haul={haul} onHaulUsed={() => setHaul(null)} />
        )}
      </div>
    </div>
  )
}
