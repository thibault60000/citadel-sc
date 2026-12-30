import Link from '@/components/link'
import { LegalPage, LegalSection } from '@/components/legal'
import { initLang } from '@/i18n/server'
import { msg, t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'

export const generateMetadata = staticMeta(() => ({
  title: t('Confidentialité et cookies'),
  description: t(
    'Ce que La Citadelle mesure (une audience sans cookie ni profil), ce qui reste dans ton navigateur, les quelques cookies techniques et tes droits.',
  ),
  path: '/privacy',
}))

// all technical, a year each
const COOKIES: [string, string, string?][] = [
  ['lc-tableau', msg('Les blocs de ton tableau de bord, pour l’afficher dès le chargement')],
  ['lc-accueil', msg('Ton tableau de bord choisi comme page d’accueil')],
  ['lc-vue', msg('L’affichage choisi pour les listes (cartes ou lignes)')],
  ['__Secure-better-auth.session_token', msg('La session de ton compte, une fois connecté avec Discord'), msg('7 jours')],
  ['__Secure-better-auth.session_data', msg('Une copie courte de cette session, pour ne pas interroger la base à chaque page'), msg('5 minutes')],
  ['__Secure-better-auth.state', msg('Le contrôle de sécurité du retour de Discord, pendant la connexion seulement'), msg('5 minutes')],
]

export default async function PrivacyPage() {
  await initLang()
  return (
    <LegalPage
      path="/privacy"
      eyebrow={t('Informations légales')}
      title={t('Confidentialité et cookies')}
      lead={t(
        'En bref : un compte facultatif, pas de publicité, pas de pisteur. Une mesure d’audience sans cookie ni profil, et tes réglages gardés d’abord dans ton navigateur, chez toi.',
      )}
    >
      <LegalSection title={t('Qui est responsable')}>
        <p>
          {t('Le responsable des traitements décrits ici est l’éditeur du site.')} <Link href="/legal">{t('Voir les mentions légales.')}</Link>{' '}
          {t('Pour toute question ou pour exercer tes droits, utilise le bouton « Bug ou avis ? » en bas de chaque page, en précisant comment te répondre.')}
        </p>
      </LegalSection>

      <LegalSection title={t('La mesure d’audience')}>
        <p>
          {t(
            'Pour savoir quelles pages et quels outils servent vraiment, le site compte ses visites avec PostHog, une société américaine qui agit pour son compte et héberge les données dans l’Union européenne (Francfort), en mode « sans cookie » :',
          )}
        </p>
        <ul>
          <li>{t('aucun cookie ni identifiant n’est déposé dans ton navigateur, aucun profil n’est créé ;')}</li>
          <li>
            {t(
              'pour savoir si on revient plusieurs fois par semaine, le navigateur garde la liste des jours de la dernière semaine où tu es venu et n’envoie que leur nombre (par exemple « 3 jours »), jamais les dates ni un identifiant. Elle s’efface avec les données du site ;',
            )}
          </li>
          <li>
            {t(
              'sont envoyés : l’adresse de la page vue (sans ses paramètres), le temps passé, le type d’appareil et de navigateur, et quelques actions (un vaisseau ajouté à la flotte, un chrono lancé…). Les mots que tu tapes dans la recherche ne sont pas envoyés ;',
            )}
          </li>
          <li>
            {t(
              'ton adresse IP et ton navigateur servent à calculer, chez PostHog, un compteur qui change chaque jour et ne permet pas de te suivre d’un jour à l’autre. Le site ne garde pas ton adresse IP et ne crée aucun profil ;',
            )}
          </li>
          <li>{t('rien n’est envoyé depuis un robot ni depuis une copie locale du site.')}</li>
        </ul>
        <p>
          {t(
            'Base légale : l’intérêt légitime de l’éditeur à améliorer le site. Ces statistiques sont gardées par PostHog pendant la durée prévue par son offre. Tu peux les bloquer avec n’importe quel bloqueur de contenu : le site fonctionne à l’identique.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Les signalements que tu envoies')}>
        <p>{t('Quand tu envoies un bug ou un avis avec « Bug ou avis ? », le site transmet par e-mail à l’éditeur :')}</p>
        <ul>
          <li>{t('ton message, et ton pseudo ou ton e-mail si tu choisis de les donner (facultatif) ;')}</li>
          <li>{t('l’adresse de la page, l’élément que tu as pointé, une capture de l’écran, la taille de la fenêtre, la langue et le navigateur.')}</li>
        </ul>
        <p>
          {t(
            'Base légale : ton consentement, donné en envoyant le formulaire. Ces messages servent uniquement à corriger le site et à te répondre ; ils sont supprimés une fois traités, au plus tard un an après. L’e-mail est acheminé par Resend, prestataire d’envoi situé aux États-Unis, avec les garanties prévues par le RGPD pour les transferts hors de l’Union européenne.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Ce qui reste dans ton navigateur')}>
        <p>
          {t(
            'Ta flotte, ton panier, ton comparateur, tes minuteurs, tes raffinages, tes configurations, tes favoris, tes suivis Wikelo et la disposition de tes pages sont enregistrés d’abord dans ton navigateur (stockage local). Sans compte, ils ne sont jamais envoyés au site et ne quittent pas ton appareil, sauf quand tu partages toi-même un lien qui les contient. Avec un compte, une partie est aussi copiée dans ton compte (voir plus bas).',
          )}
        </p>
        <p>
          {t(
            'Pour tout effacer : supprime les données du site dans les réglages de ton navigateur (rubrique cookies et données de sites). En navigation privée, rien n’est gardé après la fermeture.',
          )}
        </p>
        <p>
          {t(
            'Les boutons « Exporter » et « Importer » (en bas de chaque page concernée et de tout le site) enregistrent ces données dans un fichier chez toi, et les remettent dans un navigateur. Sans compte, il n’y a pas de sauvegarde en ligne.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Ton compte (facultatif)')}>
        <p>
          {t(
            'Le site s’utilise sans compte. Si tu choisis « Se connecter avec Discord », Discord (États-Unis) confirme ton identité et nous transmet ton identifiant Discord, ton pseudo, ton adresse e-mail et ton avatar. Le site garde l’identifiant, le pseudo et l’adresse e-mail (qui n’identifie que ton compte et ne sert jamais à t’écrire), ainsi que les jetons d’accès fournis par Discord, chiffrés. L’avatar n’est pas gardé. Rien n’est publié sur ton compte Discord.',
          )}
        </p>
        <p>
          {t(
            'Une fois connecté, une copie de ta flotte, de tes chaînes CCU, de ton suivi Wikelo, de tes minuteurs, de tes raffinages et de tes préférences est gardée dans ton compte, pour les retrouver sur tes autres appareils. La session garde le type de navigateur utilisé, jamais ton adresse IP. Le panier, le comparateur, la cargaison, les minuteurs en cours et les alertes ne quittent pas ton appareil.',
          )}
        </p>
        <ul>
          <li>
            {t(
              'Base légale : ta demande, puisque tu te connectes pour obtenir ce service. Le compte et sa copie sont conservés jusqu’à ce que tu supprimes ton compte ; une session se ferme seule sept jours après sa dernière utilisation.',
            )}
          </li>
          <li>
            {t(
              'Qui les reçoit : Hostinger (Chypre, Union européenne), qui héberge le site et la base de données sur un serveur à Francfort, agit pour le compte de l’éditeur. Discord est un service indépendant : il traite ta connexion selon sa propre politique de confidentialité, sur discord.com/privacy. Rien n’est vendu ni transmis à d’autres.',
            )}
          </li>
          <li>
            {t(
              'Transferts hors de l’Union européenne : ils reposent sur les garanties prévues par le RGPD (cadre de protection des données UE–États-Unis ou clauses contractuelles types).',
            )}
          </li>
          <li>
            {t(
              'Supprimer : depuis « Mon compte », « Supprimer mon compte » efface ton compte, ses sessions et sa copie en ligne. L’hébergeur peut garder des sauvegardes techniques quelques jours, puis elles disparaissent. Tes données restent dans ton navigateur.',
            )}
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="cookies" title={t('Les cookies')}>
        <p>
          {t(
            'Le site ne dépose aucun cookie de publicité ou de mesure. Il n’utilise que des cookies techniques, nécessaires aux fonctions que tu choisis, sans consentement à recueillir :',
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('Cookie')}</th>
              <th>{t('À quoi il sert')}</th>
              <th>{t('Durée')}</th>
            </tr>
          </thead>
          <tbody>
            {COOKIES.map(([name, what, life]) => (
              <tr key={name}>
                <td>
                  <code>{name}</code>
                </td>
                <td>{t(what)}</td>
                <td>{t(life ?? '1 an')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </LegalSection>

      <LegalSection title={t('Les services qui interviennent')}>
        <ul>
          <li>
            {t(
              'Hostinger (Chypre, Union européenne) héberge le site sur un serveur à Francfort. Le serveur reçoit les requêtes (adresse IP, navigateur) pour servir les pages et protéger le site des abus.',
            )}
          </li>
          <li>
            {t(
              'Si tu as un compte : Discord (États-Unis) te connecte, et la copie en ligne de tes données reste dans la base de ce même serveur. Discord n’intervient que pour cela.',
            )}
          </li>
          <li>
            {t(
              'Les images sont servies par La Citadelle elle-même. Les maquettes 3D sont chargées depuis FleetYards : ce site reçoit alors ta requête comme pour n’importe quelle ressource du web.',
            )}
          </li>
          <li>{t('Un lien vers un site externe (boutique, outil, site de la communauté) t’emmène chez lui, sous ses propres règles.')}</li>
        </ul>
      </LegalSection>

      <LegalSection title={t('Tes droits')}>
        <p>
          {t(
            'Selon le RGPD et la loi Informatique et Libertés, tu peux demander l’accès, la rectification, l’effacement ou la limitation des données te concernant, et t’opposer à leur traitement. Sans compte, le site ne connaît pas ton identité : ces droits portent surtout sur les signalements que tu as envoyés, écris-nous avec le bouton « Bug ou avis ? ». Avec un compte, tu peux exporter tes données et supprimer ton compte toi-même depuis la page « Mon compte ».',
          )}{' '}
          {t('Tu peux aussi saisir la CNIL :')} <a href="https://www.cnil.fr/fr/plaintes">cnil.fr/fr/plaintes</a>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
