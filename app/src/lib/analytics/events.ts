// every PostHog event and its meaning, read by lib/analytics, ANALYTICS.md and scripts/posthog-dashboard.ts
// add an event here first

export const EVENTS = {
  // ------------------------------------------------------------------ audience --
  $pageview: 'Une page vue (page_type, app, sector, filters, from_page : la page d’où l’on vient, « direct » ou « externe » à l’arrivée)',
  $pageleave: 'Une page quittée : $prev_pageview_duration = secondes passées dessus',

  // ---------------------------------------------------------------- événements --
  event_guide_viewed: 'Guide d’un événement ouvert (event_key, event_name, live, days_left)',
  past_event_viewed: 'Fiche d’un événement passé ouverte (event_key)',

  // -------------------------------------------------------------------- flotte --
  fleet_created: 'Premier vaisseau ajouté à une flotte vide : une flotte de plus',
  fleet_ship_added: 'Vaisseau ajouté à « Ma flotte » (ship, fleet_size, origin)',
  fleet_ship_removed: 'Vaisseau retiré de « Ma flotte » (ship, fleet_size)',
  fleet_imported: 'Flotte partagée par lien ajoutée (count, fleet_size)',
  armada_export: 'Image ou lien de l’Armada sorti (how : download, copy, share, link, x, reddit ou bluesky ; format, view, ships, hd)',
  armada_paint: 'Peinture officielle choisie pour un vaisseau de l’Armada (ship, paint)',
  armada_frame: 'Cadre tracé autour de vaisseaux sélectionnés dans l’Armada (shape : rect ou round)',
  ccu_chain_added: 'Chaîne CCU créée dans « Ma flotte » (start, target, steps, origin : manual ou proposal)',
  ccu_step_added: 'Étape ajoutée à une chaîne CCU (ship, warbond, origin : manual, proposal ou insert entre deux vaisseaux)',
  ccu_chain_removed: 'Chaîne CCU supprimée',
  ccu_upgrade_added: 'Upgrade noté dans « Mes upgrades » (from, to, warbond, applied, paid : le prix est renseigné)',

  // ----------------------------------------------------------------- Wikelo --
  wikelo_started: 'Premier suivi ou premier objet dans « Mon suivi Wikelo » : un suivi de plus',
  wikelo_tracked: 'Contrat Wikelo suivi (contract)',

  // ------------------------------------------------------------------ compte --
  discord_signin_started: 'Clic sur « Se connecter avec Discord » (from : page_type de la page, ou account)',
  discord_signin_completed: 'Retour de Discord, compte ouvert dans ce navigateur (from : page_type de la page de départ, ou account)',

  // ----------------------------------------------------------- routes, panier --
  route_to_cart: '« Faire cette route » : une route commerciale mise au panier (commodity, from, to, scu)',
  cart_item_added: 'Article mis au panier (kind, item, cart_size)',
  cart_item_removed: 'Article retiré du panier (kind, item, cart_size)',
  cart_cleared: 'Panier vidé (cart_size)',

  // ----------------------------------------------------------------- outils --
  search_opened: 'Palette de recherche ouverte',
  search_result_clicked: 'Résultat de recherche choisi (href, section)',
  compare_item_added: 'Élément ajouté au comparateur (family, item, count)',
  ship_3d_opened: 'Vue 3D ou plan d’un vaisseau ouvert (ship, mode)',
  ship_paint_tried: 'Peinture essayée dans la vue 3D d’un vaisseau (ship, paint : son slug, « origine » pour la livrée d’usine)',
  upgrade_dialog_opened: 'Fenêtre « Améliorer » d’un emplacement ouverte (ship, slot)',
  price_chart_opened: 'Historique des prix ouvert (kind : commodite, terminal ou objet ; item : la série)',
  build_shared: 'Configuration de vaisseau partagée par lien (ship)',
  part_swapped: 'Pièce changée sur la fiche d’un vaisseau, depuis la fenêtre « Changer » (ship, slot, part : son slug ou stock)',
  slot_split: 'Emplacement dissocié sur la fiche d’un vaisseau : une pièce par monture (ship, slot : son index dans le build)',
  turret_mounted: 'Tourelle ajoutée (ou retirée) là où un vaisseau n’en a pas de série (ship, bay : l’emplacement, turret : son uuid ou stock)',
  build_preset_applied: 'Configuration recommandée appliquée sur la fiche d’un vaisseau (ship, preset : combat, combat:energy…)',
  timer_started: 'Minuteur lancé (timer : son id, « perso » pour ceux du joueur ; group, custom, synced, edited)',
  timer_custom_created: 'Minuteur perso créé (kind : countdown, phases, loop)',
  timer_synced: 'Hangar exécutif recalé sur ce que le joueur voit en jeu (timer)',
  mining_setup_saved: 'Configuration de minage enregistrée dans le calculateur (ships)',
  refine_order_added: 'Ordre de raffinage noté (method, station, ores, scu)',
  crew_split_copied: 'Partage des gains copié (members, kind : discord ou link)',
  citadle_started: 'Citadle : premier essai d’une partie, une partie de plus (mode : daily ou free ; number : le numéro du jour)',
  citadle_guess: 'Citadle : un essai (mode ; try : son rang ; hits : cases justes sur 8 ; ship : le vaisseau proposé)',
  citadle_won: 'Citadle : vaisseau trouvé (mode : daily ou free ; tries ; number : le numéro du jour ; streak : jours trouvés d’affilée)',
  citadle_gave_up: 'Citadle : partie abandonnée (mode ; tries ; number)',
  citadle_free: 'Citadle : partie libre lancée',
  citadle_shared: 'Citadle : résultat partagé (how : copy, share, x ou bluesky ; mode)',
  citadle_board_signed: 'Citadle : entrée au classement du jour (member : connecté avec Discord ; tries)',
  citadle_ship_opened: 'Citadle : fiche du vaisseau ouverte depuis la fenêtre de fin (ship)',
  citadle_help_opened: 'Citadle : « Comment jouer » déplié',
  citadle_yesterday_viewed: 'Citadle : onglet « Hier » du classement ouvert',
  fragment_started: 'Fragment : premier essai d’une partie (mode : daily ou free ; kind : ships, gear ou places ; number : le numéro du jour)',
  fragment_guess: 'Fragment : un essai (mode ; kind ; try : son rang ; item : ce qui est proposé)',
  fragment_won: 'Fragment : image reconnue (mode ; kind ; tries ; number ; streak : jours trouvés d’affilée)',
  fragment_gave_up: 'Fragment : partie abandonnée (mode ; kind ; tries)',
  fragment_free: 'Fragment : partie libre lancée (kind)',
  fragment_kind_changed: 'Fragment : passage des vaisseaux aux armes et armures, ou retour (kind)',
  fragment_shared: 'Fragment : résultat partagé (how : copy, share, x ou bluesky ; mode ; kind)',
  fragment_board_signed: 'Fragment : entrée au classement du jour (member : connecté avec Discord ; tries)',
  fragment_item_opened: 'Fragment : fiche ouverte depuis la fenêtre de fin (item)',
  fragment_help_opened: 'Fragment : « Comment jouer » déplié',
  fragment_yesterday_viewed: 'Fragment : onglet « Hier » du classement ouvert',
  echo_started: 'Écho : premier essai d’une partie (mode : daily ou free ; number : le numéro du jour)',
  echo_guess: 'Écho : un essai (mode ; try : son rang ; item : le vaisseau proposé)',
  echo_won: 'Écho : vaisseau reconnu au son (mode ; tries ; number ; streak : jours trouvés d’affilée)',
  echo_gave_up: 'Écho : partie abandonnée (mode ; tries)',
  echo_free: 'Écho : partie libre lancée',
  echo_played: 'Écho : son écouté (step : son rang, 1 à 4)',
  echo_hint: 'Écho : indice révélé (mode ; hint : maker ou size)',
  echo_shared: 'Écho : résultat partagé (how : copy, share, x ou bluesky ; mode)',
  echo_board_signed: 'Écho : entrée au classement du jour (member : connecté avec Discord ; tries)',
  echo_item_opened: 'Écho : fiche ouverte depuis la fenêtre de fin (item)',
  echo_help_opened: 'Écho : « Comment jouer » déplié',
  echo_yesterday_viewed: 'Écho : onglet « Hier » du classement ouvert',
  game_shortcut_opened: 'Raccourci d’un jeu du jour pris dans l’en-tête ou le menu du téléphone (game : citadle, fragment ou echo ; from : header ou drawer)',
  session_planned: '« Ma session » : un plan de session affiché (start, budget, group, activity, level)',

  // -------------------------------------------------------------- l'interface --
  reading_mode_changed: 'Mode d’affichage changé (mode : guide ou essentiel)',
  page_width_changed: 'Largeur des pages changée (wide : étendue ou standard)',
  nav_panel_toggled: 'Panneau des pages replié ou rouvert à côté du rail (open, by : le bouton ou une page choisie)',
  favorite_toggled: 'Appli épinglée ou retirée des favoris (app, pinned, count)',
  site_guide: 'Guide du site (action : started, completed, closed ; step)',
  page_tour: 'Visite guidée d’une page (tour, action : started, completed, closed ; step)',
  bug_report_sent: 'Signalement de bug envoyé (with_element)',
  feedback_sent: 'Avis envoyé (mood : good, tip, improve)',
  app_installed: 'Site installé comme application',
  desktop_download: 'Installateur de l’app de bureau téléchargé (os : windows ou linux ; from : page, home, footer)',
  telemetry_cta:
    'Lien vers le guide de la télémétrie pris (from : la page où il était : companion-hero, companion-promo, home, ship, guides, shortcuts, alpha-5, fleet…)',
} as const

export type AnalyticsEvent = keyof typeof EVENTS
export type EventProps = Record<string, string | number | boolean | null | undefined | string[]>
