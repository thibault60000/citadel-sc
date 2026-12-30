import Link from '@/components/link'
import { LegalPage, LegalSection } from '@/components/legal'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'

export const generateMetadata = staticMeta(() => ({
  title: t('Conditions d’utilisation'),
  description: t(
    'Les règles d’usage de La Citadelle : un site gratuit et non officiel, des informations données à titre indicatif, et ce que chacun peut en faire.',
  ),
  path: '/terms',
}))

export default async function TermsPage() {
  await initLang()
  return (
    <LegalPage
      path="/terms"
      eyebrow={t('Informations légales')}
      title={t('Conditions d’utilisation')}
      lead={t('En utilisant La Citadelle, tu acceptes ces quelques règles. Elles sont courtes et pensées pour un site de joueurs.')}
    >
      <LegalSection title={t('Le service')}>
        <p>
          {t(
            'La Citadelle est un compagnon de jeu gratuit pour SC : fiches de vaisseaux et d’équipement, prix, routes, guides, outils personnels (flotte, panier, minuteurs, calculateurs, tableau de bord). Il s’utilise sans compte : un compte facultatif, avec Discord, garde tes données sur tous tes appareils. C’est un site de fans, sans lien avec l’éditeur du jeu.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Des informations données à titre indicatif')}>
        <p>
          {t(
            'Les données viennent du jeu, de sources communautaires et de relevés de joueurs. Le jeu évolue sans cesse : un prix, une statistique, un minuteur ou un calcul peut être inexact ou dépassé. Les estimations (calculateurs, comparaisons, chronos) sont signalées comme telles.',
          )}
        </p>
        <p>
          {t(
            'Le site est fourni tel quel, sans garantie d’exactitude ni de disponibilité. L’éditeur ne peut être tenu responsable d’une perte en jeu, ni d’une décision prise sur la foi d’une information du site. En cas de doute, le jeu fait foi.',
          )}
        </p>
      </LegalSection>

      <LegalSection title={t('Tes données dans ton navigateur')}>
        <p>
          {t(
            'Ce que tu enregistres (flotte, configurations, minuteurs…) reste d’abord dans ton navigateur. Sans compte, il peut être perdu si tu effaces les données du site ou changes d’appareil : pense à l’export en fichier ou aux liens de partage pour garder une copie.',
          )}{' '}
          <Link href="/privacy">{t('Le détail est dans la page Confidentialité et cookies.')}</Link>
        </p>
      </LegalSection>

      <LegalSection title={t('Ton compte')}>
        <ul>
          <li>
            {t(
              'Le compte est facultatif et gratuit. Il se crée en te connectant avec Discord, et tu dois respecter les règles de Discord, notamment son âge minimum.',
            )}
          </li>
          <li>{t('Tu es responsable de ton accès à Discord : La Citadelle ne connaît ni ton mot de passe ni tes messages.')}</li>
          <li>{t('Tu peux supprimer ton compte quand tu veux, depuis « Mon compte » : ses données en ligne sont alors effacées.')}</li>
          <li>
            {t(
              'La copie en ligne est un confort, pas une garantie : le service peut s’interrompre ou changer. Garde un fichier de tes données avec « Exporter » si elles comptent pour toi.',
            )}
          </li>
          <li>{t('Un compte utilisé pour abuser du site (attaque, collecte massive des données) peut être fermé.')}</li>
        </ul>
        <p>
          <Link href="/privacy">{t('Ce qui est gardé, pourquoi et chez qui est expliqué dans la page Confidentialité et cookies.')}</Link>
        </p>
      </LegalSection>

      <LegalSection title={t('Bon usage')}>
        <ul>
          <li>{t('Utilise le site pour ton usage personnel et celui de ton groupe de jeu.')}</li>
          <li>
            {t(
              'N’aspire pas le site de façon automatisée et ne le surcharge pas : les robots et les requêtes en rafale sont filtrés. Pour un usage particulier, demande-nous.',
            )}
          </li>
          <li>{t('N’envoie rien d’illégal, d’insultant ou de personnel sur autrui dans les signalements.')}</li>
        </ul>
      </LegalSection>

      <LegalSection title={t('Propriété intellectuelle')}>
        <p>
          {t(
            'Les contenus créés pour le site restent la propriété de leurs auteurs ; les marques, images et données du jeu appartiennent à leurs propriétaires. Tu peux partager des liens et des captures du site en le citant.',
          )}{' '}
          <Link href="/legal">{t('Voir les mentions légales.')}</Link>
        </p>
      </LegalSection>

      <LegalSection title={t('Évolution et droit applicable')}>
        <p>
          {t(
            'Le site et ces conditions peuvent évoluer à tout moment ; la date de dernière mise à jour figure en bas de page. Ces conditions sont régies par le droit français.',
          )}
        </p>
      </LegalSection>
    </LegalPage>
  )
}
