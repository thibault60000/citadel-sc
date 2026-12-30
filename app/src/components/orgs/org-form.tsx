'use client'
// an organisation's identity (name, tag, description, links, logo, banner) for creation and settings
// links are completed and checked on blur; a card previews it as members will see it
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useHref, useT } from '@/i18n/client'
import { ORG_LIMITS, slugify } from '@/lib/orgs/model'
import { Icon } from '@/components/icon'
import { ErrorLine, ERRORS, postJson, useOrgAction } from './org-ui'
import { Field, focusFirstError, helpId, normalizeDiscord, normalizeUrl, urlProblem, useLeaveGuard } from './form-kit'

interface OrgFields {
  name: string
  tag: string
  description: string
  website: string
  discord: string
}

const EMPTY: OrgFields = { name: '', tag: '', description: '', website: '', discord: '' }
const cleanTag = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)

// initials of a several-word name, the start of a single word
export function suggestTag(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w && !/^(the|of|de|du|des|la|le|les|l|d|et|and)$/i.test(w))
  if (!words.length) return ''
  if (words.length === 1) return cleanTag(words[0]).slice(0, 4)
  return cleanTag(words.map((w) => w[0]).join('')).slice(0, 6)
}

export function OrgForm({ slug, initial, tips }: { slug?: string; initial?: OrgFields; tips?: React.ReactNode }) {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const start = initial ?? EMPTY
  const [f, setF] = useState<OrgFields>(start)
  const [base, setBase] = useState<OrgFields>(start)
  // the tag follows the name until the player types one
  const [tagTyped, setTagTyped] = useState(Boolean(initial?.tag))
  const [touched, setTouched] = useState<Partial<Record<keyof OrgFields, boolean>>>({})
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverField, setServerField] = useState<{ k: keyof OrgFields; msg: string } | null>(null)
  const act = useOrgAction(slug ?? '')
  const dirty = (Object.keys(f) as (keyof OrgFields)[]).some((k) => f[k].trim() !== base[k].trim())
  useLeaveGuard(dirty && !busy)
  useEffect(() => {
    if (!saved) return
    const id = setTimeout(() => setSaved(false), 4000)
    return () => clearTimeout(id)
  }, [saved])

  const set = <K extends keyof OrgFields>(k: K, v: OrgFields[K]) => {
    setSaved(false)
    setServerField((s) => (s?.k === k ? null : s))
    setF((x) => ({ ...x, [k]: v, ...(k === 'name' && !tagTyped ? { tag: suggestTag(v) } : {}) }))
  }
  const leave = (k: keyof OrgFields) => setTouched((x) => ({ ...x, [k]: true }))

  // shown once the field was left or the form sent
  const problems: Partial<Record<keyof OrgFields, string>> = {}
  if (f.name.trim().length < 3) problems.name = t('Il faut un nom d’au moins 3 caractères.')
  if (f.tag.length < 2) problems.tag = t('Il faut un tag de 2 à 6 lettres ou chiffres.')
  const web = urlProblem(f.website)
  if (web) problems.website = t('Cette adresse n’est pas valable. Exemple : https://mon-orga.fr')
  const disc = urlProblem(f.discord, true)
  if (disc)
    problems.discord =
      disc === 'discord'
        ? t('Ce n’est pas une invitation Discord. Exemple : https://discord.gg/abc123')
        : t('Cette adresse n’est pas valable. Exemple : https://discord.gg/abc123')
  const shown = (k: keyof OrgFields) => (serverField?.k === k ? serverField.msg : touched[k] || tried ? (problems[k] ?? null) : null)
  const valid = !Object.keys(problems).length

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    const out = { ...f, name: f.name.trim(), website: normalizeUrl(f.website), discord: normalizeDiscord(f.discord) }
    setF(out)
    if (!valid) {
      setTimeout(() => focusFirstError(form.current), 0)
      return
    }
    if (slug) {
      if (await act.run('update', { ...out })) {
        setBase(out)
        setSaved(true)
      }
      return
    }
    setBusy(true)
    setError(null)
    const res = await postJson('/api/orgs', out)
    if (typeof res.error === 'string') {
      setBusy(false)
      const msg = t(ERRORS[res.error] ?? ERRORS.unavailable)
      if (res.error === 'name' || res.error === 'tag') setServerField({ k: res.error, msg })
      else setError(msg)
      return
    }
    setBase(out)
    router.push(href(`/orgs/${res.slug}/settings?created=1`))
  }

  const fieldProps = (k: keyof OrgFields) => ({
    id: `org-${k}`,
    'aria-invalid': shown(k) ? true : undefined,
    'aria-describedby': helpId(`org-${k}`),
    onBlur: () => leave(k),
  })

  return (
    <div className={slug ? undefined : 'org-form-wrap'}>
      <form className="org-form" onSubmit={submit} noValidate ref={form}>
        <div className="org-row">
          <Field
            id="org-name"
            className="org-grow"
            label={t('Nom de l’organisation')}
            count={f.name.length}
            max={ORG_LIMITS.name}
            error={shown('name')}
            hint={t('Le nom complet, tel qu’il apparaît en jeu.')}
          >
            <input
              {...fieldProps('name')}
              className="org-input"
              value={f.name}
              onChange={(e) => set('name', e.target.value)}
              maxLength={ORG_LIMITS.name}
              autoComplete="organization"
              placeholder={t('Les Veilleurs de Pyro')}
              autoFocus={!slug}
            />
          </Field>
          <Field
            id="org-tag"
            className="org-tag-field"
            label={t('Tag')}
            count={f.tag.length}
            max={6}
            error={shown('tag')}
            hint={!tagTyped && f.tag ? t('Proposé d’après le nom : change-le si tu veux.') : t('2 à 6 lettres ou chiffres.')}
          >
            <span className="org-tag-input">
              <span aria-hidden="true">[</span>
              <input
                {...fieldProps('tag')}
                className="org-input org-mono"
                value={f.tag}
                onChange={(e) => {
                  setTagTyped(true)
                  set('tag', cleanTag(e.target.value))
                }}
                placeholder="PYRO"
                autoCapitalize="characters"
                spellCheck={false}
              />
              <span aria-hidden="true">]</span>
            </span>
          </Field>
        </div>
        <Field
          id="org-description"
          label={t('Présentation')}
          optional
          count={f.description.length}
          max={ORG_LIMITS.description}
          hint={t('Ce que fait l’orga, quand elle joue, son ambiance, qui elle cherche. Les retours à la ligne sont gardés.')}
        >
          <textarea
            {...fieldProps('description')}
            className="org-input"
            rows={6}
            value={f.description}
            onChange={(e) => set('description', e.target.value)}
            maxLength={ORG_LIMITS.description}
            placeholder={t('Orga francophone axée minage et logistique. Sorties le mercredi et le samedi soir, débutants bienvenus.')}
          />
        </Field>
        <div className="org-row">
          <Field id="org-website" className="org-grow" label={t('Site web')} optional error={shown('website')} hint={t('Le https:// s’ajoute tout seul.')}>
            <input
              {...fieldProps('website')}
              className="org-input"
              type="url"
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              value={f.website}
              onChange={(e) => set('website', e.target.value)}
              onBlur={() => {
                leave('website')
                if (f.website.trim()) set('website', normalizeUrl(f.website))
              }}
              placeholder="mon-orga.fr"
            />
          </Field>
          <Field
            id="org-discord"
            className="org-grow"
            label={t('Invitation Discord')}
            optional
            error={shown('discord')}
            hint={t('Choisis une invitation sans expiration : celles par défaut ne durent que 7 jours.')}
          >
            <input
              {...fieldProps('discord')}
              className="org-input"
              inputMode="url"
              spellCheck={false}
              value={f.discord}
              onChange={(e) => set('discord', e.target.value)}
              onBlur={() => {
                leave('discord')
                if (f.discord.trim()) set('discord', normalizeDiscord(f.discord))
              }}
              placeholder="discord.gg/abc123"
            />
          </Field>
        </div>
        <ErrorLine error={error ?? act.error} />
        <div className="org-actions org-submit">
          <button className="btn" type="submit" disabled={busy || act.busy || (Boolean(slug) && !dirty)}>
            {busy || act.busy ? t('Enregistrement…') : slug ? t('Enregistrer') : t('Créer l’organisation')}
          </button>
          {slug && dirty ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setF(base)
                setTouched({})
                setTried(false)
              }}
            >
              {t('Annuler les changements')}
            </button>
          ) : null}
          {saved ? (
            <span className="org-ok" role="status">
              <Icon name="i-check" size={14} /> {t('Enregistré')}
            </span>
          ) : slug && dirty ? (
            <span className="org-dim org-small">{t('Modifications non enregistrées')}</span>
          ) : null}
        </div>
      </form>
      {/* settings show the banner above, so the preview is for creation only */}
      {slug ? null : <OrgPreview f={f}>{tips}</OrgPreview>}
    </div>
  )
}

