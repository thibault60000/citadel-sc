'use client'

import { useEffect, useRef, useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { nb } from '@/lib/ui'
import { addOwned, useOwned } from '@/lib/crafting/owned-store'
import { LIVE_FOLDER, LogScanner, matchNames, namesFromText, type Matched } from '@/lib/crafting/owned-log'
import { Icon } from './icon'
import '@/styles/fleet-import.css'
import '@/styles/blueprint-import.css'

// owned blueprints read in the browser from the game's logs (Game.log and logbackups); nothing is sent, only names are kept

// a log, a list, or a file Windows shows without its extension (Game.log reads « Game »)
const READABLE = /\.(log|txt|json|csv)$|^[^.]+$/i
// out of a folder only the logs are read: the game's folder holds other files (settings, login data)
const LOGFILE = /\.log$|^game$/i
const MAX_OTHER = 6_000_000
// a file dropped by itself is read whatever its name, up to this size (the logs run to tens of MB)
const MAX_ANY = 300_000_000

// folders are opened; for the LIVE folder only its logbackups folder is read, not the rest of the game
type Picked = { f: File; loose: boolean }
async function dropped(dt: DataTransfer): Promise<Picked[]> {
  const entries = [...dt.items].map((i) => (i.kind === 'file' ? i.webkitGetAsEntry?.() : null))
  if (!entries.some((e) => e?.isDirectory)) return [...dt.files].map((f) => ({ f, loose: true }))
  const out: Picked[] = []
  const fileOf = (e: FileSystemFileEntry) => new Promise<File | null>((ok) => e.file(ok, () => ok(null)))
  const list = (d: FileSystemDirectoryEntry) =>
    new Promise<FileSystemEntry[]>((ok) => {
      const r = d.createReader()
      const all: FileSystemEntry[] = []
      // a reader hands a folder over in batches of 100
      const next = () =>
        r.readEntries(
          (batch) => (batch.length ? (all.push(...batch), next()) : ok(all)),
          () => ok(all),
        )
      next()
    })
  const walk = async (e: FileSystemEntry, depth: number) => {
    if (e.isFile) {
      const f = await fileOf(e as FileSystemFileEntry)
      if (f) out.push({ f, loose: depth === 0 })
    } else if (e.isDirectory && (depth === 0 || /^logbackups$/i.test(e.name))) {
      for (const c of await list(e as FileSystemDirectoryEntry)) await walk(c, depth + 1)
    }
  }
  for (const e of entries) if (e) await walk(e, 0)
  return out
}

// a chosen folder: its own files and those of its logbackups folder
const fromFolder = (list: FileList | null) =>
  [...(list ?? [])]
    .filter((f) => {
      const parts = (f.webkitRelativePath || f.name).split('/')
      return parts.length <= 2 || (parts.length === 3 && /^logbackups$/i.test(parts[1]))
    })
    .map((f) => ({ f, loose: false }))

interface Scanned {
  // false for a pasted list
  read?: boolean
  // logs read, and files that could not be (an open game holds Game.log)
  logs: number
  failed: number
}

// read in pieces, since a Game.log can run to tens of MB
async function scanFile(f: File, scan: LogScanner, extra: string[], seen: Scanned) {
  if (/\.(json|csv|txt)$/i.test(f.name) && f.size <= MAX_OTHER) {
    const text = await f.text()
    const before = scan.stamped
    scan.push(text)
    scan.end()
    if (scan.stamped > before) seen.logs++
    else extra.push(...namesFromText(text))
    return
  }
  const before = scan.stamped
  const reader = f.stream().pipeThrough(new TextDecoderStream()).getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    scan.push(value)
  }
  scan.end()
  if (scan.stamped > before) seen.logs++
}

interface Found {
  pasted: boolean
  files: number
  logs: number
  failed: number
  names: string[]
  matched: Matched
  fresh: number
  // notifications of the game seen, and lines about blueprints that were not understood
  notices: number
  hints: string[]
  mentions: number
  // the time span the logs cover
  first: number | null
  last: number | null
}

