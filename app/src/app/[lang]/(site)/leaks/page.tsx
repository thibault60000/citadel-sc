import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { isAdmin } from '@/lib/account/admin'
import Link from '@/components/link'
import { leaks } from '@/lib/data'
import { balance } from '@/lib/leaks/html'
import { banners, leakHtml, leakImages } from '@/lib/leaks/images'
import type { LeakItem } from '@/lib/leaks/types'
import { PageHead } from '@/components/page-head'
import '@/styles/page-leaks.css'

// admin only (checked in src/proxy.ts and here), not linked, not indexed
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Leaks et datamining', robots: { index: false, follow: false } }

type Props = { searchParams: Promise<{ source?: string; tag?: string; n?: string }> }

// posts per step, to keep pictures and long texts light
const STEP = 12

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

// drop pasted links and reddit's "submitted by…" footer
const tidy = (text: string) =>
  text
    .replace(/\s*submitted by[\s\S]*$/i, '')
    .replace(/\s*(?:https?:\/\/|\/img\/)\S+/g, '')
    .trim()

function Leak({ it, skip }: { it: LeakItem; skip: Set<string> }) {
  const title = it.fr?.title ?? it.title
  const summary = it.fr?.summary ?? (it.lang === 'fr' ? it.excerpt : null)
  const detail = it.fr?.html ?? (it.lang === 'fr' ? it.html : null)
  const pics = leakImages(it, skip)
  return (
    <article className="panel lk-item">
      <div className="lk-meta">
        <span className={`lk-src lk-src--${it.source.toLowerCase()}`}>{it.source}</span>
        {it.tags.map((t) => (
          <Link key={t} href={`/leaks?tag=${encodeURIComponent(t)}`} className="chip">
            {t}
          </Link>
        ))}
        {it.lang === 'en' && !it.fr ? <span className="chip chip--amber">VO, traduction à venir</span> : null}
      </div>
      <h2>{title}</h2>
      {summary ? <p className="lk-summary">{tidy(summary)}</p> : <p className="lk-summary muted">{tidy(it.excerpt)}</p>}
      {pics.length ? (
        <div className={`lk-pics${pics.length === 1 ? ' lk-pics--one' : ''}`}>
          {pics.slice(0, 6).map((src) => (
            <a key={src} href={src} target="_blank" rel="noopener noreferrer">
              <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              <i className="pic-glow" aria-hidden="true" />
            </a>
          ))}
        </div>
      ) : null}
      {detail ? (
        <details className="lk-more">
          <summary>Tout lire</summary>
          <div className="lk-html" dangerouslySetInnerHTML={{ __html: balance(leakHtml(detail, skip)) }} />
        </details>
      ) : null}
      {it.lang === 'en' ? (
        <details className="lk-more lk-more--vo">
          <summary>Texte d’origine (anglais)</summary>
          <div className="lk-html" dangerouslySetInnerHTML={{ __html: balance(leakHtml(it.html, skip)) }} />
        </details>
      ) : null}
      <a className="link-more" href={it.url} target="_blank" rel="noopener noreferrer">
        Voir la source ↗
      </a>
    </article>
  )
}

export default async function LeaksPage({ searchParams }: Props) {
  if (!(await isAdmin(await headers()))) notFound()
  const { source, tag, n } = await searchParams
  const shown = Math.max(STEP, Number(n) || STEP)
  const all = leaks().items
  const skip = banners(all)
  const matching = all.filter((i) => (!source || i.source === source) && (!tag || i.tags.includes(tag)))
  const items = matching.slice(0, shown)
  const sources = [...new Set(all.map((i) => i.source))]
  const tags = [...new Set(all.flatMap((i) => i.tags))].sort()
  const days = new Map<string, LeakItem[]>()
  for (const it of items) {
    const d = it.date.slice(0, 10)
    days.set(d, [...(days.get(d) ?? []), it])
  }
  const href = (s?: string, t?: string, more?: number) => {
    const q = new URLSearchParams()
    if (s) q.set('source', s)
    if (t) q.set('tag', t)
    if (more) q.set('n', String(more))
    return `/leaks${q.size ? `?${q}` : ''}`
  }

  return (
    <>
      <PageHead data-quiet eyebrow="Privé" amber title="Leaks et datamining">
        <p>
          Ce qui se dit sur les prochaines versions : builds de test, contenus repérés dans les fichiers, fuites. Rien de tout ça n’est officiel ni garanti, et
          cette page n’est visible que par toi.
        </p>
      </PageHead>

      <nav className="lk-filters" aria-label="Filtres">
        <Link href={href(undefined, tag)} className={!source ? 'is-on' : ''}>
          Toutes les sources <span>{all.length}</span>
        </Link>
        {sources.map((s) => (
          <Link key={s} href={href(s, tag)} className={source === s ? 'is-on' : ''}>
            {s} <span>{all.filter((i) => i.source === s).length}</span>
          </Link>
        ))}
        <span className="lk-sep" />
        {tags.map((t) => (
          <Link key={t} href={href(source, tag === t ? undefined : t)} className={tag === t ? 'is-on' : ''}>
            {t}
          </Link>
        ))}
      </nav>

      {items.length ? (
        [...days.entries()].map(([d, list]) => (
          <section key={d} className="lk-day">
            <h3 className="lk-day-title">{day(`${d}T12:00:00Z`)}</h3>
            <div className="lk-list">
              {list.map((it) => (
                <Leak key={it.id} it={it} skip={skip} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <p className="muted">Rien pour ce filtre.</p>
      )}
      {matching.length > items.length ? (
        <p className="lk-next">
          <Link href={href(source, tag, shown + STEP)} scroll={false} className="btn">
            Afficher {Math.min(STEP, matching.length - items.length)} de plus
          </Link>
          <span className="muted">
            {items.length} sur {matching.length}
          </span>
        </p>
      ) : null}
    </>
  )
}
