import { GameVersion } from '@/components/game-version'
import { Breadcrumbs, ShipLd } from '@/components/json-ld'
import Link from '@/components/link'
import { CompareToggle } from '@/components/compare-buttons'
import { Pic } from '@/components/pic'
import { ShipHolo, type HoloFact, type HoloSkins } from '@/components/ship-holo'
import { ShipPhotoThumbs, ShipPhotos } from '@/components/ship-photos'
import { SourceLinks } from '@/components/source-links'
import { LayoutBar } from '@/components/page-layout'
import { shipGallery, shipHolo, shipMedia, shipPledgePath, uexVehicleId, type Ship } from '@/lib/data'
import { refFor } from '@/lib/compare/build'
import { erkulShipLink, rsiLink, uexVehicleLink } from '@/lib/source-links'
import { shipUrlSlug } from '@/lib/ships/url'
import { career, nb, num, shipSize, status } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// the page's head: breadcrumbs, picture, name, prices and the 3D view, photos and compare buttons
export function ShipHeader({ s, hero, crew, topCrate }: { s: Ship; hero: string | null; crew: string | null; topCrate: number | null }) {
  const cref = refFor('ship', s.slug)
  const gallery = s.images.slice(1, 5)
  const f = s.features
  const tiers = Object.entries(f?.medicalTiers ?? {})
  const plural = nb
  // 3D view notes, the six facts that matter most
  const holoFacts: HoloFact[] = [
    s.cargo
      ? {
          icon: 'cargo',
          tone: 'cyan',
          label: t('Soute'),
          value: `${num(s.cargo)} SCU`,
          sub: topCrate ? t('caisses jusqu’à {n} SCU', { n: topCrate }) : undefined,
        }
      : null,
    f?.medical
      ? {
          icon: 'medical',
          tone: 'green',
          label: t('Soins'),
          value: f.medical,
          sub: tiers.length ? tiers.map(([tier, n]) => `${plural(n, 'lit')} ${tier}`).join(', ') : t('lit médical'),
        }
      : null,
    f?.hangar ? { icon: 'hangar', tone: 'violet', label: t('Hangar'), value: t('Petit vaisseau') } : null,
    f?.garage ? { icon: 'garage', tone: 'violet', label: t('Garage'), value: t('Véhicule terrestre') } : null,
    s.ore ? { icon: 'ore', tone: 'amber', label: t('Minerai'), value: `${num(s.ore)} SCU` } : null,
    f?.beds ? { icon: 'bed', tone: 'violet', label: t('Couchettes'), value: String(f.beds), sub: t('déconnexion à bord') } : null,
    crew ? { icon: 'crew', tone: 'cyan', label: t('Équipage'), value: crew } : null,
    s.dps.pilot ? { icon: 'dps', tone: 'amber', label: t('Puissance de feu'), value: `${num(s.dps.pilot)} DPS` } : null,
    s.shield?.hp ? { icon: 'shield', tone: 'cyan', label: t('Bouclier'), value: `${num(s.shield.hp)} ${t('PV')}` } : null,
  ]
    .filter((x): x is HoloFact => x !== null)
    .slice(0, 6)
  const holo = shipHolo(s)
  // textured model and official paints for the 3D view, when the model is known
  const media = holo ? shipMedia(s) : null
  const skins: HoloSkins | null = media?.model
    ? { model: media.model, paints: media.paints.map((p) => ({ slug: p.slug, name: p.name, image: p.image, base: p.base, orm: p.orm, stencil: p.stencil })) }
    : null
  const shots = shipGallery(s.slug)
  // carousel order: official pictures, then community screenshots
  const photos = [...gallery, ...shots.map((x) => x.src)]
  // « Aegis Gladius » by « Aegis Dynamics » shows « Gladius » under the maker
  const brandWord = s.manufacturer?.split(' ')[0] ?? ''
  const brand = brandWord && s.name.startsWith(`${brandWord} `) && s.name.length > brandWord.length + 2 ? brandWord : ''
  const model = brand ? s.name.slice(brand.length + 1) : s.name
  return (
    <>
      <Breadcrumbs
        trail={[
          [t('Vaisseaux'), '/ships'],
          [s.name, `/ships/${shipUrlSlug(s.slug)}`],
        ]}
      />
      <ShipLd s={s} image={hero} path={`/ships/${shipUrlSlug(s.slug)}`} />
      <Link className="back" href="/ships">
        ← {t('Vaisseaux')}
      </Link>

      {/* header (design/HANGAR.md, « Fiche Aegis Gladius »): the picture fills the right and fades into the page,
          the name runs over it; identity, prices and actions on the left */}
      <section className="shx" aria-labelledby="ship-title">
        <div className="shx-img">
          <Pic src={hero} alt={s.name} icon="i-ship" eager />
        </div>
        <div className="shx-body">
          <p className="shx-maker">
            {s.career ? <span className="shx-career">{career(s.career)}</span> : null}
            <span>{s.manufacturer}</span>
          </p>
          {/* the brand already heads the header, so the title shows only the model; screen readers still get the brand */}
          <h1 id="ship-title" className={model.length > 20 ? 'is-longer' : model.length > 12 ? 'is-long' : undefined}>
            {brand ? <span className="sr-only">{brand} </span> : null}
            {model}
          </h1>
          <p className="shx-meta">
            {[s.role ? t(s.role) : null, s.size ? shipSize(s.size) : null, crew ? (crew === '1' ? t('Solo') : t('{n} pers.', { n: crew })) : null]
              .filter(Boolean)
              .join(' · ')}
            {status(s.status) && !/flight.?ready/i.test(s.status ?? '') ? <span className="is-warn">{status(s.status)}</span> : null}
            {s.wikelo ? <span className="is-warn">{t('Spécial Wikelo')}</span> : null}
          </p>
          {s.buy[0] || s.rent[0] || s.msrp ? (
            <dl className="shx-prices">
              {s.buy[0] ? (
                <div>
                  <dt>{t('En jeu dès')}</dt>
                  <dd>
                    <b>{num(s.buy[0].price)}</b> <small>aUEC</small>
                  </dd>
                </div>
              ) : null}
              {s.rent[0] ? (
                <div>
                  <dt>
                    <Link className="ilink" href="/rental" title={t('Voir toutes les locations')}>
                      {t('Location dès')}
                    </Link>
                  </dt>
                  <dd>
                    <b>{num(s.rent[0].price)}</b> <small>aUEC</small>
                  </dd>
                </div>
              ) : null}
              {s.msrp ? (
                <div>
                  <dt>
                    <Link className="ilink" href="/guides/pledges" title={t('Comprendre les pledges')}>
                      {t('Prix réel (USD)')}
                    </Link>
                  </dt>
                  <dd>
                    <b>{num(s.msrp)} $</b>
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          {cref || s.kind === 'ship' || holo || photos.length ? (
            <div className="shx-acts">
              {cref || s.kind === 'ship' ? (
                <div role="group" aria-label={t('Suivre ce vaisseau')}>
                  {/* no « Ajouter à ma flotte » here (it is on the list's ship cards); « Comparer » is a neutral plate */}
                  {cref ? <CompareToggle cref={cref} /> : null}
                </div>
              ) : null}
              {holo || photos.length ? (
                <div role="group" aria-label={t('Voir ce vaisseau')}>
                  {holo ? <ShipHolo src={holo} name={s.name} maker={s.manufacturer} role={t(s.role)} dims={s.dims} facts={holoFacts} skins={skins} /> : null}
                  <ShipPhotos shots={shots} pics={gallery} name={s.name} />
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="shx-fine">
            <SourceLinks
              links={[
                ...rsiLink(shipPledgePath(s), `ship-${s.slug}`),
                ...(s.kind === 'ship' && s.className ? [erkulShipLink(s.className, `ship-${s.slug}`)] : []),
                ...(uexVehicleId(s) ? [uexVehicleLink(uexVehicleId(s)!, `ship-${s.slug}`)] : []),
              ]}
            />
            <GameVersion build={s.gameBuild} short />
            <LayoutBar inline />
          </div>
        </div>
        <ShipPhotoThumbs srcs={photos.slice(0, 4)} />
      </section>
      <LayoutBar />
    </>
  )
}