export function BlueprintImport({ names, starter }: { names: { slug: string; name: string }[]; starter: string[] }) {
  const t = useT()
  const s = useOwned()
  const [open, setOpen] = useState(false)
  const [found, setFound] = useState<Found | null>(null)
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [paste, setPaste] = useState('')
  const [copied, setCopied] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)
  const have = new Set([...s.owned, ...starter])
  const day = (ms: number) => new Date(ms).toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' })

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const close = () => {
    setOpen(false)
    setFound(null)
    setAdded(null)
  }

  // translated plan names, loaded with the first log (a translated game writes them)
  const aliases = useRef<Record<string, string[]> | null>(null)
  const refs = async () => {
    if (!aliases.current) {
      try {
        aliases.current = (await (await fetch('/api/blueprint-aliases')).json()) as Record<string, string[]>
      } catch {
        aliases.current = {}
      }
    }
    const a = aliases.current
    return names.map((n) => ({ ...n, aliases: a[n.name] }))
  }

  const examine = async (scan: LogScanner, extra: string[], files: number, seen: Scanned = { logs: 0, failed: 0 }) => {
    const all = [...new Set([...scan.names.keys(), ...extra])]
    const matched = matchNames(all, await refs())
    setFound({
      pasted: !seen.read,
      files,
      logs: seen.logs,
      failed: seen.failed,
      names: all,
      matched,
      fresh: matched.slugs.filter((x) => !have.has(x)).length,
      notices: scan.notices,
      hints: scan.hints,
      mentions: scan.mentions,
      first: scan.first,
      last: scan.last,
    })
    setAdded(null)
  }

  const read = async (picked: Picked[]) => {
    if (file.current) file.current.value = ''
    if (folder.current) folder.current.value = ''
    if (!picked.length) return
    const files = picked.filter(({ f, loose }) => (loose ? READABLE.test(f.name) || f.size <= MAX_ANY : LOGFILE.test(f.name))).map(({ f }) => f)
    setBusy(true)
    const scan = new LogScanner()
    const extra: string[] = []
    const seen: Scanned = { read: true, logs: 0, failed: 0 }
    for (const f of files) {
      try {
        await scanFile(f, scan, extra, seen)
      } catch {
        // an unreadable file (the game open holds Game.log): the others still count
        seen.failed++
        scan.end()
      }
    }
    await examine(scan, extra, files.length, seen)
    setBusy(false)
  }

  const readPaste = () => {
    const scan = new LogScanner()
    scan.push(paste)
    scan.end()
    void examine(scan, scan.names.size ? [] : namesFromText(paste), 0)
  }

  const add = () => {
    if (!found) return
    addOwned(found.matched.slugs)
    setAdded(found.fresh)
    setFound(null)
    setPaste('')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(LIVE_FOLDER)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked: the path stays on screen
    }
  }

  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        <Icon name="i-download" size={14} /> {t('Importer depuis le jeu')}
      </button>
      <dialog ref={dialog} className="bpx" aria-labelledby="bpx-title" onClose={close} onClick={(e) => e.target === dialog.current && close()}>
        <div
          className="bpx-box"
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            void dropped(e.dataTransfer).then(read)
          }}
        >
          <header className="bpx-head">
            <h2 id="bpx-title">{t('Importer mes plans depuis le jeu')}</h2>
            <button type="button" className="bpx-close" onClick={close} aria-label={t('Fermer')}>
              ×
            </button>
          </header>

          <p className="bpx-lead">
            {t(
              'Chaque fois que tu reçois un plan, le jeu l’écrit dans son journal (le fichier Game.log). Le site lit ce journal dans ton navigateur et coche les plans qu’il y trouve. Rien n’est envoyé : seuls les noms des plans sont gardés, sur cet appareil.',
            )}
          </p>

          <ol className="fimp-steps">
            <li>
              <span>
                <b>{t('Ferme le jeu.')}</b> {t('Tant qu’il est ouvert, il bloque Game.log et le navigateur ne peut pas le lire.')}
              </span>
            </li>
            <li>
              <span>
                <b>{t('Ouvre le dossier du jeu.')}</b> {t('Sur Windows, appuie sur Win + R, colle ce chemin et valide :')}
                <span className="bpi-path">
                  <code>{LIVE_FOLDER}</code>
                  <button type="button" className="btn btn--ghost" onClick={() => void copy()}>
                    <Icon name={copied ? 'i-check' : 'i-share'} size={13} /> {copied ? t('Copié') : t('Copier')}
                  </button>
                </span>
                <span className="muted">
                  {t('Si le jeu est installé ailleurs, c’est le dossier LIVE de ton installation (pas PTU : ses plans ne sont pas ceux de ton compte).')}
                </span>
              </span>
            </li>
            <li>
              <span>
                <b>{t('Donne ce dossier au site.')}</b>{' '}
                {t(
                  'Le plus simple : clique sur « Choisir le dossier LIVE » et sélectionne-le. Le site n’y lit que Game.log et les anciens journaux du dossier logbackups, rien d’autre. Ton navigateur te demandera de confirmer un « envoi » : rien ne quitte ton ordinateur, les fichiers sont lus sur place.',
                )}
              </span>
            </li>
          </ol>

          <div className="bpx-pick">
            <button type="button" className="btn" onClick={() => folder.current?.click()} disabled={busy}>
              <Icon name="i-download" size={14} /> {t('Choisir le dossier LIVE')}
            </button>
            <button type="button" className={`fimp-drop${over ? ' is-over' : ''}`} onClick={() => file.current?.click()} disabled={busy}>
              <Icon name="i-arrow-up" size={22} />
              <b>{busy ? t('Lecture en cours…') : t('Ou choisis les fichiers un par un')}</b>
              <span>{t('Game.log (Windows l’affiche souvent « Game ») et les fichiers « Game Build(…) » de logbackups, ou glisse-les ici')}</span>
            </button>
          </div>
          <input ref={file} type="file" multiple hidden onChange={(e) => void read([...(e.target.files ?? [])].map((f) => ({ f, loose: true })))} />
          <input ref={folder} type="file" multiple hidden {...{ webkitdirectory: '' }} onChange={(e) => void read(fromFolder(e.target.files))} />

          {found ? (
            <div className="fimp-result" role="status">
              {found.names.length ? (
                <p>
                  <b>{nb(found.matched.slugs.length, 'plan reconnu', 'plans reconnus')}</b>
                  {found.files ? ` · ${nb(found.files, 'fichier lu', 'fichiers lus')}` : ''}
                  {' · '}
                  {found.fresh ? t('{n} nouveaux pour toi', { n: found.fresh }) : t('rien de nouveau')}
                  {found.matched.unknown.length ? ` · ${nb(found.matched.unknown.length, 'nom inconnu', 'noms inconnus')}` : ''}
                </p>
              ) : null}
              {found.names.length && found.first && found.last ? (
                <p className="muted">
                  {t('Tes journaux vont du {from} au {to} : un plan reçu avant le {from} n’y est plus, coche-le à la main dans « Tous les plans ».', {
                    from: day(found.first),
                    to: day(found.last),
                  })}
                </p>
              ) : null}
              {found.names.length ? null : !found.pasted && !found.files ? (
                <p role="alert">
                  {t(
                    'Aucun fichier du journal dans ce que tu as donné. Choisis le dossier LIVE, ou le fichier Game (Game.log) et les fichiers du dossier logbackups.',
                  )}
                </p>
              ) : found.logs && found.first && found.last ? (
                <p role="alert">
                  <b>
                    {t('Aucun plan reçu dans tes journaux du {from} au {to} ({files}).', {
                      from: day(found.first),
                      to: day(found.last),
                      files: nb(found.logs, 'fichier', 'fichiers'),
                    })}
                  </b>{' '}
                  {t(
                    'Le jeu n’écrit un plan dans son journal qu’au moment où tu le reçois, et il efface ses vieux journaux : un plan obtenu avant le {from} n’y figure plus, et aucun autre fichier du jeu ne garde la liste de tes plans. Coche-les à la main avec « Je l’ai ? » dans l’onglet « Tous les plans ».',
                    { from: day(found.first) },
                  )}
                </p>
              ) : found.logs ? (
                <p role="alert">
                  {t('Journaux du jeu lus : {n}, mais aucun plan reçu dedans.', { n: found.logs })}{' '}
                  {t(
                    'Un plan n’y est noté que le jour où tu le reçois : prends aussi les anciens fichiers du dossier logbackups. Si ton jeu est dans une autre langue que l’anglais, le français, l’allemand ou l’italien, colle les noms à la main.',
                  )}
                </p>
              ) : found.failed && found.failed === found.files ? null : (
                <p role="alert">{t('Aucun plan reçu dans ces fichiers. Prends Game.log et les fichiers de logbackups du dossier LIVE.')}</p>
              )}
              {!found.names.length && found.logs ? (
                <details className="fimp-unknown" open={found.hints.length > 0}>
                  <summary>{t('Ce que le site a vu dans tes journaux')}</summary>
                  <p className="muted">
                    {t('{n} notifications du jeu lues.', { n: found.notices })}{' '}
                    {t('Le mot « Blueprint » apparaît {n} fois dans ces fichiers.', { n: found.mentions })}{' '}
                    {found.hints.length
                      ? t(
                          'Ces lignes parlent de plans mais le site ne sait pas encore les lire : copie-les et envoie-les avec le bouton « Bug ou avis ? » en bas de la page, on corrigera l’import.',
                        )
                      : t('Aucune autre ligne de ces journaux ne parle d’un plan.')}
                  </p>
                  {found.hints.length ? <pre className="bpx-hints">{found.hints.join('\n')}</pre> : null}
                </details>
              ) : null}
              {found.failed ? (
                <p role="alert">
                  {t(
                    'Fichiers illisibles ({n}) : le jeu ouvert bloque Game.log. Ferme le jeu et recommence, ou prends seulement les fichiers du dossier logbackups.',
                    { n: found.failed },
                  )}
                </p>
              ) : null}
              {found.matched.unknown.length ? (
                <details className="fimp-unknown">
                  <summary>{t('Noms que le site ne connaît pas')}</summary>
                  <ul>
                    {found.matched.unknown.slice(0, 60).map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
              {found.fresh ? (
                <div className="fimp-act">
                  <button type="button" className="btn" onClick={add}>
                    {t('Ajouter à mes plans')} ({found.fresh})
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
          {added !== null ? (
            <div className="fimp-done" role="status">
              <Icon name="i-check" size={16} /> {t('{n} plans ajoutés à ta liste.', { n: added })}{' '}
              <Link href="/crafting?plans=mine" onClick={close}>
                {t('Voir mes plans')} →
              </Link>
            </div>
          ) : null}

          <details className="bpx-more">
            <summary>{t('Pourquoi il me manque des plans ?')}</summary>
            <ul>
              <li>
                {t(
                  'Le jeu n’écrit un plan dans son journal qu’au moment où tu le reçois, et il finit par effacer ses vieux journaux (dossier logbackups). Aucun autre fichier du jeu ne garde la liste de tes plans : un plan reçu avant ton plus vieux journal ne peut plus être retrouvé.',
                )}
              </li>
              <li>{t('Le plan de départ, que tout le monde a, n’est pas noté : le site le compte d’office.')}</li>
              <li>
                {t(
                  'Le jeu en anglais, ou traduit en français, allemand ou italien, est reconnu. Pour une autre langue, colle les noms des plans à la main ci-dessous.',
                )}
              </li>
              <li>{t('Après chaque session où tu reçois des plans, refais l’import : le site les garde, même quand le jeu efface ses journaux.')}</li>
              <li>
                {t(
                  'Pour le reste, coche « Je l’ai ? » sur la carte du plan, dans l’onglet « Tous les plans ». L’import ne fait qu’ajouter : il ne décoche jamais rien.',
                )}
              </li>
            </ul>
          </details>

          <details className="fimp-unknown">
            <summary>{t('Ou coller une liste de noms de plans')}</summary>
            <div className="bpi-paste">
              <textarea
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                rows={5}
                placeholder={t('Un nom par ligne, des lignes du journal, un export JSON ou CSV…')}
                aria-label={t('Liste de plans à importer')}
              />
              <button type="button" className="btn btn--ghost" onClick={readPaste} disabled={!paste.trim()}>
                {t('Lire la liste')}
              </button>
            </div>
          </details>
        </div>
      </dialog>
    </>
  )
}
