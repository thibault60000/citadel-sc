'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icon'
import { useT } from '@/i18n/client'
import { track } from '@/lib/analytics/client'
import type { DrawInput } from '@/lib/armada/draw'
import type { Entry } from '@/lib/armada/entries'
import { download, fileName, renderPicture, type PictureType } from '@/lib/armada/export'
import { ARMADA_PATH, encodeScene } from '@/lib/armada/share'
import type { Sprites } from '@/lib/armada/sprites'
import type { FleetShip } from '@/lib/fleet/model'
import { nb } from '@/lib/ui'

// a social network takes no picture through a link, so the picture is copied and the player pastes it into the post

const OWNER_KEY = 'citadelle.fleet.owner'
type Input = Omit<DrawInput, 'px' | 'placeholders' | 'sprite'>

export function ArmadaShare({
  input,
  sprites,
  source,
  ships,
  owner: sharedBy,
  viewer,
  shared,
  onClose,
}: {
  input: Input
  sprites: Sprites
  source: (e: Entry) => string | null
  ships: FleetShip[]
  owner: string
  viewer: boolean
  shared: string | null
  onClose: () => void
}) {
  const t = useT()
  const [hd, setHd] = useState(false)
  const [type, setType] = useState<PictureType>('image/png')
  const [busy, setBusy] = useState('')
  const [said, setSaid] = useState('')
  const [owner, setOwner] = useState('')
  const [code, setCode] = useState(shared ?? '')
  const made = useRef(new Map<string, Promise<Blob | null>>())
  const box = useRef<HTMLDivElement>(null)
  const { scene, layout } = input
  const clear = scene.bg === 'clear'
  const kind: PictureType = clear ? 'image/png' : type

  useEffect(() => {
    try {
      setOwner(localStorage.getItem(OWNER_KEY) ?? '')
    } catch {
      // private mode
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    box.current?.focus()
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])
  // the link follows the name it is signed with
  useEffect(() => {
    if (viewer) return
    let live = true
    void encodeScene(ships, scene, owner).then((c) => live && setCode(c))
    return () => {
      live = false
    }
  }, [viewer, ships, scene, owner])

  const picture = (as: PictureType, scale: number) => {
    const key = `${as}|${scale}`
    let p = made.current.get(key)
    if (!p) {
      p = renderPicture(input, sprites, source, scale, as)
      made.current.set(key, p)
    }
    return p
  }
  const say = (text: string) => {
    setSaid(text)
    setTimeout(() => setSaid((s) => (s === text ? '' : s)), 3200)
  }
  const title = scene.title || t('Ma flotte')
  const count = input.layout.ships.reduce((n, p) => n + (input.entries.get(p.id)?.count ?? 0), 0)
  const url = code ? `${window.location.origin}${ARMADA_PATH}?d=${code}` : ''
  const words = `${title} · ${t('{ships} à l’échelle', { ships: nb(count, 'vaisseau', 'vaisseaux') })}`
  const name = fileName(scene.title || scene.name, kind)
  const sign = (o: string) => {
    setOwner(o)
    try {
      localStorage.setItem(OWNER_KEY, o)
    } catch {
      // private mode: the name holds as long as the page
    }
  }

  const save = async () => {
    setBusy('save')
    try {
      const blob = await picture(kind, hd ? 2 : 1)
      if (!blob) return say(t('L’image n’a pas pu être créée.'))
      download(blob, name)
      track('armada_export', { how: 'download', format: scene.format, view: scene.view, ships: count, hd })
    } finally {
      setBusy('')
    }
  }
  // the clipboard takes PNG only, and wants the picture promised within the click
  const copyPicture = async () => {
    const blob = picture('image/png', 1).then((b) => b ?? Promise.reject(new Error('empty')))
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
  }
  const copy = async () => {
    setBusy('copy')
    try {
      await copyPicture()
      say(t('Image copiée : colle-la où tu veux (Ctrl+V).'))
      track('armada_export', { how: 'copy', format: scene.format, view: scene.view, ships: count })
    } catch {
      say(t('Ce navigateur ne sait pas copier une image : télécharge-la.'))
    } finally {
      setBusy('')
    }
  }
  const send = async () => {
    setBusy('send')
    try {
      const blob = await picture(kind, hd ? 2 : 1)
      if (!blob) return
      const file = new File([blob], name, { type: kind })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title, text: words })
      else await navigator.share({ title, text: words, url })
      track('armada_export', { how: 'share', format: scene.format, view: scene.view, ships: count })
    } catch {
      // share sheet closed
    } finally {
      setBusy('')
    }
  }
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      say(t('Lien copié.'))
      track('armada_export', { how: 'link', format: scene.format, view: scene.view, ships: count })
    } catch {
      // no clipboard: the link stays selectable in its field
    }
  }
  // open the post tab at once (browsers block windows opened later) and copy the picture meanwhile
  const post = (network: 'x' | 'reddit' | 'bluesky') => {
    const q = encodeURIComponent
    const to =
      network === 'x'
        ? `https://x.com/intent/post?text=${q(words)}&url=${q(url)}`
        : network === 'reddit'
          ? `https://www.reddit.com/submit?title=${q(words)}&url=${q(url)}`
          : `https://bsky.app/intent/compose?text=${q(`${words} ${url}`)}`
    window.open(to, '_blank', 'noopener')
    track('armada_export', { how: network, format: scene.format, view: scene.view, ships: count })
    copyPicture().then(
      () => say(t('Image copiée : colle-la dans ton message (Ctrl+V).')),
      () => say(t('Télécharge l’image et joins-la à ton message.')),
    )
  }

  return (
    <div
      className="arm-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t('Exporter et partager')}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="arm-modal-box panel" ref={box} tabIndex={-1}>
        <header>
          <h2>{t('Exporter et partager')}</h2>
          <button type="button" className="arm-icon" aria-label={t('Fermer')} onClick={onClose}>
            ✕
          </button>
        </header>

        <section>
          <h3>{t('L’image')}</h3>
          <div className="arm-modal-row">
            <div className="arm-seg" role="group" aria-label={t('Définition')}>
              <button type="button" className={hd ? '' : 'is-on'} aria-pressed={!hd} onClick={() => setHd(false)}>
                {layout.W} × {layout.H}
              </button>
              <button type="button" className={hd ? 'is-on' : ''} aria-pressed={hd} onClick={() => setHd(true)}>
                {t('HD')} {layout.W * 2} × {layout.H * 2}
              </button>
            </div>
            {clear ? (
              <span className="muted arm-hint">{t('PNG à fond transparent')}</span>
            ) : (
              <div className="arm-seg" role="group" aria-label={t('Type de fichier')}>
                <button type="button" className={type === 'image/png' ? 'is-on' : ''} aria-pressed={type === 'image/png'} onClick={() => setType('image/png')}>
                  PNG
                </button>
                <button
                  type="button"
                  className={type === 'image/jpeg' ? 'is-on' : ''}
                  aria-pressed={type === 'image/jpeg'}
                  title={t('Plus léger, pour les sites qui limitent le poids')}
                  onClick={() => setType('image/jpeg')}
                >
                  JPG
                </button>
              </div>
            )}
          </div>
          <div className="arm-modal-row">
            <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => void save()}>
              <Icon name="i-download" size={15} /> {busy === 'save' ? t('Préparation…') : t('Télécharger')}
            </button>
            {typeof ClipboardItem !== 'undefined' ? (
              <button type="button" className="btn btn--ghost" disabled={Boolean(busy)} onClick={() => void copy()}>
                <Icon name="i-bookmark" size={15} /> {busy === 'copy' ? t('Préparation…') : t('Copier l’image')}
              </button>
            ) : null}
            {typeof navigator !== 'undefined' && 'share' in navigator ? (
              <button type="button" className="btn btn--ghost" disabled={Boolean(busy)} onClick={() => void send()}>
                <Icon name="i-share" size={15} /> {t('Envoyer…')}
              </button>
            ) : null}
          </div>
        </section>

        <section>
          <h3>{t('Sur les réseaux')}</h3>
          <p className="muted arm-hint">{t('Le message s’ouvre avec le lien de ta scène, et l’image est copiée : il ne reste qu’à la coller.')}</p>
          <div className="arm-modal-row">
            <button type="button" className="btn btn--ghost" disabled={!url} onClick={() => post('x')}>
              X
            </button>
            <button type="button" className="btn btn--ghost" disabled={!url} onClick={() => post('reddit')}>
              Reddit
            </button>
            <button type="button" className="btn btn--ghost" disabled={!url} onClick={() => post('bluesky')}>
              Bluesky
            </button>
            <span className="muted arm-hint">{t('Discord : copie l’image et colle-la dans le salon.')}</span>
          </div>
        </section>

        <section>
          <h3>{t('Le lien de la scène')}</h3>
          <p className="muted arm-hint">
            {viewer
              ? t('Ce lien rouvre cette scène telle que tu la vois.')
              : t('Il rouvre cette scène telle qu’elle est maintenant, avec ses vaisseaux et ses peintures. Rien n’est envoyé sur un serveur.')}
          </p>
          {viewer ? null : (
            <label className="arm-row">
              <span>{t('Signé par')}</span>
              <input className="arm-input" value={owner} maxLength={32} placeholder={t('Ton pseudo (facultatif)')} onChange={(e) => sign(e.target.value)} />
            </label>
          )}
          <div className="arm-modal-row">
            <input className="arm-input arm-url" value={url} readOnly aria-label={t('Lien de la scène')} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn btn--ghost" disabled={!url} onClick={() => void copyLink()}>
              {t('Copier le lien')}
            </button>
          </div>
        </section>

        <p className="arm-said" role="status" aria-live="polite">
          {said || (sharedBy && viewer ? t('Scène partagée par {owner}', { owner: sharedBy }) : '')}
        </p>
      </div>
    </div>
  )
}
