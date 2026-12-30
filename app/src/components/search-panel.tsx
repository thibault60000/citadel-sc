'use client'

import { currentLang } from '@/i18n/runtime'
import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@/lib/analytics/client'
import { appOf } from '@/lib/apps'
import { CATS, KIND, groupHits, marks, unpackImage, type CatId, type Entry, type Hit } from '@/lib/search/match'
import { useHref, useT } from '@/i18n/client'
import { Icon, type IconName } from './icon'
import { Pic } from './pic'
import '@/styles/search-panel.css'

// the search runs on the server (/api/search): the browser only gets the results it shows
interface Found {
  total: number
  counts: [CatId, number][]
  hits: Hit[]
}
const NONE: Found = { total: 0, counts: [], hits: [] }
const answers = new Map<string, Promise<Found>>()
// the server builds its index for a language on its first search, so warm it once when the palette opens
const warmed = new Set<string>()
function warm() {
  const lang = currentLang()
  if (warmed.has(lang)) return
  warmed.add(lang)
  fetch(`/api/${lang}/search?warm=1`).catch(() => warmed.delete(lang))
}
function ask(q: string, cat: CatId | null): Promise<Found> {
  const key = `${q}|${cat ?? ''}`
  if (!answers.has(key))
    answers.set(
      key,
      fetch(`/api/${currentLang()}/search?q=${encodeURIComponent(q)}${cat ? `&t=${cat}` : ''}`)
        .then((r) => (r.ok ? (r.json() as Promise<Found>) : NONE))
        .catch(() => {
          answers.delete(key)
          return NONE
        }),
    )
  return answers.get(key)!
}

export const KIND_ICON: Record<Entry[0], IconName> = {
  page: 'i-grid',
  guide: 'i-compass',
  event: 'i-event',
  ship: 'i-ship',
  set: 'i-hex',
  armor: 'i-hex',
  weapon: 'i-target',
  part: 'i-chip',
  blueprint: 'i-chip',
  material: 'i-box',
  ore: 'i-chip',
  mining: 'i-pick',
  commodity: 'i-box',
  place: 'i-orbit',
  body: 'i-orbit',
  zone: 'i-target',
  mission: 'i-target',
  wikelo: 'i-bookmark',
  item: 'i-box',
}

// colours and icons from the apps launcher, each link taking its app's (guides take the Guides app's)
const QUICK: { label: string; href: string; icon: IconName }[] = [
  { label: 'Carte stellaire', href: '/map', icon: 'i-orbit' },
  { label: 'Routes commerciales', href: '/routes', icon: 'i-route' },
  { label: 'Comparateur', href: '/compare', icon: 'i-swap' },
  { label: 'Zones contestées', href: '/contested-zones', icon: 'i-hex' },
  { label: 'Fabrication', href: '/crafting', icon: 'i-chip' },
  { label: 'Raccourcis clavier', href: '/guides/shortcuts', icon: 'i-grid' },
  { label: 'Émissions et scan', href: '/guides/emissions', icon: 'i-eye-off' },
  { label: 'Événements', href: '/events', icon: 'i-event' },
]
const IDEAS = ['Carrack', 'Quantainium', 'Lorville', 'P4-AR', 'Hathor', 'Casque', 'Raffinerie']

const RECENT_KEY = 'lc-recent-search'
function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}
function pushRecent(q: string) {
  try {
    const list = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6)
    localStorage.setItem(RECENT_KEY, JSON.stringify(list))
  } catch {
    // private mode: no history
  }
}

export function Highlight({ text, query }: { text: string; query: string }) {
  return <>{marks(text, query).map((m, i) => (m.on ? <mark key={i}>{m.text}</mark> : <span key={i}>{m.text}</span>))}</>
}

