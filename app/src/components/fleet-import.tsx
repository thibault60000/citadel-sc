'use client'

import { useMemo, useRef, useState } from 'react'
import { useT } from '@/i18n/client'
import { addShips, type ShipOrigin } from '@/lib/fleet/store'
import type { FleetCatShip } from '@/lib/fleet/catalog'
import { nb } from '@/lib/ui'
import { parseHangar } from '@/lib/fleet/import'
import { Icon } from './icon'
import { Select } from './select'
import { useOriginOptions } from './origin-select'
import '@/styles/fleet-import.css'

// « Importer mon hangar » reads a hangar json export (Hangar XPLORer's Hangar Transfer Format, FleetYards)
// in the browser; nothing is sent

export function FleetImport({ ships }: { ships: FleetCatShip[] }) {
  const t = useT()
  const origins = useOriginOptions()
  const [text, setText] = useState('')
  const [bad, setBad] = useState(false)
  const [origin, setOrigin] = useState<ShipOrigin>('pledge')
  const [done, setDone] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const parsed = useMemo(() => (text ? parseHangar(text, ships) : null), [text, ships])
  const total = parsed?.found.reduce((a, f) => a + f.n, 0) ?? 0

  const read = async (f: File | undefined) => {
    if (file.current) file.current.value = ''
    if (!f || f.size > 6_000_000) return
    const raw = await f.text()
    setText(raw)
    setBad(!parseHangar(raw, ships).found.length && !parseHangar(raw, ships).unknown.length)
    setDone(null)
  }
  const add = () => {
    if (!parsed) return
    addShips(
      parsed.found.flatMap((f) =>
        Array.from({ length: f.n }, () => ({
          slug: f.ship.slug,
          nickname: '',
          origin,
          build: null,
        })),
      ),
    )
    setDone(total)
    setText('')
  }

  return (
    <details className="fimp">
      <summary>
        <Icon name="i-download" size={15} /> {t('Importer mon hangar')}
      </summary>
      <div className="fimp-body">
        <ol className="fimp-steps">
          <li>
            <span>
              <b>{t('Installe l’extension')}</b>{' '}
              <a
                href="https://chromewebstore.google.com/detail/star-citizen-hangar-xplor/bhkgemjdepodofcnmekdobmmbifemhkc"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hangar XPLORer
              </a>{' '}
              {t('(Chrome, Firefox, Opera).')}
            </span>
          </li>
          <li>
            <span>{t('Sur ton hangar RSI, exporte tes vaisseaux au format Hangar Transfer Format (JSON). Un export FleetYards marche aussi.')}</span>
          </li>
          <li>
            <span>{t('Choisis le fichier ici.')}</span>
          </li>
        </ol>
        <button
          type="button"
          className={`fimp-drop${over ? ' is-over' : ''}`}
          onClick={() => file.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            void read(e.dataTransfer.files[0])
          }}
        >
          <Icon name="i-arrow-up" size={22} />
          <b>{t('Choisir le fichier d’export')}</b>
          <span>{t('ou glisse-le ici')}</span>
        </button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => void read(e.target.files?.[0])} />
        {bad ? (
          <p className="fimp-done" role="alert">
            {t('Ce fichier n’est pas un export de hangar lisible.')}
          </p>
        ) : null}
        {parsed ? (
          <div className="fimp-result" role="status">
            <p>
              <b>{nb(total, 'vaisseau reconnu', 'vaisseaux reconnus')}</b>
              {parsed.unknown.length ? ` · ${nb(parsed.unknown.length, 'ligne non reconnue', 'lignes non reconnues')}` : ''}
            </p>
            {parsed.found.length ? (
              <ul className="fimp-list">
                {parsed.found.map((f, i) => (
                  <li key={f.ship.slug} style={{ animationDelay: `${Math.min(i, 30) * 25}ms` }}>
                    {f.ship.name}
                    {f.n > 1 ? <b> × {f.n}</b> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {parsed.unknown.length ? (
              <details className="fimp-unknown">
                <summary>{t('Lignes non reconnues')}</summary>
                <ul>
                  {parsed.unknown.slice(0, 40).map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </details>
            ) : null}
            {parsed.found.length ? (
              <div className="fimp-act">
                <Select
                  size="sm"
                  className="fimp-origin"
                  prefix={t('Origine')}
                  aria-label={t('Origine')}
                  value={origin}
                  onChange={setOrigin}
                  options={origins}
                />
                <button type="button" className="btn" onClick={add}>
                  {t('Ajouter à ma flotte')} ({total})
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
        {done ? (
          <p className="fimp-done" role="status">
            <Icon name="i-check" size={16} /> {t('{n} ajoutés à ta flotte.', { n: done })}
          </p>
        ) : null}
      </div>
    </details>
  )
}