// live preview as members will see it
function OrgPreview({ f, children }: { f: OrgFields; children?: React.ReactNode }) {
  const t = useT()
  const address = slugify(f.name.trim() || 'orga')
  return (
    <aside className="org-preview" aria-label={t('Aperçu')}>
      <p className="org-label">{t('Aperçu')}</p>
      <div className="org-preview-card">
        <span className="org-logo org-logo--m">
          <span className="org-logo-tag">{(f.tag || '?').slice(0, 4)}</span>
        </span>
        <span className="org-preview-text">
          <span className="org-kicker">[{f.tag || '…'}]</span>
          <b>{f.name.trim() || t('Nom de l’organisation')}</b>
          {f.description.trim() ? <small>{f.description.trim().split('\n')[0]}</small> : null}
        </span>
      </div>
      <p className="org-small org-dim">
        {t('Adresse de la page')} · <code>/orgs/{address}</code>
      </p>
      {children}
    </aside>
  )
}

const MAX_BYTES = 6 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

// dropped or chosen, checked here (kind, weight), shown at once, cropped by the server
export function ImageField({ slug, kind, version }: { slug: string; kind: 'logo' | 'banner'; version: number }) {
  const t = useT()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [local, setLocal] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const id = `org-${kind}-file`
  useEffect(() => () => void (local && URL.revokeObjectURL(local)), [local])
  const send = async (file: File | null, remove = false) => {
    setError(null)
    if (file) {
      if (!TYPES.includes(file.type)) return setError(t('Formats acceptés : PNG, JPEG, WebP ou GIF.'))
      if (file.size > MAX_BYTES) return setError(t('Le fichier est trop lourd : 6 Mo au plus.'))
      setLocal(URL.createObjectURL(file))
    }
    setBusy(true)
    try {
      const res = await fetch(`/api/orgs/${encodeURIComponent(slug)}/image?k=${kind}${remove ? '&remove=1' : ''}`, { method: 'POST', body: file ?? undefined })
      const out = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(t(ERRORS[out.error ?? ''] ?? ERRORS.unavailable))
        setLocal(null)
      } else router.refresh()
    } catch {
      setError(t(ERRORS.unavailable))
      setLocal(null)
    } finally {
      setBusy(false)
    }
  }
  const src = local ?? (version ? `/api/orgs/${encodeURIComponent(slug)}/image?k=${kind}&v=${version}` : null)
  return (
    <div className={`org-image org-image--${kind}`}>
      <label
        htmlFor={id}
        className={`org-image-box${over ? ' is-over' : ''}${busy ? ' is-busy' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          const file = e.dataTransfer.files?.[0]
          if (file && !busy) void send(file)
        }}
      >
        {src ? <img src={src} alt="" /> : null}
        <span className="org-image-cue">
          <Icon name="i-download" size={18} />
          {busy ? t('Envoi…') : src ? t('Glisse une image ici pour la remplacer') : t('Glisse une image ici ou clique pour la choisir')}
        </span>
      </label>
      <input
        id={id}
        type="file"
        accept={TYPES.join(',')}
        className="org-file"
        disabled={busy}
        onChange={(e) => void send(e.target.files?.[0] ?? null).then(() => (e.target.value = ''))}
      />
      <div className="org-actions">
        <label htmlFor={id} className="btn btn--ghost" aria-disabled={busy || undefined}>
          {kind === 'logo' ? (version ? t('Changer le logo') : t('Choisir un logo')) : version ? t('Changer la bannière') : t('Choisir une bannière')}
        </label>
        {version ? (
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void send(null, true)}>
            {t('Retirer')}
          </button>
        ) : null}
      </div>
      <p className="of-hint">
        {kind === 'logo' ? t('Carré, recadré en 320 × 320. Un fond uni ressort mieux.') : t('Large, recadrée en 1600 × 400 : garde l’essentiel au centre.')}{' '}
        {t('PNG, JPEG, WebP ou GIF, 6 Mo au plus.')}
      </p>
      <ErrorLine error={error} />
    </div>
  )
}
