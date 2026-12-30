'use client'

import { useEffect, useState } from 'react'
import { useT } from '@/i18n/client'
import { eraseKeys, syncedValues, useSyncStatus } from '@/lib/account/sync'
import { LAYOUT_KEY } from '@/lib/layout'
import { nb } from '@/lib/ui'
import { ConfirmDialog } from './confirm-dialog'
import { Icon, type IconName } from './icon'
import '@/styles/account.css'

const read = (v: string | undefined): unknown => {
  try {
    return JSON.parse(v ?? 'null')
  } catch {
    return null
  }
}
const size = (v: unknown) => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0)

interface Row {
  icon: IconName
  label: string
  value: string
  empty: boolean
  // what the row erases, and whether the page must load again to show it (settings are read at load)
  keys: string[]
  reload?: boolean
  // the row has something to erase even when it counts nothing (the preferences have defaults)
  always?: boolean
}

const TIMERS = ['lc-timer-custom', 'lc-timer-over', 'lc-timer-pins', 'lc-timer-sync', 'lc-timer-watch']
const MINING = ['lc-mining-setups', 'lc-refining']
const PREFS = ['lc-pins', 'lc-folds', 'lc-theme', 'lc-vue', 'lc-prix-periode', 'citadelle:upgrade-view']

// one line per kind of data this browser holds, with what it counts
export function AccountSaved() {
  const t = useT()
  const sync = useSyncStatus()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [ask, setAsk] = useState<Row | null>(null)

  useEffect(() => {
    const v = syncedValues()
    const fleet = (read(v['citadelle.fleet.v1']) as { ships?: unknown[] } | null)?.ships?.length ?? 0
    const armors = (read(v['citadelle.armors.v1']) as { owned?: unknown[] } | null)?.owned?.length ?? 0
    const chains = (read(v['citadelle.ccu.v1']) as { chains?: unknown[] } | null)?.chains?.length ?? 0
    const wik = read(v['citadelle.wikelo.v1']) as { inv?: object; tracked?: unknown[]; done?: object } | null
    const tracked = wik?.tracked?.length ?? 0
    const stock = size(wik?.inv)
    const timers = size(read(v['lc-timer-custom'])) + size(read(v['lc-timer-pins']))
    const mining = size(read(v['lc-mining-setups'])) + size(read(v['lc-refining']))
    const pins = size(read(v['lc-pins']))
    const layouts = Object.keys(v).filter((k) => k.startsWith(LAYOUT_KEY)).length
    const theme = v['lc-theme'] === 'light' ? t('thème clair') : t('thème sombre')
    const row = (icon: IconName, label: string, value: string, n: number, keys: string[], reload = false): Row => ({
      icon,
      label,
      value: n ? value : t('rien pour l’instant'),
      empty: !n,
      keys,
      reload,
    })
    setRows([
      row('i-ship', t('Ma flotte'), nb(fleet, 'vaisseau', 'vaisseaux'), fleet, ['citadelle.fleet.v1']),
      row('i-helmet', t('Mes armures'), nb(armors, 'pièce possédée', 'pièces possédées'), armors, ['citadelle.armors.v1']),
      row('i-swap', t('Chaînes CCU'), nb(chains, 'chaîne', 'chaînes'), chains, ['citadelle.ccu.v1']),
      row(
        'i-bookmark',
        t('Suivi Wikelo'),
        `${nb(tracked, 'contrat suivi', 'contrats suivis')} · ${nb(stock, 'objet en stock', 'objets en stock')}`,
        tracked + stock,
        ['citadelle.wikelo.v1'],
      ),
      row('i-clock', t('Minuteurs'), nb(timers, 'réglage', 'réglages'), timers, TIMERS),
      row('i-pick', t('Minage et raffinages'), nb(mining, 'enregistrement', 'enregistrements'), mining, MINING),
      { icon: 'i-sun', label: t('Préférences'), value: `${theme} · ${nb(pins, 'favori', 'favoris')}`, empty: false, keys: PREFS, reload: true, always: true },
      row(
        'i-layout',
        t('Disposition des pages'),
        nb(layouts, 'page personnalisée', 'pages personnalisées'),
        layouts,
        Object.keys(v).filter((k) => k.startsWith(LAYOUT_KEY)),
        true,
      ),
    ])
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `t` is a new function at every render: listing it would redraw without end
  }, [sync.at, sync.state])

  if (!rows) return null
  const ok = sync.state === 'ok' || sync.state === 'idle'
  return (
    <section className="panel block acc-card">
      <h2>{t('Ce qui est gardé dans ton compte')}</h2>
      <ul className="acc-saved">
        {rows.map((r) => (
          <li key={r.label} className={r.empty ? 'is-empty' : undefined}>
            <span className="acc-saved-ico">
              <Icon name={r.icon} size={16} />
            </span>
            <span className="acc-saved-text">
              <b>{r.label}</b>
              <small>{r.value}</small>
            </span>
            <span className={`acc-saved-state${ok ? ' is-ok' : ''}`}>
              <Icon name={ok ? 'i-check' : 'i-clock'} size={13} />
              {ok ? t('à jour') : t('en cours…')}
            </span>
            <button
              type="button"
              className="acc-saved-del"
              onClick={() => setAsk(r)}
              disabled={r.empty && !r.always}
              aria-label={t('Supprimer {what}', { what: r.label })}
              title={t('Supprimer {what}', { what: r.label })}
            >
              <Icon name="i-trash" size={15} />
            </button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={ask !== null}
        title={t('Supprimer « {what} » ?', { what: ask?.label ?? '' })}
        text={t('Ces données sont effacées de ce navigateur et de ton compte, donc de tous tes appareils. Cette action est définitive.')}
        yes={t('Supprimer')}
        onClose={() => setAsk(null)}
        onYes={() => {
          const r = ask
          setAsk(null)
          if (r) void eraseKeys(r.keys, Boolean(r.reload))
        }}
      />
      <p className="muted acc-saved-note">{t('Reste sur cet appareil : le panier, le comparateur, la cargaison, les minuteurs en cours et les alertes.')}</p>
    </section>
  )
}