export function ResultRow({
  e,
  query,
  active,
  onPick,
  onTwin,
}: {
  e: Entry
  query: string
  active?: boolean
  onPick?: () => void
  onTwin?: (href: string) => void
}) {
  const t = useT()
  const k = KIND[e[0]]
  const app = e[0] === 'page' ? appOf(e[3].split(/[?#]/)[0], null) : undefined
  const color = app ? `var(--${app.sector.tone})` : CATS.find((c) => c.id === k.cat)?.color
  const twin = e[7]
  const row = (
    <Link
      href={e[3]}
      className={`sr-row${active ? ' is-active' : ''}${twin ? ' has-twin' : ''}`}
      onClick={onPick}
      style={{ '--k': color }}
      data-active={active ? '1' : undefined}
    >
      <span className="sr-thumb">
        {e[4] ? <Pic src={unpackImage(e[4])} alt="" icon={KIND_ICON[e[0]]} width={48} /> : <Icon name={KIND_ICON[e[0]]} size={20} />}
      </span>
      <span className="sr-text">
        <b>
          <Highlight text={e[1]} query={query} />
        </b>
        {e[2] ? <span>{e[2]}</span> : null}
      </span>
      <span className="sr-kind">{t(k.label)}</span>
    </Link>
  )
  if (!twin) return row
  // the twin page beside the line: an item's blueprint, a blueprint's item (shops, stats)
  const plan = twin.startsWith('/crafting/')
  return (
    <div className="sr-item" style={{ '--k': color }}>
      {row}
      <Link
        href={twin}
        className="sr-twin"
        title={plan ? t('Plan de fabrication') : t('Fiche de l’objet, ses boutiques et ses stats')}
        aria-label={plan ? t('Plan de fabrication') : t('Fiche de l’objet, ses boutiques et ses stats')}
        onClick={onTwin ? (ev) => (ev.preventDefault(), onTwin(twin)) : undefined}
      >
        <Icon name={plan ? 'i-wrench' : 'i-box'} size={13} />
        <span>{plan ? t('Le plan') : t('Fiche')}</span>
      </Link>
    </div>
  )
}

// downloaded on first open (search-palette.tsx); `ask` is the opening text, sent again with a new `nonce`
// when search is asked for while open
export function SearchPanel({ ask: initial, nonce, onClose: close }: { ask?: string; nonce: number; onClose: () => void }) {
  const t = useT()
  const localize = useHref()
  const router = useRouter()
  const [q, setQ] = useState(initial ?? '')
  const [cat, setCat] = useState<CatId | null>(null)
  const [found, setFound] = useState<Found | null>(null)
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const query = useDeferredValue(q)

  useEffect(() => {
    warm()
    if (initial != null) setQ(initial)
    setRecent(readRecent())
    requestAnimationFrame(() => input.current?.select())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- each opening bumps nonce; the initial text is read then only
  }, [nonce])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // wait after the last key so a word is one request, not one per letter
  useEffect(() => {
    const term = query.trim()
    if (!term) {
      setFound(null)
      return
    }
    let live = true
    const timer = setTimeout(() => void ask(term, cat).then((f) => live && setFound(f)), 90)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [query, cat])
  const hits = useMemo(() => found?.hits ?? [], [found])
  const total = found?.total ?? 0
  const counts = useMemo(() => new Map(found?.counts ?? []), [found])
  const groups = useMemo(() => (cat ? null : groupHits(hits, 4).map((g) => ({ ...g, total: counts.get(g.cat.id) ?? g.total }))), [hits, cat, counts])
  const flat = useMemo(() => (cat ? hits : (groups ?? []).flatMap((g) => g.list)), [hits, cat, groups])

  useEffect(() => setActive(0), [query, cat])
  useEffect(() => {
    listRef.current?.querySelector('[data-active="1"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (href: string) => {
    if (q.trim()) pushRecent(q.trim())
    // the typed words stay in the browser: free text may hold anything, only where the result led is counted
    track('search_result_clicked', { href, section: href.split('/')[1] ?? null })
    close()
    router.push(localize(href))
  }
  const all = `/search?q=${encodeURIComponent(q.trim())}${cat ? `&t=${cat}` : ''}`

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') close()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, flat.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (flat[active]) go(flat[active].e[3])
      else if (q.trim()) go(all)
    } else if (e.key === 'Tab' && q.trim()) {
      // tab walks through the categories that have results
      e.preventDefault()
      const ids = [null, ...CATS.filter((c) => counts.get(c.id)).map((c) => c.id)]
      const i = ids.indexOf(cat)
      setCat(ids[(i + (e.shiftKey ? ids.length - 1 : 1)) % ids.length])
    }
  }

  let n = -1
  return (
    <div className="sp" role="dialog" aria-modal="true" aria-label={t('Recherche')} onKeyDown={onKeyDown}>
      <button className="sp-backdrop" aria-label={t('Fermer')} onClick={close} tabIndex={-1} />
      <div className="sp-box">
        <div className="sp-input">
          <Icon name="i-search" size={20} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Vaisseau, arme, lieu, minerai, contrat…')}
            aria-label={t('Rechercher')}
            autoComplete="off"
            spellCheck={false}
          />
          {q ? (
            <button className="sp-clear" onClick={() => (setQ(''), input.current?.focus())} aria-label={t('Effacer')}>
              ×
            </button>
          ) : null}
          <kbd className="sp-esc" onClick={close}>
            {t('Échap')}
          </kbd>
        </div>

        {q.trim() ? (
          <div className="sp-cats" role="tablist">
            <button role="tab" aria-selected={!cat} className={!cat ? 'is-on' : ''} onClick={() => setCat(null)}>
              {t('Tout')} <span>{total >= 600 ? '600+' : total}</span>
            </button>
            {CATS.filter((c) => counts.get(c.id)).map((c) => (
              <button
                key={c.id}
                role="tab"
                aria-selected={cat === c.id}
                className={cat === c.id ? 'is-on' : ''}
                style={{ '--k': c.color }}
                onClick={() => setCat(c.id)}
              >
                {t(c.label)} <span>{counts.get(c.id)}</span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="sp-body" ref={listRef}>
          {!q.trim() ? (
            <div className="sp-empty">
              {recent.length ? (
                <>
                  <p className="sp-label">{t('Recherches récentes')}</p>
                  <div className="sp-chips">
                    {recent.map((r) => (
                      <button key={r} onClick={() => setQ(r)}>
                        <Icon name="i-clock" size={13} /> {r}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
              <p className="sp-label">{t('Accès rapide')}</p>
              <div className="sp-quick">
                {QUICK.map((x) => (
                  <Link key={x.href} href={x.href} onClick={close} style={{ '--tone': `var(--${appOf(x.href, null)?.sector.tone ?? 'cyan'})` }}>
                    <span className="sp-quick-ico">
                      <Icon name={x.icon} size={16} />
                    </span>
                    {t(x.label)}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    close()
                    window.dispatchEvent(new Event('open-guide'))
                  }}
                >
                  <span className="sp-quick-ico">
                    <Icon name="i-help" size={16} />
                  </span>
                  {t('Guide du site')}
                </button>
              </div>
              <p className="sp-label">{t('Essaie par exemple')}</p>
              <div className="sp-chips">
                {IDEAS.map((r) => (
                  <button key={r} onClick={() => setQ(r)}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
          ) : !found ? (
            <div className="sp-loading">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : !hits.length ? (
            <div className="sp-none">
              <p>
                {t('Rien pour')} « <b>{q}</b> ».
              </p>
              <p className="muted">{t('Vérifie l’orthographe, ou essaie le nom anglais, un fabricant, un système.')}</p>
            </div>
          ) : cat ? (
            flat.map((h, i) => <ResultRow key={h.e[3] + i} e={h.e} query={query} active={i === active} onPick={() => go(h.e[3])} onTwin={go} />)
          ) : (
            groups!.map((g) => (
              <section key={g.cat.id} className="sp-group">
                <p className="sp-label" style={{ '--k': g.cat.color }}>
                  {t(g.cat.label)}
                  {g.total > g.list.length ? (
                    <button onClick={() => setCat(g.cat.id)}>
                      {t('voir les {n}', { n: g.total })} <Icon name="i-chevron" size={12} />
                    </button>
                  ) : null}
                </p>
                {g.list.map((h) => {
                  n += 1
                  const i = n
                  return <ResultRow key={h.e[3] + i} e={h.e} query={query} active={i === active} onPick={() => go(h.e[3])} onTwin={go} />
                })}
              </section>
            ))
          )}
        </div>

        <div className="sp-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t('naviguer')}
          </span>
          <span>
            <kbd>↵</kbd> {t('ouvrir')}
          </span>
          <span className="sp-foot-tab">
            <kbd>Tab</kbd> {t('catégorie')}
          </span>
          {q.trim() ? (
            <Link href={all} onClick={() => (pushRecent(q.trim()), close())} className="sp-all">
              {t('Tous les résultats →')}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  )
}
