'use client'

import { shareUrl } from '@/i18n/config'
import { useEffect, useState } from 'react'
import { track } from '@/lib/analytics/client'
import { decodeSplit, encodeSplit, splitHaul, splitText, TRANSFER_FEE, type SplitKind, type SplitMember } from '@/lib/mining/split'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { Icon, type IconName } from '../icon'
import { Select } from '../select'

const KINDS: { id: SplitKind; label: string; unit: string; icon: IconName }[] = [
  { id: 'share', label: 'Parts', unit: 'part(s)', icon: 'i-user' },
  { id: 'percent', label: 'Pourcentage', unit: '%', icon: 'i-chart' },
  { id: 'fixed', label: 'Somme fixe', unit: 'aUEC', icon: 'i-coins' },
]

const START: SplitMember[] = [
  { name: 'Moi', kind: 'share', value: 1, expenses: 0 },
  { name: 'Équipier 2', kind: 'share', value: 1, expenses: 0 },
]

// the whole split fits in the address, so a link shows everyone the same numbers
export function CrewSplit({ link, haul, onHaulUsed }: { link?: string; haul: number | null; onHaulUsed: () => void }) {
  const t = useT()
  const shared = link ? decodeSplit(link) : null
  const [total, setTotal] = useState(shared?.total ?? haul ?? 1_000_000)
  const [members, setMembers] = useState<SplitMember[]>(
    () => shared?.members ?? START.map((m, i) => ({ ...m, name: i ? t('Équipier {n}', { n: i + 1 }) : t(m.name) })),
  )
  const [seller, setSeller] = useState(shared?.seller ?? 0)
  const [said, setSaid] = useState('')
  useEffect(() => {
    if (haul == null) return
    setTotal(haul)
    onHaulUsed()
  }, [haul, onHaulUsed])

  const r = splitHaul(total, members, seller)
  const fmt = (n: number) => num(Math.round(n))
  const set = (i: number, patch: Partial<SplitMember>) => setMembers((all) => all.map((m, j) => (j === i ? { ...m, ...patch } : m)))
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setSaid(what)
    } catch {
      setSaid(t('Copie impossible : sélectionne le texte à la main'))
    }
    setTimeout(() => setSaid(''), 2600)
  }

  return (
    <div className="mc-grid">
      <section className="panel mc-box" aria-label={t('L’équipage')}>
        <h2>
          <Icon name="i-coins" size={18} /> {t('Le butin et l’équipage')}
        </h2>
        <label className="mc-field">
          <span>{t('Total encaissé (aUEC)')}</span>
          <input type="number" min={0} value={total} onChange={(e) => setTotal(Math.max(0, Number(e.target.value) || 0))} />
        </label>
        <div className="mc-members">
          {members.map((m, i) => (
            <div key={i} className="mc-member">
              <label className="mc-radio" title={t('C’est lui qui a vendu et qui envoie l’argent')}>
                <input type="radio" name="seller" checked={seller === i} onChange={() => setSeller(i)} />
                <span className="sr-only">{t('Vendeur')}</span>
              </label>
              <input
                className="mc-member-name"
                value={m.name}
                onChange={(e) => set(i, { name: e.target.value.slice(0, 30) })}
                aria-label={t('Nom du membre {n}', { n: i + 1 })}
              />
              <Select
                value={m.kind}
                onChange={(v) => set(i, { kind: v, value: v === 'share' ? 1 : 0 })}
                aria-label={t('Type de part')}
                options={KINDS.map((k) => ({ value: k.id, label: t(k.label), icon: k.icon }))}
              />
              <input
                type="number"
                min={0}
                step="any"
                value={m.value}
                onChange={(e) => set(i, { value: Math.max(0, Number(e.target.value) || 0) })}
                aria-label={t(KINDS.find((k) => k.id === m.kind)?.unit ?? '')}
                title={t(KINDS.find((k) => k.id === m.kind)?.unit ?? '')}
              />
              <input
                type="number"
                min={0}
                value={m.expenses || ''}
                placeholder={t('Frais')}
                onChange={(e) => set(i, { expenses: Math.max(0, Number(e.target.value) || 0) })}
                aria-label={t('Frais avancés (aUEC)')}
                title={t('Frais avancés (aUEC) : carburant, raffinage, réparations')}
              />
              {members.length > 1 ? (
                <button
                  type="button"
                  className="mc-x"
                  onClick={() => {
                    setMembers((all) => all.filter((_, j) => j !== i))
                    setSeller((s) => (s === i ? 0 : s > i ? s - 1 : s))
                  }}
                  aria-label={t('Retirer {name}', { name: m.name })}
                >
                  ×
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {members.length < 20 ? (
          <button
            type="button"
            className="chip chip--link"
            onClick={() => setMembers((all) => [...all, { name: t('Équipier {n}', { n: all.length + 1 }), kind: 'share', value: 1, expenses: 0 }])}
          >
            + {t('Un équipier')}
          </button>
        ) : null}
        <p className="mc-hint">
          {t(
            'Le rond désigne le vendeur : il garde sa part et envoie celle des autres. Les frais avancés sont remboursés avant le partage, puis les sommes fixes, les pourcentages, et les parts se partagent le reste.',
          )}
        </p>
      </section>

      <section className="panel mc-box" aria-label={t('Le partage')}>
        <h2>
          <Icon name="i-share" size={18} /> {t('Qui reçoit quoi')}
        </h2>
        <table className="mc-table">
          <thead>
            <tr>
              <th>{t('Équipier')}</th>
              <th className="num">{t('Part')}</th>
              <th className="num">{t('Frais rendus')}</th>
              <th className="num">{t('À envoyer')}</th>
            </tr>
          </thead>
          <tbody>
            {r.lines.map((l, i) => (
              <tr key={i} className={l.seller ? 'is-seller' : ''}>
                <td>
                  {l.name}
                  {l.seller ? <span className="chip mini">{t('vendeur')}</span> : null}
                </td>
                <td className="num">{fmt(l.earned)}</td>
                <td className="num">{l.back ? fmt(l.back) : '—'}</td>
                <td className="num">{l.seller ? '—' : fmt(l.send)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mc-hint">
          {t('Partagé :')} <b>{fmt(r.shared)} aUEC</b>
          {r.fees
            ? ` · ${t('frais de transfert ({pct} %) : {fees} aUEC, pris sur le total', { pct: (TRANSFER_FEE * 100).toLocaleString(intlLocale()), fees: fmt(r.fees) })}`
            : ''}
          {r.short ? ` · ${t('{n} aUEC sans preneur (personne n’a de parts)', { n: fmt(r.short) })}` : ''}
        </p>
        <div className="mc-form-go">
          <button
            type="button"
            className="btn"
            onClick={() => {
              void copy(splitText(total, r, fmt), t('Texte copié : colle-le dans Discord'))
              track('crew_split_copied', { members: members.length, kind: 'discord' })
            }}
          >
            <Icon name="i-share" size={16} /> {t('Copier pour Discord')}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              const url = `${location.origin}${location.pathname}#split=${encodeSplit(total, members, seller)}`
              history.replaceState(null, '', url)
              void copy(shareUrl(url), t('Lien copié : il ouvre ce partage'))
              track('crew_split_copied', { members: members.length, kind: 'link' })
            }}
          >
            {t('Copier le lien')}
          </button>
        </div>
        {said ? (
          <p className="mc-said" role="status">
            {said}
          </p>
        ) : null}
      </section>
    </div>
  )
}
