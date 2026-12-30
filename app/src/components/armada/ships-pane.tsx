'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { MoreLink } from '@/components/link'
import { Icon, type IconName } from '@/components/icon'
import { Select } from '@/components/select'
import { useT } from '@/i18n/client'
import { sized } from '@/lib/images/key'
import { nb } from '@/lib/ui'
import type { Entry } from '@/lib/armada/entries'
import { MAX_EXTRA } from '@/lib/armada/model'
import { VIEW_IDS, type ViewId } from '@/lib/fleet/media'
import { Hint, Section, thumb, Toggle } from './controls'
import { VIEW_LABEL } from './labels'
import type { PanelProps } from './panel'

// « Vaisseaux » tab (what is on the scene, each ship's settings)
export function ShipsPane({ p }: { p: PanelProps }) {
  const t = useT()
  const { scene, patch } = p
  return (
    <>
      <Section title={t('Ajouter un vaisseau')}>
        <ShipPicker p={p} />
        {p.fleetSize ? (
          <div className="arm-toggles">
            <Toggle
              checked={scene.fleet}
              onChange={(fleet) => patch({ fleet })}
              label={t('Avec ma flotte')}
              hint={t('Les {ships} de ta flotte sont sur la scène.', { ships: nb(p.fleetSize, 'vaisseau', 'vaisseaux') })}
            />
          </div>
        ) : (
          <Hint>
            {t('Ta flotte est vide : ajoute ici les vaisseaux de ton choix, ou')} <MoreLink href="/fleet">{t('compose ta flotte')}</MoreLink>
          </Hint>
        )}
      </Section>

      <Section title={t('Sur la scène')} aside={<span className="arm-sec-meta">{p.entries.reduce((n, e) => n + e.count, 0)}</span>}>
        {p.entries.length ? (
          <ul className="arm-ships">
            {p.entries.map((e) => (
              <ShipRow key={e.id} e={e} p={p} open={p.selected.length === 1 && p.selected[0] === e.id} />
            ))}
          </ul>
        ) : (
          <Hint>{t('Ta scène est vide.')}</Hint>
        )}
      </Section>

      {p.hidden.length ? (
        <Section title={t('Masqués')} aside={<span className="arm-sec-meta">{p.hidden.length}</span>}>
          <ul className="arm-hidden">
            {p.hidden.map((h) => (
              <li key={h.id}>
                <span>{h.name}</span>
                <button type="button" className="arm-link" onClick={() => p.patchShips([h.id], { hidden: undefined })}>
                  {t('Afficher')}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {p.missing.length ? <Hint>{t('Pas encore de rendu pour : {names}.', { names: [...new Set(p.missing.map((m) => m.name))].join(', ') })}</Hint> : null}
    </>
  )
}

function ShipRow({ e, p, open }: { e: Entry; p: PanelProps; open: boolean }) {
  const t = useT()
  const o = p.scene.ships[e.id] ?? {}
  const m = p.media.get(e.ship.slug)
  const note = p.paintNote(e)
  const extra = p.extraIds.has(e.id)
  const model = open && m?.paints.length ? m.model : null
  const { warm } = p
  // with its paints in view, fetch the model before one is picked
  useEffect(() => {
    if (model) warm(model)
  }, [model, warm])
  const pic = thumb(e.src)
  // picked on the stage, its row scrolls into view
  const row = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (open) row.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [open])
  return (
    <li ref={row} className={open ? 'is-open' : ''}>
      <div className="arm-ship-head">
        <button type="button" className="arm-ship-name" aria-expanded={open} onClick={() => p.select(open ? [] : [e.id])}>
          <span className="arm-ship-pic">{pic ? <img src={pic} alt="" loading="lazy" decoding="async" /> : <Icon name="i-ship" size={16} />}</span>
          <span className="arm-ship-text">
            <b>
              {e.name}
              {e.count > 1 ? <em>×{e.count}</em> : null}
            </b>
            <small>
              {e.ship.concept ? <span className="arm-tag">{t('Concept')}</span> : null}
              {[e.subShort, e.name !== e.ship.name ? e.ship.name : e.ship.maker].filter(Boolean).join(' · ')}
            </small>
          </span>
          <Icon name="i-chevron" size={14} className="arm-ship-chev" />
        </button>
        {extra ? (
          <button
            type="button"
            className="arm-icon"
            aria-label={t('Retirer {name} de la scène', { name: e.name })}
            title={t('Retirer de la scène')}
            onClick={() => p.removeExtra(e.ids)}
          >
            <Icon name="i-trash" size={14} />
          </button>
        ) : (
          <button
            type="button"
            className="arm-icon"
            aria-label={t('Masquer {name}', { name: e.name })}
            title={t('Masquer')}
            onClick={() => p.patchShips(e.ids, { hidden: true })}
          >
            <Icon name="i-eye-off" size={14} />
          </button>
        )}
      </div>
      {open ? (
        <div className="arm-ship-body">
          <label className="arm-row">
            <span>{t('Angle')}</span>
            <Select
              className="arm-select"
              value={o.view ?? ''}
              onChange={(v) => p.patchShips(e.ids, { view: (v || undefined) as ViewId | undefined })}
              options={[
                { value: '', label: t('Comme la scène'), icon: 'i-undo' as IconName },
                ...VIEW_IDS.filter((v) => m?.flight[v] || m?.holo).map((v) => ({ value: v as string, label: t(VIEW_LABEL[v]), icon: 'i-eye' as IconName })),
              ]}
            />
          </label>
          {p.scene.groupBy === 'custom' && p.scene.groups.length ? (
            <label className="arm-row">
              <span>{t('Groupe')}</span>
              <Select
                className="arm-select"
                value={o.group ?? ''}
                onChange={(v) => p.patchShips(e.ids, { group: v || undefined })}
                options={[
                  { value: '', label: t('Aucun'), icon: 'i-grid' as IconName },
                  ...p.scene.groups.map((g) => ({ value: g.id, label: g.name, icon: 'i-bookmark' as IconName })),
                ]}
              />
            </label>
          ) : null}
          <div className="arm-toggles">
            <Toggle checked={Boolean(o.flip)} onChange={(flip) => p.patchShips(e.ids, { flip: flip || undefined })} label={t('Retourner (miroir)')} />
          </div>
          {m?.paints.length ? (
            <div className="arm-paints">
              <div className="arm-sec-head">
                <h4>{t('Peinture officielle')}</h4>
                {note ? <span className="arm-sec-meta">{note}</span> : null}
              </div>
              <div className="arm-paint-grid" role="radiogroup" aria-label={t('Peinture officielle')}>
                <button
                  type="button"
                  role="radio"
                  className={`arm-paint${e.paint ? '' : ' is-on'}`}
                  aria-checked={!e.paint}
                  onClick={() => p.setPaint(e, null)}
                >
                  <i className="arm-paint-none" aria-hidden="true" />
                  <span>{t('D’origine')}</span>
                </button>
                {m.paints.map((x) => (
                  <button
                    key={x.slug}
                    type="button"
                    role="radio"
                    className={`arm-paint${e.paint === x.slug ? ' is-on' : ''}`}
                    aria-checked={e.paint === x.slug}
                    title={x.name}
                    onClick={() => p.setPaint(e, x.slug)}
                  >
                    {x.image ? <img src={sized(x.image, 320)} alt="" loading="lazy" decoding="async" /> : <i aria-hidden="true" />}
                    <span>{x.name}</span>
                  </button>
                ))}
              </div>
              {p.paintFailed(e) ? <p className="arm-hint arm-warn">{t('Cette peinture n’a pas pu être rendue sur cet appareil.')}</p> : null}
              <Hint>
                {t(
                  'La peinture est rendue en 3D par ton navigateur : la première fois, il télécharge la maquette du vaisseau (quelques secondes), ensuite c’est immédiat.',
                )}
              </Hint>
            </div>
          ) : (
            <Hint>
              {e.ship.concept
                ? t('Vaisseau concept : rendu depuis sa maquette de l’holoviewer, sans peinture.')
                : t('Pas encore de peinture disponible pour ce vaisseau.')}
            </Hint>
          )}
          <MoreLink href={`/ships/${e.ship.slug}`}>{t('Fiche de {name}', { name: e.ship.name })}</MoreLink>
        </div>
      ) : null}
    </li>
  )
}

// add any ship of the game, again for a second copy
function ShipPicker({ p }: { p: PanelProps }) {
  const t = useT()
  const [q, setQ] = useState('')
  const drawn = useMemo(() => p.catalog.filter((s) => s.drawn), [p.catalog])
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return []
    // the shortest name first: « Cutlass Black » before its special editions
    return drawn
      .filter((s) => words.every((w) => s.name.toLowerCase().includes(w)))
      .sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name))
      .slice(0, 8)
  }, [q, drawn])
  const full = p.scene.extra.length >= MAX_EXTRA
  return (
    <div className="arm-pick">
      <div className="arm-search">
        <Icon name="i-search" size={15} />
        <input
          type="search"
          value={q}
          disabled={full}
          placeholder={t('Nom d’un vaisseau : Carrack, Gladius…')}
          aria-label={t('Chercher un vaisseau à ajouter')}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {found.length ? (
        <ul className="arm-pick-list">
          {found.map((s) => (
            <li key={s.slug}>
              <button type="button" onClick={() => p.addExtra(s.slug)}>
                <span className="arm-ship-text">
                  <b>{s.name}</b>
                  <small>
                    {s.concept ? <span className="arm-tag">{t('Concept')}</span> : null}
                    {[s.role, s.sizeLabel].filter(Boolean).join(' · ')}
                  </small>
                </span>
                <i aria-hidden="true">+</i>
              </button>
            </li>
          ))}
        </ul>
      ) : q.trim() ? (
        <Hint>{t('Aucun vaisseau à ce nom n’a de rendu pour l’instant.')}</Hint>
      ) : (
        <Hint>{t('N’importe quel vaisseau du jeu, concepts compris, qu’il soit dans ta flotte ou non.')}</Hint>
      )}
    </div>
  )
}
