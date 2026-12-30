import Link from '@/components/link'
import { Breadcrumbs } from '@/components/json-ld'
import { ShipCard } from '@/components/cards'
import { Icon } from '@/components/icon'
import { Pic } from '@/components/pic'
import { SourceLinks } from '@/components/source-links'
import { ShipHolo, type HoloFact } from '@/components/ship-holo'
import { ShipPhotos } from '@/components/ship-photos'
import { StatGlyph } from '@/components/stat-glyph'
import { conceptShips, ship, shipHolo, shipPledgePath, type Ship } from '@/lib/data'
import { CONCEPT_NOTICE, RELEASED_NOTICE, conceptNote, isConcept } from '@/lib/ships/concepts'
import { rsiLink } from '@/lib/source-links'
import { shipUrlSlug } from '@/lib/ships/url'
import { career, careerGlow, num, shipSize } from '@/lib/ui'
import { intlLocale, t } from '@/i18n/runtime'
import '@/styles/concept.css'

// on a concept page, and on the sheet of a ship the files describe but that cannot be flown (the Javelin)
// a ship flown in game but not yet in the files shows the patch it came with
export function ConceptFacts({ s }: { s: Ship }) {
  const note = conceptNote(s.className)
  const out = note?.released
  return (
    <div className="concept-stack">
      <p className={`concept-notice${out ? ' concept-notice--out' : ''}`} role="note">
        <Icon name={out ? 'i-check' : 'i-clock'} size={16} />{' '}
        {out
          ? t(RELEASED_NOTICE, {
              patch: out.patch,
              date: new Date(`${out.date}T12:00:00`).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long' }),
            })
          : t(CONCEPT_NOTICE)}
      </p>
      {note?.canDo.length ? (
        <section className="panel block">
          <h2>
            <Icon name="i-target" size={18} /> {out ? t('Ce qu’il fait') : t('Ce qu’il pourra faire')}
          </h2>
          <ul className="concept-list">
            {note.canDo.map((x) => (
              <li key={x}>{t(x)}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {note?.waitsFor && !out ? (
        <section className="panel block">
          <h2>
            <Icon name="i-clock" size={18} /> {t('Ce qu’il attend')}
          </h2>
          <p className="concept-text">{t(note.waitsFor)}</p>
        </section>
      ) : null}
      {note?.news ? (
        <section className="panel block">
          <h2>
            <Icon name="i-bookmark" size={18} /> {t('Dernière nouvelle')}
          </h2>
          <p className="concept-text">
            <b>{new Date(`${note.news.date}-15`).toLocaleDateString(intlLocale(), { month: 'long', year: 'numeric' })}</b> : {t(note.news.text)}
          </p>
        </section>
      ) : null}
    </div>
  )
}

export function ConceptSheet({ s }: { s: Ship }) {
  const note = conceptNote(s.className)
  const out = Boolean(note?.released)
  const holo = shipHolo(s)
  const path = `/ships/${shipUrlSlug(s.slug)}`
  const crew = s.crew.max ? String(s.crew.max) : null
  const facts: HoloFact[] = []
  if (s.cargo)
    facts.push({
      icon: 'cargo',
      tone: 'amber',
      label: t('Soute'),
      value: `${num(s.cargo)} SCU`,
      sub: t('annoncé'),
    })
  if (crew)
    facts.push({
      icon: 'crew',
      tone: 'cyan',
      label: t('Équipage'),
      value: crew,
      sub: t('annoncé'),
    })
  const loaners = (s.loaners ?? []).map((l) => ship(l)).filter((x): x is Ship => Boolean(x))
  // the maker's pictures in the same viewer as the community screenshots, loaded once it opens
  const page = s.concept?.store ?? s.concept?.sales ?? 'https://fleetyards.net/'
  const shots = (s.concept?.gallery ?? []).map((src) => ({
    src,
    page,
    author: s.manufacturer ?? 'RSI',
    authorUrl: null,
    license: t('diffusé par FleetYards'),
    licenseUrl: 'https://fleetyards.net/',
    caption: null,
  }))
  // one link per site
  const sources = [...new Map((note?.sources ?? []).map((u) => [new URL(u).hostname, u])).values()]
  // ships still to come, not shown on the page of a ship already in the game
  const others = (out ? [] : conceptShips())
    .filter((x) => isConcept(x) && x.slug !== s.slug && (x.career === s.career || x.manufacturer === s.manufacturer))
    .slice(0, 3)
  return (
    <>
      <Breadcrumbs
        trail={[
          [t('Vaisseaux'), '/ships'],
          [s.name, path],
        ]}
      />
      {out ? (
        <Link className="back" href="/ships">
          ← {t('Vaisseaux')}
        </Link>
      ) : (
        <Link className="back" href="/ships?f=concept">
          ← {t('Vaisseaux en concept')}
        </Link>
      )}

      <section className="ship-hero" style={{ ['--glow' as string]: careerGlow(s.career) }}>
        <div className="ship-hero-media">
          <Pic src={s.images[0]} alt={s.name} icon="i-ship" eager />
        </div>
        <div className="ship-hero-body">
          <p className="eyebrow">{s.manufacturer}</p>
          <h1>{s.name}</h1>
          <div className="ship-meta">
            <p className="ship-meta-line">
              {s.career ? <span className="ship-meta-i ship-meta-career">{career(s.career)}</span> : null}
              {s.role ? <span className="ship-meta-i">{t(s.role)}</span> : null}
              {s.size ? <span className="ship-meta-i">{shipSize(s.size)}</span> : null}
              {crew ? (
                <span className="ship-meta-i">
                  <StatGlyph name="crew" size={13} /> {crew === '1' ? t('Solo') : t('{n} pers.', { n: crew })}
                </span>
              ) : null}
            </p>
            <span className="chips">
              {out ? <span className="chip chip--green">{t('En jeu')}</span> : <span className="chip chip--amber">{t('En concept')}</span>}
            </span>
          </div>
          <div className="price-row">
            {s.msrp ? (
              <div className="price-msrp">
                <span>{t('Prix réel (USD)')}</span>
                <b>{num(s.msrp)} $</b>
              </div>
            ) : null}
            {holo ? <ShipHolo src={holo} name={s.name} maker={s.manufacturer} role={t(s.role)} dims={s.dims} facts={facts} /> : null}
            <ShipPhotos shots={shots} name={s.name} />
          </div>
        </div>
      </section>

      <div className="concept-stack">
        {note ? <p className="ship-desc concept-summary">{t(note.summary)}</p> : null}
        <ConceptFacts s={s} />

        <section className="panel block">
          <h2>
            <Icon name="i-ship" size={18} /> {t('Fiche annoncée')}
          </h2>
          <dl className="specs">
            {crew ? (
              <>
                <dt>{t('Équipage')}</dt>
                <dd>{crew}</dd>
              </>
            ) : null}
            {s.cargo ? (
              <>
                <dt>{t('Soute')}</dt>
                <dd>{num(s.cargo)} SCU</dd>
              </>
            ) : null}
            {s.dims ? (
              <>
                <dt>{t('Dimensions de la maquette')}</dt>
                <dd>
                  {num(s.dims.length)} × {num(s.dims.beam)} × {num(s.dims.height)} m
                </dd>
              </>
            ) : null}
            {note ? (
              <>
                <dt>{t('En vente depuis')}</dt>
                <dd>{note.since}</dd>
              </>
            ) : null}
          </dl>
          {!out && (loaners.length || s.concept?.loanerNames.length) ? (
            <p className="muted concept-loaners">
              {t('Prêtés en attendant qu’il vole :')}{' '}
              {loaners.map((l, i) => (
                <span key={l.slug}>
                  {i ? ', ' : ''}
                  <Link className="ilink" href={`/ships/${shipUrlSlug(l.slug)}`}>
                    {l.name}
                  </Link>
                </span>
              ))}
              {s.concept?.loanerNames.length ? `${loaners.length ? ', ' : ''}${s.concept.loanerNames.join(', ')}` : ''}
            </p>
          ) : null}
        </section>

        {s.concept?.gallery.length ? (
          <section className="panel block">
            <h2>
              <Icon name="i-grid" size={18} /> {t('Galerie')}
            </h2>
            <div className="gallery">
              {s.concept.gallery.map((g) => (
                <div key={g} className="gallery-item">
                  <Pic src={g} alt="" icon="i-ship" width={320} />
                </div>
              ))}
            </div>
            <p className="muted concept-credit">{t('Images du constructeur, diffusées par FleetYards.')}</p>
          </section>
        ) : null}

        {others.length ? (
          <section className="block">
            <h2>{t('Autres vaisseaux en concept')}</h2>
            <div className="grid">
              {others.map((x) => (
                <ShipCard key={x.slug} s={x} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="ship-fine concept-credit">
        <SourceLinks links={rsiLink(shipPledgePath(s), `ship-${s.slug}`)} />
        {sources.length ? (
          <p className="muted">
            {t('Sources :')}{' '}
            {sources.map((u, i) => (
              <span key={u}>
                {i ? ' · ' : ''}
                <a className="ilink" href={u} rel="noopener noreferrer" target="_blank">
                  {new URL(u).hostname.replace(/^www\./, '')}
                </a>
              </span>
            ))}
          </p>
        ) : null}
      </div>
    </>
  )
}
