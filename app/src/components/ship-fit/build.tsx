'use client'

import { useMemo, useState } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { Select, type SelectOption, type SelectTone } from '@/components/select'
import { shareUrl } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { addShip, updateShip, useFleet } from '@/lib/fleet/store'
import { bayChanges, pickChanges, TOTALS, totals, type BuildData, type TotalKey } from '@/lib/ships/build'
import { isTheme, shareQuery } from '@/lib/ships/build-link'
import { THEMES, type GunKind, type ThemeKey } from '@/lib/ships/build-themes'
import { applyPreset, useShipBuild, type ShipBuild } from '@/lib/ships/build-store'
import type { FitPreset } from '@/lib/ships/fit'
import { compact, nb, num } from '@/lib/ui'
import { useT } from '@/i18n/client'

// recommended builds menu in the loadout corner: stock, or one profile (combat narrowed to a gun kind
// when the ship takes several)
export function BuildMenu({ slug, presets, kinds }: { slug: string; presets: FitPreset[]; kinds: { key: string; label: string }[] }) {
  const t = useT()
  const b = useShipBuild(slug)
  const [busy, setBusy] = useState(false)
  if (!presets.length) return null
  const changed = pickChanges(b.d, b.picks) + Object.keys(b.extra).length + bayChanges(b.bays) > 0
  const retouched = !!b.theme && !!b.d && (!isTheme(b.d, b.picks, b.theme, b.weapon) || Object.keys(b.extra).length > 0 || bayChanges(b.bays) > 0)
  const value = b.theme && !retouched ? (b.weapon ? `${b.theme}:${b.weapon}` : b.theme) : changed ? 'custom' : ''
  const themeLabel = presets.find((p) => p.key === b.theme)?.label
  const combat = presets.find((p) => p.key === 'combat')
  const options: SelectOption[] = [
    { value: '', label: t('Configuration de série'), icon: 'i-ship' },
    ...(value === 'custom'
      ? [{ value: 'custom', label: themeLabel ? t('{theme} retouchée', { theme: themeLabel }) : t('Personnalisée'), icon: 'i-wrench' as const, disabled: true }]
      : []),
    ...presets.map((p) => ({
      value: p.key,
      label: p.label,
      ...THEME_LOOK[p.key],
      hint: p.advised ? t('conseillée') : undefined,
      desc: !p.ok ? p.why : undefined,
      disabled: !p.ok,
      group: t('Configurations recommandées'),
    })),
    ...(combat?.ok && kinds.length > 1
      ? kinds.map((k) => ({ value: `combat:${k.key}`, label: `${combat.label} · ${k.label}`, ...THEME_LOOK.combat, group: t('Configurations recommandées') }))
      : []),
  ]
  return (
    <Select
      size="sm"
      className={`hp-preset${busy ? ' is-busy' : ''}`}
      icon="i-wrench"
      value={value}
      aria-label={t('Configuration recommandée')}
      options={options}
      onChange={async (v) => {
        const [theme, weapon] = v.split(':')
        if (theme === 'custom') return
        setBusy(true)
        await applyPreset(slug, (theme || null) as ThemeKey | null, (weapon || null) as GunKind | null)
        setBusy(false)
      }}
    />
  )
}

// picture and colour per recommended build
const THEME_LOOK: Record<ThemeKey, { icon: IconName; tone?: SelectTone }> = {
  combat: { icon: 'i-target', tone: 'red' },
  furtif: { icon: 'i-eye-off', tone: 'violet' },
  transport: { icon: 'i-box', tone: 'amber' },
  exploration: { icon: 'i-compass', tone: 'cyan' },
  soutien: { icon: 'i-shield', tone: 'green' },
}

// changed figures against stock, biggest gaps first, this many at most
const SHOWN = 5
function Gaps({ d, b }: { d: BuildData; b: ShipBuild }) {
  const t = useT()
  const now = useMemo(() => totals(d, b.picks, undefined, b.bays), [d, b.picks, b.bays])
  const was = useMemo(() => totals(d, {}), [d])
  const rows = TOTALS.flatMap((row) => {
    const a = now[row.key as TotalKey]
    const w = was[row.key as TotalKey]
    if (a == null || w == null || Math.abs(a - w) < 1e-9 || !w) return []
    return [{ row, a, pct: ((a - w) / Math.abs(w)) * 100 }]
  })
    .sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct))
    .slice(0, SHOWN)
  if (!rows.length) return null
  return (
    <ul className="hp-gaps" aria-label={t('Face à la série')}>
      {rows.map(({ row, a, pct }) => {
        const good = row.low ? pct < 0 : pct > 0
        return (
          <li key={row.key} className={good ? 'is-up' : 'is-down'}>
            {t(row.label)} <b>{row.digits ? num(a, row.digits) : compact(a)}</b>
            {row.unit ? ` ${t(row.unit)}` : ''}
            <span>
              {pct > 0 ? '+' : '−'}
              {Math.abs(pct) >= 10 ? Math.round(Math.abs(pct)) : Math.abs(pct).toFixed(1)} %
            </span>
          </li>
        )
      })}
    </ul>
  )
}

// a changed build: part count, what it changes, and actions (share, keep in « Ma flotte », undo)
export function BuildBar({ slug }: { slug: string }) {
  const t = useT()
  const b = useShipBuild(slug)
  const fleet = useFleet()
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  const n = pickChanges(b.d, b.picks) + Object.keys(b.extra).length + bayChanges(b.bays)
  const mine = fleet.ships.find((s) => s.id === (saved ?? b.fleetId) && s.slug === slug)
  if (!n && !mine) return null
  const d = b.d
  const retouched = !!b.theme && !!d && (!isTheme(d, b.picks, b.theme, b.weapon) || bayChanges(b.bays) > 0)
  const changes = pickChanges(b.d, b.picks) + bayChanges(b.bays)
  const build =
    d && changes
      ? {
          q: shareQuery(d, b.picks, b.theme, b.weapon, b.bays),
          label: b.theme ? `${THEMES.find((x) => x.key === b.theme)?.label}${retouched ? ' retouché' : ''}` : 'Personnalisée',
          changes,
        }
      : null
  const same = !!mine && (mine.build?.q ?? '') === (build?.q ?? '')
  const share = async () => {
    const url = shareUrl(window.location.href)
    track('build_shared', { ship: slug })
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) return void (await navigator.share({ url }))
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // share sheet closed, or no clipboard: the address bar holds the link anyway
    }
  }
  return (
    <div className="hp-build" role="status">
      <p className="hp-build-lead">
        <Icon name="i-swap" size={14} />
        {n ? nb(n, 'pièce changée', 'pièces changées') : t('Configuration de série')}
      </p>
      {d ? <Gaps d={d} b={b} /> : null}
      <div className="hp-build-acts">
        {changes ? (
          <button type="button" onClick={share}>
            <Icon name={copied ? 'i-check' : 'i-share'} size={13} /> {copied ? t('Lien copié') : t('Partager')}
          </button>
        ) : null}
        <button type="button" disabled={same} onClick={() => (mine ? updateShip(mine.id, { build }) : setSaved(addShip(slug, build)))}>
          <Icon name={same ? 'i-check' : 'i-key'} size={13} />
          {same ? t('Enregistré dans ma flotte') : mine ? t('Mettre à jour dans ma flotte') : t('Ajouter à ma flotte')}
        </button>
        {n ? (
          <button type="button" onClick={() => applyPreset(slug, null)}>
            <Icon name="i-undo" size={13} /> {t('Tout remettre de série')}
          </button>
        ) : null}
      </div>
    </div>
  )
}
