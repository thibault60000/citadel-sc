'use client'
// ranks and their rights, member ranks, exclusion, invitations, sharing and leaving
// (the founder hands over first, or deletes the organisation)
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useHref, useT } from '@/i18n/client'
import { PERM_LABEL, PERMS, type Perm } from '@/lib/orgs/model'
import { InlineConfirm } from '@/components/floating'
import { Icon } from '@/components/icon'
import { nb } from '@/lib/ui'
import { ErrorLine, useOrgAction, When } from './org-ui'
import { Choice, Switch } from './form-kit'

interface RankView {
  id: string
  name: string
  position: number
  perms: Perm[]
  founder: boolean
  count: number
}

export function RanksEditor({
  slug,
  ranks,
  myPosition,
  founder,
  myPerms,
}: {
  slug: string
  ranks: RankView[]
  myPosition: number
  founder: boolean
  myPerms: Perm[]
}) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  const editable = (r: RankView) => !r.founder && (founder || r.position > myPosition)
  const [pick, setPick] = useState(ranks.find(editable)?.id ?? ranks[0]?.id)
  const cur = ranks.find((r) => r.id === pick) ?? ranks[0]
  const [name, setName] = useState(cur?.name ?? '')
  const [perms, setPerms] = useState<Perm[]>(cur?.perms ?? [])
  const [fresh, setFresh] = useState('')
  const choose = (r: RankView) => {
    setPick(r.id)
    setName(r.name)
    setPerms(r.perms)
  }
  const can = cur ? editable(cur) : false
  const dirty = cur && (name !== cur.name || perms.slice().sort().join() !== cur.perms.slice().sort().join())
  return (
    <section className="org-ranks">
      <div className="org-section-head">
        <h2>{t('Rangs')}</h2>
      </div>
      <ol className="org-rank-list">
        {ranks.map((r, i) => (
          <li key={r.id}>
            <button type="button" aria-pressed={r.id === pick} onClick={() => choose(r)}>
              <span className="org-mono org-dim">{String(i + 1).padStart(2, '0')}</span>
              <b>{r.name}</b>
              <span className="org-mono org-dim">{r.founder ? t('fondateur') : nb(r.count, 'membre', 'membres')}</span>
            </button>
            {editable(r) ? (
              <span className="org-rank-move">
                <button
                  type="button"
                  className="org-icon-btn"
                  disabled={busy}
                  aria-label={t('Monter {name}', { name: r.name })}
                  onClick={() => void run('rank-move', { rankId: r.id, dir: 'up' })}
                >
                  <Icon name="i-arrow-up" size={14} />
                </button>
                <button
                  type="button"
                  className="org-icon-btn"
                  disabled={busy}
                  aria-label={t('Descendre {name}', { name: r.name })}
                  onClick={() => void run('rank-move', { rankId: r.id, dir: 'down' })}
                >
                  <Icon name="i-arrow-down" size={14} />
                </button>
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      {cur ? (
        <div className="panel org-pad">
          <label className="org-field">
            <span className="org-label">{t('Nom du rang')}</span>
            <input className="org-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} disabled={!can} />
          </label>
          {cur.founder ? (
            <p className="org-flag">{t('Le rang du fondateur a tous les droits et ne se modifie pas.')}</p>
          ) : !can ? (
            <p className="org-flag">{t('Ce rang est au-dessus du tien ou au même niveau.')}</p>
          ) : null}
          <p className="org-label" style={{ marginTop: 16 }}>
            {t('Droits')}
          </p>
          <ul className="org-perms">
            {PERMS.map((p) => (
              <li key={p}>
                <label className="org-check">
                  <input
                    type="checkbox"
                    checked={cur.founder || perms.includes(p)}
                    disabled={!can || (!founder && !myPerms.includes(p))}
                    onChange={(e) => setPerms((x) => (e.target.checked ? [...x, p] : x.filter((y) => y !== p)))}
                  />
                  <span>
                    <b>{t(PERM_LABEL[p].label)}</b>
                    <small>{t(PERM_LABEL[p].hint)}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {can ? (
            <div className="org-actions">
              <button
                type="button"
                className="btn"
                disabled={busy || !dirty || !name.trim()}
                onClick={() => void run('rank-update', { rankId: cur.id, name, perms })}
              >
                {t('Enregistrer le rang')}
              </button>
              {dirty ? (
                <button type="button" className="btn btn--ghost" onClick={() => choose(cur)}>
                  {t('Annuler les changements')}
                </button>
              ) : null}
              <InlineConfirm
                label={t('Supprimer')}
                question={t('Supprimer ce rang ? Ses membres passent au dernier rang.')}
                yes={t('Supprimer')}
                onConfirm={() => void run('rank-delete', { rankId: cur.id })}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      <form
        className="org-row org-new-rank"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await run('rank-create', { name: fresh })) setFresh('')
        }}
      >
        <label className="org-field org-grow">
          <span className="org-label">{t('Nouveau rang')}</span>
          <input
            className="org-input"
            value={fresh}
            onChange={(e) => setFresh(e.target.value)}
            maxLength={30}
            placeholder={t('Recrue, Pilote, Logisticien…')}
          />
        </label>
        <button className="btn btn--ghost org-end" type="submit" disabled={busy || !fresh.trim()}>
          {t('Créer')}
        </button>
      </form>
      <ErrorLine error={error} />
    </section>
  )
}

export function MemberControls({
  slug,
  userId,
  name,
  rankId,
  ranks,
  canRank,
  canKick,
}: {
  slug: string
  userId: string
  name: string
  rankId: string
  ranks: { id: string; name: string }[]
  canRank: boolean
  canKick: boolean
}) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  return (
    <span className="org-inline-actions">
      {canRank ? (
        <select
          className="org-input org-input--s"
          aria-label={t('Rang de {name}', { name })}
          value={rankId}
          disabled={busy}
          onChange={(e) => void run('set-rank', { userId, rankId: e.target.value })}
        >
          {ranks.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      ) : null}
      {canKick ? (
        <InlineConfirm label={t('Exclure')} question={t('Exclure {name} ?', { name })} yes={t('Exclure')} onConfirm={() => void run('kick', { userId })} />
      ) : null}
      {error ? <span className="org-error">{error}</span> : null}
    </span>
  )
}

export function InviteBox({
  slug,
  invites,
  origin,
}: {
  slug: string
  invites: { code: string; expiresAt: string | null; maxUses: number | null; uses: number; byName: string | null }[]
  origin: string
}) {
  const t = useT()
  const href = useHref()
  const { run, busy, error } = useOrgAction(slug)
  const [days, setDays] = useState(7)
  const [uses, setUses] = useState(0)
  const [copied, setCopied] = useState<string | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(null), 2500)
    return () => clearTimeout(id)
  }, [copied])
  const url = (code: string) => `${origin}${href(`/orgs/join/${code}`)}`
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(url(code))
      setCopied(code)
    } catch {
      // no clipboard (an old browser, a page not secure): the link is selected, to copy by hand
      const el = document.getElementById(`inv-${code}`)
      if (el) getSelection()?.selectAllChildren(el)
    }
  }
  // the one just made first
  const list = [...invites].sort((a, b) => Number(b.code === fresh) - Number(a.code === fresh))
  return (
    <section className="panel org-pad org-invites" id="invite">
      <h3>{t('Inviter des joueurs')}</h3>
      <p className="muted org-small">{t('Envoie un lien : le joueur se connecte avec Discord et rejoint l’orga au dernier rang.')}</p>
      <div className="of">
        <div className="of-head">
          <span className="of-label">{t('Valable')}</span>
        </div>
        <Choice
          label={t('Valable')}
          value={days}
          onChange={setDays}
          options={[
            { value: 1, label: t('1 jour') },
            { value: 7, label: t('7 jours') },
            { value: 30, label: t('30 jours') },
            { value: 0, label: t('Toujours') },
          ]}
        />
      </div>
      <div className="of">
        <div className="of-head">
          <span className="of-label">{t('Nombre de joueurs')}</span>
        </div>
        <Choice
          label={t('Nombre de joueurs')}
          value={uses}
          onChange={setUses}
          options={[
            { value: 1, label: '1' },
            { value: 5, label: '5' },
            { value: 10, label: '10' },
            { value: 25, label: '25' },
            { value: 0, label: t('Illimité') },
          ]}
        />
      </div>
      <p className="of-hint">
        {uses === 1
          ? t('Un lien à usage unique : le plus sûr pour une personne précise.')
          : days === 0 && uses === 0
            ? t('Un lien sans limite peut circuler loin : pense à le retirer quand il ne sert plus.')
            : t('Le lien est copié dès sa création.')}
      </p>
      <div className="org-actions">
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={async () => {
            const out = await run('invite', { days, uses })
            if (typeof out?.code === 'string') {
              setFresh(out.code)
              void copy(out.code)
            }
          }}
        >
          <Icon name="i-link" size={15} /> {busy ? t('Création…') : t('Créer un lien')}
        </button>
      </div>
      {list.length ? (
        <ul className="org-invite-list">
          {list.map((i) => (
            <li key={i.code} className={i.code === fresh ? 'is-fresh' : undefined}>
              <code id={`inv-${i.code}`}>{url(i.code)}</code>
              <span className="org-mono org-dim">
                {i.expiresAt ? (
                  <>
                    {t('jusqu’au')} <When iso={i.expiresAt} mode="short" />
                  </>
                ) : (
                  t('sans date de fin')
                )}
                {' · '}
                {i.maxUses ? t('{n} / {max} utilisés', { n: i.uses, max: i.maxUses }) : t('{n} utilisations', { n: i.uses })}
                {i.byName ? ` · ${i.byName}` : ''}
              </span>
              <span className="org-inline-actions">
                <button type="button" className={copied === i.code ? 'btn is-done' : 'btn btn--ghost'} onClick={() => void copy(i.code)}>
                  <Icon name={copied === i.code ? 'i-check' : 'i-link'} size={14} /> {copied === i.code ? t('Copié') : t('Copier')}
                </button>
                <InlineConfirm
                  label=""
                  hint={t('Retirer ce lien')}
                  question={t('Retirer ce lien ?')}
                  yes={t('Retirer')}
                  onConfirm={() => void run('invite-revoke', { code: i.code })}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="of-hint">{t('Aucun lien actif.')}</p>
      )}
      <ErrorLine error={error} />
    </section>
  )
}

export function ShareToggles({ slug, fleet, blueprints }: { slug: string; fleet: boolean; blueprints: boolean }) {
  const t = useT()
  const { run, busy, error } = useOrgAction(slug)
  return (
    <div className="org-share">
      <Switch
        checked={fleet}
        disabled={busy}
        onChange={(v) => void run('share', { fleet: v, blueprints })}
        label={t('Partager ma flotte avec l’orga')}
        hint={t('Les vaisseaux de ta page Ma flotte, visibles des membres.')}
      />
      <Switch
        checked={blueprints}
        disabled={busy}
        onChange={(v) => void run('share', { fleet, blueprints: v })}
        label={t('Partager mes plans de fabrication')}
        hint={t('Pour que l’orga sache qui peut fabriquer quoi.')}
      />
      <ErrorLine error={error} />
    </div>
  )
}

export function LeaveBox({ slug, founder, orgName, others }: { slug: string; founder: boolean; orgName: string; others: { userId: string; name: string }[] }) {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const { run, busy, error } = useOrgAction(slug)
  const [to, setTo] = useState(others[0]?.userId ?? '')
  const [confirm, setConfirm] = useState('')
  const out = (ok: unknown) => {
    if (ok) {
      router.push(href('/orgs'))
      router.refresh()
    }
  }
  if (!founder)
    return (
      <div className="panel org-pad org-actions">
        <InlineConfirm
          label={t('Quitter l’organisation')}
          question={t('Quitter {name} ?', { name: orgName })}
          yes={t('Quitter')}
          onConfirm={() => void run('leave', {}, { refresh: false }).then(out)}
        />
        <ErrorLine error={error} />
      </div>
    )
  return (
    <div className="panel org-pad org-danger org-form">
      <h3>{t('Passer la main ou supprimer')}</h3>
      <p className="muted org-small">{t('Le fondateur ne peut pas partir sans passer la main. Ton rang devient le premier sous celui de fondateur.')}</p>
      {others.length ? (
        <div className="org-row">
          <label className="org-field org-grow">
            <span className="org-label">{t('Nouveau fondateur')}</span>
            <select className="org-input" value={to} onChange={(e) => setTo(e.target.value)}>
              {others.map((o) => (
                <option key={o.userId} value={o.userId}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <InlineConfirm
            label={t('Passer la main')}
            question={t('Donner le rang de fondateur ?')}
            yes={t('Confirmer')}
            onConfirm={() => void run('transfer', { userId: to })}
          />
        </div>
      ) : null}
      <div className="org-row">
        <label className="org-field org-grow">
          <span className="org-label">{t('Pour supprimer l’organisation, tape son nom')}</span>
          <input className="org-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={orgName} />
        </label>
        <button
          type="button"
          className="btn org-btn-danger org-end"
          disabled={busy || confirm !== orgName}
          onClick={() => void run('delete', { confirm }, { refresh: false }).then(out)}
        >
          {t('Supprimer l’organisation')}
        </button>
      </div>
      <ErrorLine error={error} />
    </div>
  )
}
