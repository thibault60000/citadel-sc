import Link from '@/components/link'
import { initLang } from '@/i18n/server'
import { msg, t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Remerciements, sources et méthode'),
  description: t(
    'Les sites sur lesquels La Citadelle s’appuie, d’où viennent les photos des vaisseaux, comment on vérifie les données, et merci à celles et ceux qui font vivre le projet.',
  ),
  path: '/credits',
}))

// thanked without names
const PEOPLE: { title: string; what: string }[] = [
  {
    title: msg('Aux rédacteurs de nos guides'),
    what: msg('Ils ont passé des heures en jeu pour écrire, tester et retester chaque étape, pour que les guides soient justes et faciles à suivre.'),
  },
  {
    title: msg('Aux premiers testeurs'),
    what: msg(
      'Ceux qui ont essayé le site avant tout le monde, cherché les bugs, et envoyé leurs premiers retours pendant la bêta : le site leur doit beaucoup.',
    ),
  },
  { title: msg('À chaque signalement'), what: msg('Chaque bug signalé, chaque avis, chaque idée envoyée améliore le site pour tout le monde.') },
  {
    title: msg('À la communauté'),
    what: msg(
      'Aux joueurs qui partagent leurs guides, leurs astuces et leurs découvertes, et aux traducteurs bénévoles qui font vivre le jeu dans chaque langue.',
    ),
  },
]

const WORK: { title: string; what: string }[] = [
  {
    title: msg('Chaque valeur vérifiée'),
    what: msg(
      'Vitesses, masses, soutes et prix sont comparés à d’autres relevés indépendants : la fiche signale quand ils divergent, et un prix ancien ou loin de sa moyenne porte un avertissement.',
    ),
  },
  { title: msg('Des textes écrits pour toi'), what: msg('Descriptions, guides et conseils sont rédigés par l’équipe, avec les mêmes noms qu’en jeu.') },
  {
    title: msg('Des images préparées'),
    what: msg('Chaque image est choisie et retouchée pour garder un rendu lisible et cohérent sur tout le site.'),
  },
  { title: msg('Suivi à chaque mise à jour'), what: msg('Les données sont rafraîchies régulièrement et contrôlées à chaque nouvelle version du jeu.') },
]

// source names are theirs, never translated
const SOURCES: { name: string; url: string; what: string }[] = [
  {
    name: 'Star Citizen Wiki',
    url: 'https://api.star-citizen.wiki',
    what: msg('Les données extraites du jeu : vaisseaux, armes, armures, composants, contrats, minage, positions de la carte.'),
  },
  {
    name: 'starcitizen.tools',
    url: 'https://starcitizen.tools',
    what: msg('Le wiki de la communauté : images, événements, échanges Wikelo, lieux et photos partagées sous licence libre.'),
  },
  {
    name: 'SC Unpacked',
    url: 'https://github.com/StarCitizenWiki/scunpacked-data',
    what: msg('Les fichiers du jeu mis à disposition par l’équipe du wiki : missions, recettes de fabrication, gisements.'),
  },
  { name: 'UEX Corp', url: 'https://uexcorp.space', what: msg('Les prix relevés par les joueurs : marchandises, objets, vaisseaux et raffineries.') },
  { name: 'SC Trade Tools', url: 'https://sc-trade.tools', what: msg('Un second relevé des prix des marchandises, pour les confirmer.') },
  { name: 'FleetYards', url: 'https://fleetyards.net', what: msg('Fiches de vaisseaux, lieux de vente en jeu et maquettes 3D.') },
  {
    name: 'Roberts Space Industries',
    url: 'https://robertsspaceindustries.com',
    what: msg('Le site officiel : Ship Matrix, boutique, communications, état des serveurs et Galactapedia.'),
  },
  { name: 'Cornerstone', url: 'https://cstone.space', what: msg('Des rendus d’objets du jeu.') },
  { name: 'sc-calendar', url: 'https://sc-calendar.de', what: msg('Le calendrier des événements de l’année.') },
  {
    name: 'starcitizen-traduction-fr',
    url: 'https://github.com/fplantinet/starcitizen-traduction-fr',
    what: msg('Les noms et descriptions du jeu en français, par des traducteurs bénévoles.'),
  },
  {
    name: 'Dymerz/StarCitizen-Localization',
    url: 'https://github.com/Dymerz/StarCitizen-Localization',
    what: msg('Les textes du jeu en anglais et en italien (licence MIT).'),
  },
  {
    name: 'rjcncpt/StarCitizen-Deutsch-INI',
    url: 'https://github.com/rjcncpt/StarCitizen-Deutsch-INI',
    what: msg('Les textes du jeu en allemand (licence CC BY-NC-SA 4.0).'),
  },
]

