// the desktop app beside the event at the top of the home page, in the app's own blue. Its picture is a still of the
// app's demo in each language (scripts/mfd-stills.cjs), so the home page does not run the cockpit
import Link from '@/components/link'
import { currentLang, t } from '@/i18n/runtime'
import { Icon } from './icon'

export function HomeMfd() {
  return (
    <section className="hmfd" aria-labelledby="hmfd-title">
      <img
        src={`/mfd/home-${currentLang()}.webp`}
        width={1280}
        height={722}
        alt={t('Les instruments de Citadel MFD : vaisseau en 3D, énergie, boucliers et armement')}
      />
      <div className="hmfd-text">
        <p className="eyebrow">{t('App de bureau · Windows et Linux')}</p>
        <h2 id="hmfd-title">
          Citadel <em>MFD</em>
        </h2>
        <p>{t('Ton vaisseau en direct, en widgets et en 3D, par-dessus le jeu et sur jusqu’à 4 écrans en plus. Gratuite, sans compte.')}</p>
        <div className="hmfd-ctas">
          <Link className="btn" href="/companion#install">
            <Icon name="i-download" size={18} /> {t('Télécharger l’app')}
          </Link>
          <Link className="btn btn--ghost" href="/companion">
            {t('Voir en action')}
          </Link>
        </div>
      </div>
    </section>
  )
}
