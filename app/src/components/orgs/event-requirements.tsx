'use client'

import { useState } from 'react'
import { useT } from '@/i18n/client'
import { REQ_TYPE_LABEL, REQ_TYPES, reqTypeOf, type GameLink, type ReqType, type Requirement } from '@/lib/orgs/model'
import { Icon, type IconName } from '@/components/icon'
import { Select } from '@/components/select'
import { GameLinkPicker } from './game-link-picker'
import { GameChip } from './org-ui'
import { Field } from './form-kit'

const REQ_ICON: Record<ReqType, IconName> = { ship: 'i-ship', gear: 'i-helmet', item: 'i-box', place: 'i-pin', skill: 'i-star', other: 'i-hex' }

// prerequisites list with a line to add one (a kind, a game thing, free words)
export function Requirements({ value, onChange }: { value: Requirement[]; onChange: (v: Requirement[]) => void }) {
  const t = useT()
  const [req, setReq] = useState<{ type: ReqType; link: GameLink | null; note: string }>({ type: 'ship', link: null, note: '' })
  const full = value.length >= 20
  const ready = Boolean(req.link || req.note.trim())
  const add = () => {
    if (!ready || full) return
    onChange([...value, { ...req, note: req.note.trim() }])
    setReq({ type: req.type, link: null, note: '' })
  }
  return (
    <>
      {value.length ? (
        <ul className="org-req-edit">
          {value.map((r, i) => (
            <li key={i}>
              <span className="org-req-type">
                <Icon name={REQ_ICON[r.type]} size={14} /> {t(REQ_TYPE_LABEL[r.type])}
              </span>
              <span className="org-grow">
                {r.link ? <GameChip link={r.link} still /> : null}
                {r.note ? <span className="org-req-note">{r.note}</span> : null}
              </span>
              <button type="button" className="org-icon-btn" aria-label={t('Retirer')} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Icon name="i-trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="of-hint">{t('Aucun prérequis pour l’instant : l’événement est ouvert à tous.')}</p>
      )}
      <div className="org-req-new">
        <div className="of">
          <div className="of-head">
            <span className="of-label">{t('Type')}</span>
          </div>
          <Select
            aria-label={t('Type de prérequis')}
            value={req.type}
            onChange={(v) => setReq({ ...req, type: v, link: null })}
            options={REQ_TYPES.map((k) => ({ value: k, label: t(REQ_TYPE_LABEL[k]), icon: REQ_ICON[k] }))}
          />
        </div>
        {req.type !== 'skill' && req.type !== 'other' ? (
          <GameLinkPicker
            label={req.type === 'ship' ? t('Vaisseau') : req.type === 'place' ? t('Lieu') : t('Élément du jeu')}
            value={req.link}
            onChange={(l) => setReq({ ...req, link: l, type: l ? reqTypeOf(l.k) : req.type })}
            only={req.type === 'ship' ? 'ships' : req.type === 'place' ? 'map' : undefined}
            placeholder={
              req.type === 'ship'
                ? t('Prospector, Cutlass, Carrack…')
                : req.type === 'place'
                  ? t('Station, ville, lune…')
                  : t('Arme, armure, composant, objet…')
            }
            freeText={{ label: (q) => t('Écrire « {q} » sans lien', { q }), onUse: (q) => setReq({ ...req, note: q }) }}
          />
        ) : null}
        <Field
          id="req-note"
          label={req.type === 'skill' || req.type === 'other' ? t('Ce qu’il faut') : t('Précision')}
          optional={req.type !== 'skill' && req.type !== 'other'}
        >
          <input
            id="req-note"
            className="org-input"
            value={req.note}
            onChange={(e) => setReq({ ...req, note: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
            maxLength={200}
            placeholder={req.type === 'skill' ? t('Savoir piloter un Prospector, connaître Pyro…') : t('×2, taille S3, avant 20:45…')}
          />
        </Field>
        <button type="button" className="btn btn--ghost org-end" disabled={!ready || full} onClick={add}>
          {t('Ajouter le prérequis')}
        </button>
      </div>
      {full ? <p className="of-hint">{t('20 prérequis au plus.')}</p> : null}
    </>
  )
}