const INSPIRATIONS: { name: string; url: string; what: string }[] = [
  { name: 'Erkul', url: 'https://www.erkul.games', what: msg('La référence pour configurer un vaisseau et comparer ses armes.') },
  { name: 'Regolith & MineCalc', url: 'https://github.com/itssilly4u/MineCalc', what: msg('Les calculateurs de minage et le partage des gains en équipage.') },
  { name: 'scminer.rocks', url: 'https://scminer.rocks', what: msg('Les comparaisons de méthodes de raffinage.') },
  {
    name: 'exec.xyxyll.com · cztimer · contestedzonetimers',
    url: 'https://exec.xyxyll.com',
    what: msg('Le travail de la communauté pour caler le cycle du hangar exécutif de Pyro.'),
  },
]

const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

function Cards({ list }: { list: { name: string; url: string; what: string }[] }) {
  return (
    <div className="thanks">
      {list.map((s) => (
        <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="panel thanks-card">
          <b>{s.name}</b>
          <p className="muted">{t(s.what)}</p>
          <span className="thanks-url">{host(s.url)}</span>
        </a>
      ))}
    </div>
  )
}

export default async function ThanksPage() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Merci')} title={t('Remerciements')}>
        <p>
          {t(
            'La Citadelle est un projet de fans, gratuit et non officiel. On essaie simplement de rester le plus à jour possible, en s’appuyant sur plus de dix ans d’expérience de jeu, sur la communauté, sur les outils et les communications officielles, et sur une belle équipe de développeurs talentueux, passionnés par le jeu comme par le développement web.',
          )}
        </p>
      </PageHead>

      <Section title={t('Merci à vous')}>
        <div className="thanks">
          {PEOPLE.map((w) => (
            <div key={w.title} className="panel thanks-card">
              <b>{t(w.title)}</b>
              <p className="muted">{t(w.what)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('Comment on travaille')}>
        <div className="thanks">
          {WORK.map((w) => (
            <div key={w.title} className="panel thanks-card">
              <b>{t(w.title)}</b>
              <p className="muted">{t(w.what)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('Nos sources')} intro={t('Les sites sur lesquels le projet s’appuie. Merci à leurs équipes pour leur travail ouvert à tous.')}>
        <Cards list={SOURCES} />
      </Section>

      <Section title={t('Ils nous ont inspirés')} intro={t('Des outils que les joueurs aiment, qui ont montré la voie.')}>
        <Cards list={INSPIRATIONS} />
      </Section>

      <section className="panel thanks-note" id="photos">
        <h2>{t('D’où viennent les photos des vaisseaux')}</h2>
        <p className="muted">
          {t(
            'Les images des vaisseaux viennent du site officiel du jeu (Ship Matrix et boutique), de FleetYards, et des captures partagées par la communauté sur le wiki starcitizen.tools, sous licence libre : leur auteur est crédité sous chaque photo. Les maquettes 3D sont celles de l’holoviewer officiel, diffusées par FleetYards. Les rendus d’objets viennent du wiki et de Cornerstone.',
          )}
        </p>
        <p className="muted">{t('Dans l’Armada, les rendus détourés, les peintures et les maquettes des vaisseaux viennent de FleetYards.')}</p>
      </section>

      <section className="panel thanks-note">
        <h2>{t('Droits et retraits')}</h2>
        <p className="muted">
          {t('Les noms, logos et images liés au jeu appartiennent à leurs propriétaires respectifs.')}{' '}
          <Link href="/legal">{t('Voir les mentions légales.')}</Link>{' '}
          {t(
            'Si tu es l’auteur d’un contenu et que tu souhaites qu’on le retire ou qu’on te cite autrement, il suffit de nous le dire avec le bouton « Bug ou avis ? ».',
          )}
        </p>
      </section>
    </>
  )
}
