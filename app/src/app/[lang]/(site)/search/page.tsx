import type { Metadata } from 'next'
import Link from '@/components/link'
import { ResultRow } from '@/components/search-panel'
import { searchIndex } from '@/lib/search'
import { CATS, KIND, groupHits, mergeTwins, prepare, search, type CatId, type Prepared } from '@/lib/search/match'
import { pageMeta } from '@/lib/seo'
import { nb } from '@/lib/ui'
import { initLang } from '@/i18n/server'
import { currentLang, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return {
    ...pageMeta({
      title: t('Recherche'),
      description: t('Recherche dans tout La Citadelle : vaisseaux, armures, armes, lieux, minerais, marchandises, plans, contrats et échanges Wikelo.'),
      path: '/search',
    }),
    // result pages are endless variations of the same content
    robots: { index: false, follow: true },
  }
}

// one index per language
const prepared = new Map<string, Prepared[]>()
const IDEAS = ['Carrack', 'Quantainium', 'Lorville', 'P4-AR', 'Hathor', 'Casque', 'Raffinerie', 'Pyro']

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; t?: string }> }) {
  await initLang()
  const sp = await searchParams
  const q = (sp.q ?? '').trim()
  const cat = CATS.find((c) => c.id === sp.t)?.id ?? null
  const lang = currentLang()
  if (!prepared.has(lang)) prepared.set(lang, searchIndex().map(prepare))
  const hits = q ? search(prepared.get(lang)!, q, 2000) : []
  const counts = new Map<CatId, number>()
  for (const h of hits) counts.set(KIND[h.e[0]].cat, (counts.get(KIND[h.e[0]].cat) ?? 0) + 1)
  const href = (t: CatId | null) => `/search?q=${encodeURIComponent(q)}${t ? `&t=${t}` : ''}`
  const inCat = cat ? hits.filter((h) => KIND[h.e[0]].cat === cat) : []
  const current = CATS.find((c) => c.id === cat)

  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Recherche')} title={q ? t('« {q} »', { q }) : t('Rechercher')}>
        <form className="panel sr-page-form" action={localePath(currentLang(), '/search')} role="search">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={t('Vaisseau, arme, lieu, minerai, contrat…')}
            autoFocus={!q}
            aria-label={t('Rechercher')}
          />
          {cat ? <input type="hidden" name="t" value={cat} /> : null}
          <button className="btn" type="submit">
            {t('Chercher')}
          </button>
        </form>
        {q ? (
          <p>
            {hits.length
              ? t('{results} dans tout le site.', { results: nb(hits.length, 'résultat') })
              : t('Rien trouvé. Vérifie l’orthographe, ou essaie le nom anglais.')}
          </p>
        ) : null}
      </PageHead>

      {!q ? (
        <div className="chips">
          {IDEAS.map((i) => (
            <Link key={i} className="chip" href={`/search?q=${encodeURIComponent(i)}`}>
              {i}
            </Link>
          ))}
        </div>
      ) : null}

      {hits.length ? (
        <nav className="sr-tabs" aria-label={t('Catégories')}>
          <Link href={href(null)} className={!cat ? 'is-on' : ''}>
            {t('Tout')} <span>{mergeTwins(hits).length}</span>
          </Link>
          {CATS.filter((c) => counts.get(c.id)).map((c) => (
            <Link key={c.id} href={href(c.id)} className={cat === c.id ? 'is-on' : ''} style={{ '--k': c.color }}>
              {t(c.label)} <span>{counts.get(c.id)}</span>
            </Link>
          ))}
        </nav>
      ) : null}

      {current ? (
        <section className="panel sr-group" style={{ '--k': current.color }}>
          <div className="sr-group-head">
            <h2>{t(current.label)}</h2>
            <span className="muted">{inCat.length > 150 ? t('150 premiers sur {n}', { n: inCat.length }) : nb(inCat.length, 'résultat')}</span>
          </div>
          <div className="sr-list">
            {inCat.slice(0, 150).map((h) => (
              <ResultRow key={h.e[3] + h.e[1]} e={h.e} query={q} />
            ))}
          </div>
        </section>
      ) : hits.length ? (
        <div className="sr-groups">
          {groupHits(mergeTwins(hits), 6).map((g) => (
            <section key={g.cat.id} className="panel sr-group" style={{ '--k': g.cat.color }}>
              <div className="sr-group-head">
                <h2>{t(g.cat.label)}</h2>
                {g.total > g.list.length ? (
                  <Link className="link-more" href={href(g.cat.id)}>
                    {t('Voir les {n} →', { n: g.total })}
                  </Link>
                ) : null}
              </div>
              <div className="sr-list sr-list--one">
                {g.list.map((h) => (
                  <ResultRow key={h.e[3] + h.e[1]} e={h.e} query={q} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </>
  )
}
