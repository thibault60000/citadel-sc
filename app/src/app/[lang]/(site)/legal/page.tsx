import Link from '@/components/link'
import { LegalPage, LegalSection } from '@/components/legal'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { SITE_URL } from '@/lib/seo'
import { staticMeta } from '@/lib/static-meta'
import { FAN_NOTICE, OFFICIAL_SITE, TRADEMARK_NOTICE } from '@/lib/fan'
import { siteOwner } from '@/lib/site-rules'

export const generateMetadata = staticMeta(() => ({
  title: t('Mentions légales'),
  description: t('Éditeur, hébergeur, propriété intellectuelle et marques : les mentions légales de La Citadelle, site de fans non officiel.'),
  path: '/legal',
}))

export default async function LegalNoticePage() {
  const contact = siteOwner().contact
  await initLang()
  return (
    <LegalPage
      path="/legal"
      eyebrow={t('Informations légales')}
      title={t('Mentions légales')}
      lead={t('Qui publie La Citadelle, qui l’héberge, et à qui appartiennent les noms et les images du jeu.')}
    >
      <LegalSection title={t('Éditeur du site')}>
        <p>
          {t('La Citadelle ({site}) est un site gratuit, non commercial, édité à titre personnel par un joueur, avec l’aide bénévole de quelques passionnés.', {
            site: SITE_URL.replace(/^https?:\/\//, ''),
          })}
        </p>
        <p>
          {t(
            'Conformément à l’article 6, III, 2° de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique (LCEN), l’éditeur, non professionnel, a choisi de ne pas rendre public son nom : ses coordonnées complètes ont été communiquées à l’hébergeur du site, qui peut les transmettre aux autorités sur réquisition.',
          )}
        </p>
        <p>{t('Directeur de la publication : l’éditeur du site.')}</p>
      </LegalSection>

      <LegalSection title={t('Nous contacter')}>
        <p>
          {t(
            'Pour toute question, demande de correction ou de retrait d’un contenu, ou pour exercer tes droits sur tes données : utilise le bouton « Bug ou avis ? » présent en bas de chaque page, en indiquant comment te répondre. Les messages sont lus par l’éditeur.',
          )}
        </p>
        {contact ? (
          <p>
            {t('Tu peux aussi écrire à :')} <a href={`mailto:${contact}`}>{contact}</a>
          </p>
        ) : null}
      </LegalSection>

      <LegalSection title={t('Hébergement')}>
        <p>{t('Le site est hébergé par :')}</p>
        <address className="legal-address">
          <b>Hostinger International Limited</b>
          <br />
          61 Lordou Vironos Street, 6023 Larnaca, {t('Chypre')}
          <br />
          <a href="https://www.hostinger.com" target="_blank" rel="noopener noreferrer">
            hostinger.com
          </a>
        </address>
        <p>{t('L’hébergeur ne publie pas de numéro de téléphone : le contact se fait par ce site et par l’adresse ci-dessus.')}</p>
        <p>
          {t('Le site et la base de données des comptes (facultatifs) tournent sur un serveur situé dans l’Union européenne (Francfort, Allemagne)')}.{' '}
          {t('La connexion passe par Discord Inc. :')}{' '}
          <a href="https://discord.com" target="_blank" rel="noopener noreferrer">
            discord.com
          </a>
          .
        </p>
        <p>{t('Le nom de domaine est enregistré chez :')}</p>
        <address className="legal-address">
          <b>Infomaniak Network SA</b>
          <br />
          Rue Eugène-Marziano 25, 1227 Les Acacias (Genève), {t('Suisse')}
          <br />
          <a href="https://www.infomaniak.com" target="_blank" rel="noopener noreferrer">
            infomaniak.com
          </a>
        </address>
      </LegalSection>

      <LegalSection title={t('Le jeu, ses marques et ses contenus')}>
        <p>
          {t(
            'Le jeu, ses noms, logos, images, données et textes appartiennent à leurs propriétaires respectifs, le groupe Cloud Imperium (Cloud Imperium Rights LLC et ses sociétés liées), et sont utilisés ici dans le cadre des règles prévues par l’éditeur du jeu pour les contenus de fans. La Citadelle n’est ni approuvée ni soutenue par l’éditeur du jeu.',
          )}
        </p>
        <p className="legal-quote" lang="en">
          {FAN_NOTICE}
        </p>
        <p className="legal-quote" lang="en">
          {TRADEMARK_NOTICE}.
        </p>
        <p>
          {t('Site officiel du jeu :')}{' '}
          <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer">
            robertsspaceindustries.com
          </a>
          .{' '}
          {t(
            'Les noms et descriptions français du jeu viennent de traductions de fans de la communauté. Les versions en anglais, allemand, espagnol et italien du site sont des traductions faites avec l’aide d’une IA : elles peuvent comporter des erreurs.',
          )}
        </p>
        <p>
          {t(
            'Discord et son logo sont des marques de Discord Inc. Ils ne servent qu’au bouton de connexion : La Citadelle n’est ni approuvée ni parrainée par Discord.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Propriété intellectuelle du site')}>
        <p>
          {t(
            'Les textes rédigés pour le site (guides, descriptions, conseils), sa mise en page, ses illustrations et son code sont la propriété de leurs auteurs. Ils peuvent être cités avec un lien vers la page d’origine ; toute reprise en masse demande un accord préalable.',
          )}
        </p>
        <p>
          {t('Les données et images provenant d’autres sites sont reprises selon leurs licences et conditions, avec leur source.')}{' '}
          <Link href="/credits">{t('Le détail est sur la page Remerciements.')}</Link>{' '}
          {t('Si tu es l’auteur d’un contenu et que tu souhaites qu’il soit retiré ou crédité autrement, écris-nous : nous le ferons rapidement.')}
        </p>
      </LegalSection>

      <LegalSection title={t('Liens vers d’autres sites')}>
        <p>
          {t(
            'Le site renvoie vers des sites tiers (sources des données, boutique officielle, outils de la communauté). Nous ne contrôlons pas leur contenu et ne sommes pas responsables de leurs pratiques.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Données personnelles')}>
        <p>
          {t('Le site n’exige aucun compte (il est facultatif) et ne vend aucune donnée.')}{' '}
          <Link href="/privacy">{t('Ce qui est mesuré, ce qui reste dans ton navigateur et tes droits sont expliqués ici.')}</Link>{' '}
          <Link href="/terms">{t('L’usage du site est encadré par les conditions d’utilisation.')}</Link>
        </p>
      </LegalSection>
    </LegalPage>
  )
}
