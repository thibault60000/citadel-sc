// the dashboard's insights, added in this order
import type { AnalyticsEvent } from '../../src/lib/analytics/events'

type Display = 'ActionsLineGraph' | 'ActionsBar' | 'ActionsBarValue' | 'ActionsTable' | 'BoldNumber' | 'ActionsPie'
type Filter = { key: string; value: string | number | boolean | string[]; operator?: 'exact' | 'is_not' | 'gte' }
export interface Series {
  event: AnalyticsEvent
  name?: string
  math?: 'total' | 'dau' | 'avg' | 'median'
  math_property?: string
  math_property_type?: 'event_properties' | 'session_properties'
  where?: Filter[]
}
export interface Tile {
  name: string
  description: string
  series: Series[]
  display?: Display
  interval?: 'day' | 'week' | 'month'
  from?: string
  breakdown?: string
  limit?: number
  postfix?: string
  funnel?: boolean
}

// former French addresses too, for the history before the English ones
const LEGAL = ['/legal', '/terms', '/privacy', '/credits', '/mentions-legales', '/conditions-utilisation', '/confidentialite', '/remerciements']
const VIEW: Series = { event: '$pageview', name: 'Visiteurs', math: 'dau' }

export const TILES: Tile[] = [
  // ---------------------------------------------------------------- audience
  {
    name: 'Visiteurs uniques (30 jours)',
    description: 'Personnes différentes venues sur le site, comptées sans cookie.',
    series: [VIEW],
    display: 'BoldNumber',
  },
  {
    name: 'Visiteurs et pages vues par jour',
    description: 'Visiteurs uniques et pages vues, jour par jour.',
    series: [VIEW, { event: '$pageview', name: 'Pages vues' }],
  },
  {
    name: 'Pages les plus vues',
    description: 'Par type de page : toutes les fiches vaisseau comptent ensemble sous /ships/:fiche.',
    series: [{ event: '$pageview', name: 'Pages vues' }],
    display: 'ActionsBarValue',
    breakdown: 'page_type',
    limit: 25,
  },
  {
    name: 'Temps moyen passé par page',
    description: 'Secondes entre l’arrivée sur une page et le départ ($pageleave), par type de page.',
    series: [{ event: '$pageleave', name: 'Temps moyen', math: 'avg', math_property: '$prev_pageview_duration' }],
    display: 'ActionsBarValue',
    breakdown: 'page_type',
    limit: 25,
    postfix: ' s',
  },
  {
    name: 'Temps médian sur le site par visite',
    description: 'Durée médiane des sessions (les visites très longues ne faussent pas la valeur).',
    series: [{ event: '$pageview', name: 'Durée de session', math: 'median', math_property: '$session_duration', math_property_type: 'session_properties' }],
    postfix: ' s',
  },
  { name: 'Applis les plus utilisées', description: 'Pages vues par appli du lanceur « Applis ».', series: [VIEW], display: 'ActionsPie', breakdown: 'app' },
  { name: 'Mobile ou ordinateur', description: 'Visiteurs par taille d’écran.', series: [VIEW], display: 'ActionsPie', breakdown: 'screen' },
  {
    name: 'D’où viennent les visiteurs',
    description: 'Sites d’où arrivent les visiteurs ($direct : adresse tapée ou favori).',
    series: [VIEW],
    display: 'ActionsTable',
    breakdown: '$referring_domain',
  },
  {
    name: 'Pays des visiteurs',
    description: 'Visiteurs par pays (adresse IP, jamais conservée).',
    series: [VIEW],
    display: 'ActionsBarValue',
    breakdown: '$geoip_country_name',
  },
  { name: 'Mode d’affichage', description: 'Guidé ou Essentiel, par visiteur.', series: [VIEW], display: 'ActionsPie', breakdown: 'reading_mode' },

  // ----------------------------------------------- joueurs qui reviennent
  // cookieless mode cannot see a return (its id changes daily), so every event carries visit_days_7d
  // (lib/analytics/visits.ts)
  {
    name: 'Visiteurs qui reviennent',
    description: 'Visiteurs par jour : tous, ceux venus au moins 2 jours sur les 7 derniers, ceux venus au moins 3 jours.',
    series: [
      VIEW,
      { event: '$pageview', name: '2 jours ou plus sur 7', math: 'dau', where: [{ key: 'visit_days_7d', value: 2, operator: 'gte' }] },
      { event: '$pageview', name: '3 jours ou plus sur 7', math: 'dau', where: [{ key: 'visit_days_7d', value: 3, operator: 'gte' }] },
    ],
  },
  {
    name: 'Jours de visite sur la semaine',
    description:
      'Visiteurs d’aujourd’hui selon le nombre de jours différents où ils sont venus ces 7 derniers jours (1 = nouvelle venue ou première fois de la semaine).',
    series: [VIEW],
    display: 'ActionsBarValue',
    breakdown: 'visit_days_7d',
    limit: 7,
    from: '-7d',
  },
  {
    name: 'Part des visiteurs qui reviennent (7 jours)',
    description: 'Visiteurs venus au moins 2 jours sur 7.',
    series: [{ event: '$pageview', name: 'Reviennent', math: 'dau', where: [{ key: 'returning', value: true }] }],
    display: 'BoldNumber',
    from: '-7d',
  },
  { name: 'Langue des visiteurs', description: 'Visiteurs par langue du site.', series: [VIEW], display: 'ActionsPie', breakdown: 'language' },

  // ------------------------------------------------------------------ compte
  {
    name: 'Connexions Discord',
    description: 'Clics sur « Se connecter avec Discord » et comptes ouverts au retour de Discord, par semaine.',
    series: [
      { event: 'discord_signin_started', name: 'Clics sur Discord' },
      { event: 'discord_signin_completed', name: 'Connexions réussies' },
    ],
    display: 'ActionsBar',
    interval: 'week',
    from: '-90d',
  },
  {
    name: 'Connexions Discord (90 jours)',
    description: 'Comptes ouverts depuis 90 jours (une même personne peut compter plusieurs fois : un navigateur ou une session de plus).',
    series: [{ event: 'discord_signin_completed', name: 'Connexions réussies' }],
    display: 'BoldNumber',
    from: '-90d',
  },
  {
    name: 'De Discord à la connexion',
    description: 'Parmi ceux qui cliquent sur Discord, combien reviennent connectés.',
    series: [
      { event: 'discord_signin_started', name: 'Clic sur Discord' },
      { event: 'discord_signin_completed', name: 'Connexion réussie' },
    ],
    funnel: true,
    from: '-90d',
  },
  {
    name: 'D’où part la connexion',
    description: 'La page où le joueur a cliqué sur Discord.',
    series: [{ event: 'discord_signin_started', name: 'Clics' }],
    display: 'ActionsBarValue',
    breakdown: 'from',
    from: '-90d',
  },

  // --------------------------------------------------------- créations
  {
    name: 'Ce que les joueurs créent',
    description: 'Par semaine : flottes, suivis Wikelo, chaînes CCU, configurations partagées et minuteurs perso créés.',
    series: [
      { event: 'fleet_created', name: 'Flottes' },
      { event: 'wikelo_started', name: 'Suivis Wikelo' },
      { event: 'ccu_chain_added', name: 'Chaînes CCU' },
      { event: 'build_shared', name: 'Configurations partagées' },
      { event: 'timer_custom_created', name: 'Minuteurs perso' },
    ],
    display: 'ActionsBar',
    interval: 'week',
    from: '-90d',
  },
  {
    name: 'Suivis Wikelo créés (90 jours)',
    description: 'Premier contrat suivi ou premier objet noté dans le suivi Wikelo.',
    series: [{ event: 'wikelo_started', name: 'Suivis Wikelo' }],
    display: 'BoldNumber',
    from: '-90d',
  },
  {
    name: 'Contrats Wikelo suivis',
    description: 'Les contrats que les joueurs ajoutent à leur suivi.',
    series: [{ event: 'wikelo_tracked', name: 'Suivis' }],
    display: 'ActionsBarValue',
    breakdown: 'contract',
    limit: 20,
    from: '-90d',
  },
  {
    name: 'Chaînes CCU',
    description: 'Chaînes créées et étapes ajoutées, par semaine.',
    series: [
      { event: 'ccu_chain_added', name: 'Chaînes créées' },
      { event: 'ccu_step_added', name: 'Étapes ajoutées' },
    ],
    display: 'ActionsBar',
    interval: 'week',
    from: '-90d',
  },
  {
    name: 'Chaînes CCU créées (90 jours)',
    description: 'Total des chaînes CCU créées.',
    series: [{ event: 'ccu_chain_added', name: 'Chaînes CCU' }],
    display: 'BoldNumber',
    from: '-90d',
  },

  // ---------------------------------------------------- pages juridiques
  {
    name: 'Pages juridiques consultées',
    description: 'Mentions légales, conditions d’utilisation, confidentialité et remerciements : pages vues par jour.',
    series: [{ event: '$pageview', name: 'Pages vues', where: [{ key: 'page_type', value: LEGAL }] }],
    display: 'ActionsBarValue',
    breakdown: 'page_type',
  },
  {
    name: 'D’où l’on arrive sur les pages juridiques',
    description: 'La page d’où vient le visiteur (lien du pied de page ou d’ailleurs) ; « direct » : adresse tapée ou favori, « externe » : un autre site.',
    series: [{ event: '$pageview', name: 'Arrivées', where: [{ key: 'page_type', value: LEGAL }] }],
    display: 'ActionsTable',
    breakdown: 'from_page',
    limit: 25,
  },
  {
    name: 'Pages juridiques par jour',
    description: 'Visites des pages juridiques, par page, jour après jour.',
    series: [{ event: '$pageview', name: 'Pages vues', where: [{ key: 'page_type', value: LEGAL }] }],
    breakdown: 'page_type',
    from: '-90d',
  },

  // ------------------------------------------------------------------ fleets
  {
    name: 'Flottes créées par semaine',
    description: 'Premier vaisseau ajouté à « Ma flotte ».',
    series: [{ event: 'fleet_created', name: 'Flottes créées' }],
    display: 'ActionsBar',
    interval: 'week',
    from: '-90d',
  },
  {
    name: 'Flottes créées (90 jours)',
    description: 'Total des nouvelles flottes.',
    series: [{ event: 'fleet_created', name: 'Flottes créées' }],
    display: 'BoldNumber',
    from: '-90d',
  },
  {
    name: 'Vaisseaux ajoutés aux flottes',
    description: 'Les vaisseaux que les joueurs possèdent.',
    series: [{ event: 'fleet_ship_added', name: 'Ajouts' }],
    display: 'ActionsBarValue',
    breakdown: 'ship',
    limit: 20,
    from: '-90d',
  },

  // ------------------------------------------------------------ routes, cart
  {
    name: 'Routes mises au panier',
    description: '« Faire cette route » par jour, et les joueurs qui le font.',
    series: [
      { event: 'route_to_cart', name: 'Routes' },
      { event: 'route_to_cart', name: 'Joueurs', math: 'dau' },
    ],
  },
  {
    name: 'Marchandises les plus routées',
    description: 'Les routes commerciales choisies, par marchandise.',
    series: [{ event: 'route_to_cart', name: 'Routes' }],
    display: 'ActionsBarValue',
    breakdown: 'commodity',
  },
  {
    name: 'Des routes au panier',
    description: 'Parmi les visiteurs de /routes, combien font une route puis ouvrent le panier.',
    series: [
      { event: '$pageview', name: 'Page Routes', where: [{ key: 'page_type', value: '/routes' }] },
      { event: 'route_to_cart', name: 'Faire cette route' },
      { event: '$pageview', name: 'Page Panier', where: [{ key: 'page_type', value: ['/cart', '/panier'] }] },
    ],
    funnel: true,
  },
  {
    name: 'Articles mis au panier',
    description: 'Par type : vaisseau, équipement, minage, composant, commerce…',
    series: [{ event: 'cart_item_added', name: 'Ajouts' }],
    display: 'ActionsPie',
    breakdown: 'kind',
  },

  // ------------------------------------------------------------------ events
  {
    name: 'Guide de l’événement en cours',
    description: 'Visiteurs du guide de l’événement pendant qu’il tourne.',
    series: [{ event: 'event_guide_viewed', name: 'Visiteurs', math: 'dau', where: [{ key: 'live', value: true }] }],
    breakdown: 'event_name',
  },
  {
    name: 'Événements passés consultés',
    description: 'Fiches des événements passés ouvertes.',
    series: [{ event: 'past_event_viewed', name: 'Vues' }],
    display: 'ActionsBarValue',
    breakdown: 'event_name',
    from: '-90d',
  },

  // ----------------------------------------------------------------- Citadle
  {
    name: 'Citadle : joueurs par jour',
    description: 'Visiteurs de /citadle, joueurs qui ont fait au moins un essai, et ceux qui ont trouvé le vaisseau du jour.',
    series: [
      { event: '$pageview', name: 'Visiteurs', math: 'dau', where: [{ key: 'page_type', value: '/citadle' }] },
      { event: 'citadle_started', name: 'Joueurs', math: 'dau' },
      { event: 'citadle_won', name: 'Vaisseau du jour trouvé', math: 'dau', where: [{ key: 'mode', value: 'daily' }] },
    ],
  },
  {
    name: 'Citadle : parties (30 jours)',
    description: 'Parties commencées (premier essai), vaisseau du jour et parties libres.',
    series: [{ event: 'citadle_started', name: 'Parties' }],
    display: 'BoldNumber',
  },
  {
    name: 'Citadle : de la visite au partage',
    description: 'Parmi les visiteurs de /citadle : combien jouent, trouvent le vaisseau du jour, puis partagent leur grille.',
    series: [
      { event: '$pageview', name: 'Page Citadle', where: [{ key: 'page_type', value: '/citadle' }] },
      { event: 'citadle_started', name: 'Premier essai', where: [{ key: 'mode', value: 'daily' }] },
      { event: 'citadle_won', name: 'Trouvé', where: [{ key: 'mode', value: 'daily' }] },
      { event: 'citadle_shared', name: 'Partagé' },
    ],
    funnel: true,
  },
  {
    name: 'Citadle : essais pour trouver',
    description: 'Vaisseaux du jour trouvés, selon le nombre d’essais.',
    series: [{ event: 'citadle_won', name: 'Trouvés', where: [{ key: 'mode', value: 'daily' }] }],
    display: 'ActionsBarValue',
    breakdown: 'tries',
    limit: 25,
  },
  {
    name: 'Citadle : essais moyens par jour',
    description: 'Nombre moyen d’essais pour trouver le vaisseau du jour : la difficulté de chaque jour.',
    series: [{ event: 'citadle_won', name: 'Essais moyens', math: 'avg', math_property: 'tries', where: [{ key: 'mode', value: 'daily' }] }],
  },
  {
    name: 'Citadle : trouvés et abandons',
    description: 'Par jour : parties gagnées et abandonnées, vaisseau du jour et parties libres ensemble.',
    series: [
      { event: 'citadle_won', name: 'Trouvés' },
      { event: 'citadle_gave_up', name: 'Abandons' },
    ],
    display: 'ActionsBar',
  },
  {
    name: 'Citadle : vaisseau du jour ou partie libre',
    description: 'Parties commencées, par mode.',
    series: [{ event: 'citadle_started', name: 'Parties' }],
    display: 'ActionsPie',
    breakdown: 'mode',
  },
  {
    name: 'Citadle : séries de jours',
    description: 'Vaisseaux du jour trouvés selon la série en cours (jours trouvés d’affilée) : les fidèles.',
    series: [{ event: 'citadle_won', name: 'Trouvés', where: [{ key: 'mode', value: 'daily' }] }],
    display: 'ActionsBarValue',
    breakdown: 'streak',
    limit: 30,
  },
  {
    name: 'Citadle : premiers essais préférés',
    description: 'Le vaisseau proposé en premier, partie après partie.',
    series: [{ event: 'citadle_guess', name: 'Premiers essais', where: [{ key: 'try', value: 1 }] }],
    display: 'ActionsBarValue',
    breakdown: 'ship',
    limit: 20,
  },
  {
    name: 'Citadle : partages',
    description: 'Résultats partagés, par moyen : copie, partage du téléphone, X, Bluesky.',
    series: [{ event: 'citadle_shared', name: 'Partages' }],
    display: 'ActionsPie',
    breakdown: 'how',
  },
  {
    name: 'Citadle : entrées au classement',
    description: 'Joueurs entrés au classement du jour, connectés avec Discord (true) ou avec un nom choisi (false).',
    series: [{ event: 'citadle_board_signed', name: 'Entrées' }],
    display: 'ActionsBar',
    breakdown: 'member',
  },
  {
    name: 'Citadle : joueurs qui reviennent',
    description: 'Joueurs par jour : tous, et ceux venus sur le site au moins 2 jours sur les 7 derniers.',
    series: [
      { event: 'citadle_started', name: 'Joueurs', math: 'dau' },
      { event: 'citadle_started', name: '2 jours ou plus sur 7', math: 'dau', where: [{ key: 'visit_days_7d', value: 2, operator: 'gte' }] },
    ],
  },
  {
    name: 'Citadle : d’où viennent les joueurs',
    description: 'Sites d’où arrivent les visiteurs de /citadle ($direct : lien collé dans une discussion, adresse tapée ou favori).',
    series: [{ event: '$pageview', name: 'Visiteurs', math: 'dau', where: [{ key: 'page_type', value: '/citadle' }] }],
    display: 'ActionsTable',
    breakdown: '$referring_domain',
  },
  {
    name: 'Citadle : vers le reste du site',
    description: 'Fiches de vaisseau ouvertes depuis la fenêtre de fin, « Comment jouer » déplié et classement d’hier consulté.',
    series: [
      { event: 'citadle_ship_opened', name: 'Fiche du vaisseau' },
      { event: 'citadle_help_opened', name: 'Comment jouer' },
      { event: 'citadle_yesterday_viewed', name: 'Classement d’hier' },
    ],
    display: 'ActionsBar',
    interval: 'week',
    from: '-90d',
  },

  // ------------------------------------------------------------------- tools
  {
    name: 'Recherche',
    description: 'Palettes de recherche ouvertes et résultats choisis.',
    series: [
      { event: 'search_opened', name: 'Ouvertures' },
      { event: 'search_result_clicked', name: 'Résultats choisis' },
    ],
  },
  {
    name: 'Recherches qui mènent quelque part',
    description: 'Les textes tapés avant de choisir un résultat.',
    series: [{ event: 'search_result_clicked', name: 'Clics' }],
    display: 'ActionsTable',
    breakdown: 'query',
    limit: 30,
  },
  {
    name: 'Vaisseaux ouverts en 3D',
    description: 'Vue 3D et plan d’ingénierie, par vaisseau.',
    series: [{ event: 'ship_3d_opened', name: 'Ouvertures' }],
    display: 'ActionsBarValue',
    breakdown: 'ship',
  },
  {
    name: 'Ma session : activités planifiées',
    description: 'Plans de session affichés, par activité choisie.',
    series: [{ event: 'session_planned', name: 'Plans' }],
    display: 'ActionsBarValue',
    breakdown: 'activity',
  },
  {
    name: 'Comparateur',
    description: 'Éléments ajoutés au comparateur, par famille.',
    series: [{ event: 'compare_item_added', name: 'Ajouts' }],
    display: 'ActionsPie',
    breakdown: 'family',
  },
  {
    name: 'Améliorations consultées',
    description: 'Fenêtres « Améliorer » ouvertes, par vaisseau.',
    series: [{ event: 'upgrade_dialog_opened', name: 'Ouvertures' }],
    display: 'ActionsBarValue',
    breakdown: 'ship',
  },
  {
    name: 'Guide du site : jusqu’au bout ?',
    description: 'Guides commencés, terminés, fermés en route.',
    series: [{ event: 'site_guide', name: 'Guide' }],
    display: 'ActionsPie',
    breakdown: 'action',
  },
  {
    name: 'Applis épinglées en favori',
    description: 'Les applis que les joueurs mettent en favori.',
    series: [{ event: 'favorite_toggled', name: 'Épinglées', where: [{ key: 'pinned', value: true }] }],
    display: 'ActionsBarValue',
    breakdown: 'app',
    from: '-90d',
  },
]
