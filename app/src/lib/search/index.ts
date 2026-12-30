// everything the site can show, flattened into one search list (built once per data snapshot)
import { KIND_LABEL as CRAFT_KIND } from '@/components/crafting'
import { ZONES } from '@/lib/contested/zones'
import {
  conceptShips,
  calendar,
  commodityInfo,
  contractImage,
  listedParts,
  crafting,
  gear,
  gearSets,
  guides,
  item,
  gearSlugOf,
  partSlugOf,
  pastEvents,
  missions,
  mining,
  namesFr,
  ships,
  starmap,
  trade,
  wikelo,
  wikeloFrench,
} from '@/lib/data'
import { GUIDES } from '@/lib/guides/content'
import { itemTwin, shortGear } from '@/lib/links'
import { gearEntries, kindLabel } from '@/lib/mining/gear'
import { BODY_LABEL, KIND_LABEL as PLACE_KIND } from '@/lib/starmap/needs'
import { career, itemType, nb, PIECE_LABEL, RARITY_GEAR, RARITY_ORE, uec, weaponType } from '@/lib/ui'
import { norm, packImage, type Entry } from './match'
import { ORD_LABEL } from '@/lib/ships/ordnance'
import { shipUrlSlug } from '@/lib/ships/url'
import { currentLang, t } from '@/i18n/runtime'
import type { Lang } from '@/i18n/config'
import { gameName } from '@/lib/game-name'

// pages people look for by name or by what they do
const PAGES: [string, string, string, string][] = [
  ['Nouveautés', 'Notes de version du site', '/changelog', 'changelog patch notes novelties nouveautes version'],
  [
    'Patch notes',
    'Les grandes mises à jour du jeu, avec leur date en LIVE',
    '/patch-notes',
    'patch notes patchs versions alpha live release dates histoire mises a jour',
  ],
  [
    'Financement',
    'Montants et citoyens, mois par mois depuis 2012',
    '/funding',
    'financement funding argent dollars pledge crowdfunding total recolte citoyens record budget campagne',
  ],
  [
    'Jump Point',
    'Le magazine du studio : tous les numéros et leur sommaire',
    '/jump-point',
    'jump point magazine numero abonne subscriber concept coulisses portfolio lore recit',
  ],
  ['Événements', 'En cours et à venir, guides de paliers', '/events', 'events calendrier agenda'],
  ['Contrats', 'Toutes les missions, filtrées par style', '/contracts', 'missions jobs contracts'],
  ['Scénarios', 'Histoire de Recco Battaglia, rangs et chapitres', '/contracts/scenarios', 'story histoire recco battaglia'],
  [
    'Réputations',
    'Toutes les factions, leurs rangs, leurs paliers et leur histoire',
    '/contracts/reputations',
    'reputation rangs paliers factions standing lore guilde',
  ],
  ['Wikelo', 'Échanges, objets à rapporter', '/wikelo', 'emporium troc'],
  [
    'Nyx I : biomes et ressources',
    'Le globe interactif : marais, forêts, déserts, plantes et minerais',
    '/map/nyx-i/biomes',
    'nyx nyx1 carte globe biome marais foret desert plante recolte sunset berries pouchweed gatala heart woods science rayari ressources',
  ],
  ['Carte stellaire', 'Où garer, acheter, habiter, miner', '/map', 'starmap map systeme planetes lunes stations hangar claim residence'],
  ['Zones contestées', 'Plans 3D, portes, cartes et butin', '/contested-zones', 'contested zones cz pvp keycard carte mere'],
  [
    'Calculateur de minage',
    'Mon laser casse-t-il ce rocher ?, méthode de raffinage, mes raffinages, partage des gains',
    '/mining/calculator',
    'calculateur minage casse rocher laser puissance masse resistance instabilite raffinage raffinerie methode dinyx ferron partage gains equipage regolith',
  ],
  [
    'Minuteurs',
    'Hangar exécutif en direct, chronos des cartes, du laser Hathor, des contrats',
    '/timers',
    'minuteur timer chrono compte a rebours hangar executif exec pyam imprimante carte recharge cooldown hathor raffinerie reclamation claim',
  ],
  [
    'Citadle',
    'Le vaisseau du jour à deviner, avec classement',
    '/citadle',
    'jeu game devine deviner vaisseau du jour quotidien daily wordle loldle sutom cemantix classement leaderboard quiz',
  ],
  [
    'Fragment',
    'Le vaisseau du jour à reconnaître sur un gros plan, avec classement',
    '/fragment',
    'jeu game devine deviner reconnaitre image zoom gros plan photo vaisseau arme armure fps quotidien daily loldle splash framed classement leaderboard quiz',
  ],
  [
    'Écho',
    'Le vaisseau du jour à reconnaître à son bruit, avec classement',
    '/echo',
    'jeu game devine deviner reconnaitre son bruit audio moteur engine sound vaisseau quotidien daily heardle blind test classement leaderboard quiz',
  ],
  ['Guides', 'Minage, salvage, lieux clés pas à pas', '/guides', 'tutoriel tuto debutant salvage'],
  ['Mon tableau de bord', 'Tes blocs de tout le site, disposés comme tu veux', '/dashboard', 'dashboard tableau bord perso accueil widgets blocs'],
  ['Raccourcis clavier', 'Toutes les touches, animées, par mode', '/guides/shortcuts', 'keybinds touches clavier shortcuts controles azerty'],
  [
    'Pledge, Warbond et upgrades',
    'Guide débutant : jargon de la boutique RSI, Warbond, CCU, fonte, crédit',
    '/guides/pledges',
    'pledge warbond ccu upgrade melt fonte store credit credit boutique lti assurance debutant guide boutique rsi',
  ],
  [
    'Promotions de vaisseaux',
    'Promos et Warbond en cours, historique, durée',
    '/trade/promos',
    'promo promotion warbond solde sale reduction vaisseau ccu upgrade historique pledge',
  ],
  [
    'Alpha 5.0 : ce qui change',
    'En LIVE : Nyx I, Genesis, Starchitect, guildes, tableaux de missions, M60 et nouveaux véhicules',
    '/guides/alpha-5',
    'alpha 5.0 5 patch mise a jour live ptu nyx nyx1 genesis starchitect guilde guild hall mission board tableau contrats server meshing ttk valakkar datamine leak fuite m60 raptor pelican mfc auxilia hm6',
  ],
  [
    'Émissions et scan',
    'Signatures EM, IR et CS, radar, ping, furtivité',
    '/guides/emissions',
    'signature em ir cs infrarouge electromagnetique radar scan ping furtif stealth missiles leurres',
  ],
  [
    'Boucliers, blindage et déflexion',
    'Guide avancé : comment les dégâts passent, labo de seuils',
    '/guides/armor',
    'blindage armure deflexion deviation bouclier shield armor deflect seuil degats penetration balistique energie coque',
  ],
  ['Comparateur', 'Des vaisseaux côte à côte, stats et prix', '/compare', 'comparer vaisseaux comparateur comparaison compare versus face a face vs'],
  ['Ma session', 'Quoi jouer ce soir, en quatre choix', '/play', 'jouer session ce soir debuter commencer demarrer play start debutant premiers pas style'],
  [
    'Armada',
    'Ta flotte à l’échelle : choisis l’angle, le format et les peintures, déplace les vaisseaux, exporte et partage l’image',
    '/fleet/chart',
    'flotte echelle taille comparaison hangar vue dessus profil face trois-quarts 3d image fond spatial peinture skin livree export partage scene fleetview',
  ],
  ['Ma flotte', 'Les vaisseaux que tu possèdes, valeur et assurance', '/fleet', 'flotte fleet hangar mes vaisseaux collection possedes'],
  ['Chaînes CCU', 'Tes upgrades de vaisseau, étape par étape', '/ccu-chains', 'ccu chaine chain upgrade upgrades warbond cross chassis lti assurance hangar'],
  [
    'Inventaire Wikelo',
    'Ce que tu as déjà pour tes échanges Wikelo',
    '/wikelo/inventory',
    'wikelo inventaire inventory suivi tracker objets rapporter echanges contrats',
  ],
  [
    'Mes plans',
    'Tes plans de fabrication : coche-les ou importe-les depuis le jeu',
    '/crafting?plans=mine',
    'plans blueprints inventaire inventory mes plans possedes importer import game.log log journal fabrication crafting',
  ],
  ['Panier et itinéraire', 'Ce que tu veux acheter et où passer', '/cart', 'itineraire panier cart achats liste courses total'],
  ['Remerciements', 'Les sources et les personnes derrière le site', '/credits', 'credits thanks sources merci communaute'],
  ['Vaisseaux', 'Stats, armement, composants, prix', '/ships', 'ships flotte comparer'],
  [
    'Composants',
    'Boucliers, générateurs, refroidisseurs, quantiques, radars, armes : classe, grade, prix',
    '/components',
    'components parts pieces shield power cooler quantum radar missile',
  ],
  ['Location de vaisseaux', 'Louer pour essayer : prix par jour et comptoirs', '/rental', 'louer rent rental loueur comptoir essayer vaisseau'],
  ['Armures', 'Par set et par rareté, où les looter', '/gear', 'armor gear casque torse'],
  ['Armes', 'DPS, cadence, loot et boutiques', '/weapons', 'weapons fusil pistolet'],
  ['Fabrication', 'Plans, matériaux, comment crafter', '/crafting', 'crafting blueprints plans craft'],
  ['Minerais', 'Où miner, teneur, raffineries', '/minerals', 'mining ores minage raffinerie'],
  [
    'Modules de vaisseau',
    'Retaliator, Apollo, Aurora Mk II : les modules, ce qu’ils font et ce qu’ils apportent',
    '/ships/modules',
    'modules modulaire modular retaliator apollo aurora mk2 mk ii torpille torpedo cargo medbay lit combat baie bay 4.10.3',
  ],
  ['Matériel de minage', 'Têtes, modules, cuves, gadgets : stats et boutiques', '/mining/gear', 'mining gear laser tete module gadget cuve pod'],
  [
    'Matériel de salvage',
    'Têtes, modules de raclage, rayons tracteurs : stats et boutiques',
    '/salvage/gear',
    'salvage vulture reclaimer recuperation tractor beam scraper module tete',
  ],
  ['Routes commerciales', 'Les trajets qui rapportent, selon ta soute', '/routes', 'trade routes commerce cargo profit'],
  [
    'Gestionnaire de cargaison',
    'Tes livraisons et leurs caisses rangées dans la soute, en 3D',
    '/cargo',
    'cargo cargaison soute caisses scu livraison contrat hauling chargement placement manager planner grille',
  ],
  ['Marchandises', 'Prix d’achat et de revente par marchandise', '/trade', 'commodites commodities marchandises prix'],
]

// one list per language, since titles and subtitles are shown as they are
const built = new Map<Lang, Entry[]>()

export function searchIndex(): Entry[] {
  const lang = currentLang()
  const ready = built.get(lang)
  if (ready) return ready
  const out: Entry[] = []
  const dupes = new Set<string>()
  const add = (
    kind: Entry[0],
    title: string,
    sub: string,
    href: string,
    image: string | null | undefined,
    keys: (string | null | undefined)[],
    weight: number,
    twin?: string | null,
  ) => {
    // keywords only carry the words the title and the subtitle do not already have
    // variants often share a name and a subtitle, one line is enough
    const id = `${kind}|${title}|${sub}`
    if (dupes.has(id)) return
    dupes.add(id)
    const seen = new Set(norm(`${title} ${sub}`).split(' '))
    const extra = [...new Set(norm(keys.filter(Boolean).join(' ')).split(' '))].filter((w) => w && !seen.has(w))
    const e: Entry = [kind, title, sub, href, packImage(image), extra.join(' '), weight]
    if (twin) e.push(twin)
    out.push(e)
  }

  // an item and its blueprint share one result line, with a link to the other
  const { blueprints, materials } = crafting()
  const itemOf = (b: (typeof blueprints)[number]) =>
    b.partSlug
      ? `/components/${partSlugOf(b.partSlug)}`
      : b.gearSlug
        ? `/gear/${gearSlugOf(b.gearSlug)}`
        : b.weaponSlug
          ? `/gear/${gearSlugOf(b.weaponSlug)}`
          : null
  const planOf = new Map<string, string>()
  for (const b of blueprints) {
    const item = itemOf(b)
    if (item && !planOf.has(item)) planOf.set(item, `/crafting/${b.slug}`)
  }

  // French words stay among the keywords, so a page is found by its French name in every language
  for (const [title, s, h, k] of PAGES) add('page', t(title), t(s), h, null, [k, title], 40)
  for (const g of GUIDES) add('guide', t(g.title), t(g.kicker), `/guides/${g.slug}`, g.cover, [t(g.summary), g.system, 'guide tuto', g.title], 30)
  for (const z of ZONES) add('zone', t(z.name), t(z.kicker), `/contested-zones/${z.slug}`, z.cover, [t(z.summary), 'zone contestee contested'], 24)
  for (const g of guides()) add('event', t(g.name), t('Guide d’événement'), `/events/guide/${g.key}`, g.image, [g.missionsEvent, 'event evenement'], 26)
  for (const e of pastEvents())
    add('event', t(e.name), t('Événement passé'), `/events/past/${e.key}`, e.image, ['event evenement passe past archive', e.patch], 12)
  for (const e of calendar()) add('event', t(e.name), t('Calendrier des événements'), '/events', e.image, [e.missionsEvent, 'event evenement'], 14)

  for (const s of ships())
    add(
      'ship',
      s.name,
      [
        s.manufacturer,
        career(s.career) ?? t(s.role),
        s.buy.length
          ? t('dès {price} aUEC', {
              price: uec(Math.min(...s.buy.map((b) => b.price))),
            })
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
      `/ships/${shipUrlSlug(s.slug)}`,
      s.images[0],
      [s.nameEn, s.manufacturer, s.makerCode, s.role, s.career, s.kind === 'ship' ? 'vaisseau ship' : 'vehicule vehicle'],
      22,
    )

  for (const s of conceptShips())
    add(
      'ship',
      s.name,
      [s.manufacturer, t('En concept')].filter(Boolean).join(' · '),
      `/ships/${shipUrlSlug(s.slug)}`,
      s.images[0],
      [s.nameEn, s.manufacturer, s.makerCode, 'vaisseau ship concept'],
      22,
    )

  for (const kind of ['armor', 'weapon'] as const)
    for (const s of gearSets(kind))
      add(
        'set',
        kind === 'armor' ? t('Set {family}', { family: s.family }) : s.family,
        [kind === 'armor' ? nb(s.items.length, 'pièce') : nb(s.items.length, 'variante'), s.manufacturer, s.rarity ? t(RARITY_GEAR[s.rarity]?.label) : null]
          .filter(Boolean)
          .join(' · '),
        `/gear/set/${s.slug}`,
        s.image,
        [s.family, s.manufacturer, kind === 'armor' ? 'armure armor set' : 'arme weapon'],
        16,
      )
  for (const g of gear()) {
    const what = g.kind === 'armor' ? (g.piece ? t(PIECE_LABEL[g.piece]) : t('Armure')) : (weaponType(g.weapon?.type ?? null) ?? t('Arme'))
    add(
      g.kind,
      gameName(g.name, g.nameFr),
      [what, g.manufacturer, g.rarity ? t(RARITY_GEAR[g.rarity]?.label) : null, g.shops.length ? t('en boutique') : g.lootable ? t('à looter') : null]
        .filter(Boolean)
        .join(' · '),
      `/gear/${g.slug}`,
      g.thumb ?? g.image,
      [
        g.name,
        g.nameFr,
        g.family,
        g.manufacturer,
        g.piece,
        g.weapon?.type,
        g.weight,
        planOf.has(`/gear/${g.slug}`) ? 'plan blueprint craft fabrication' : null,
      ],
      g.variant ? 5 : 9,
      planOf.get(`/gear/${g.slug}`),
    )
  }

  // ship parts and guns that have a page
  const PART_KIND: Record<string, string> = {
    shield: 'Bouclier',
    power: 'Générateur',
    cooler: 'Refroidisseur',
    quantum: 'Moteur quantique',
    radar: 'Radar',
    gun: 'Arme de vaisseau',
    missile: 'Missile',
  }
  for (const c of listedParts())
    add(
      'part',
      c.name,
      [
        `${t(c.stats?.ord ? ORD_LABEL[c.stats.ord] : (PART_KIND[c.type] ?? c.type))} S${c.size}`,
        c.maker,
        c.shops.length ? t('dès {price} aUEC', { price: uec(Math.min(...c.shops.map((x) => x.price))) }) : null,
      ]
        .filter(Boolean)
        .join(' · '),
      `/components/${c.slug}`,
      c.image ?? null,
      [
        c.maker,
        ...(c.aka ?? []),
        c.stats?.damage,
        'composant component',
        c.type === 'gun' ? 'canon gun arme' : null,
        c.type === 'missile' ? 'missile torpille torpedo bombe bomb arme munition' : null,
        planOf.has(`/components/${c.slug}`) ? 'plan blueprint craft fabrication' : null,
      ].filter(Boolean) as string[],
      7,
      planOf.get(`/components/${c.slug}`),
    )

  for (const b of blueprints)
    add(
      'blueprint',
      gameName(b.name, b.nameFr),
      [t(CRAFT_KIND[b.kind]), b.manufacturer, b.missionCount ? nb(b.missionCount, 'contrat') : null].filter(Boolean).join(' · '),
      `/crafting/${b.slug}`,
      b.image,
      [b.name, b.nameFr, b.manufacturer, 'plan blueprint craft fabrication'],
      8,
      itemOf(b),
    )

  const ores = mining().ores
  for (const o of ores) {
    const pic = (o.tradeRaw && commodityInfo(o.tradeRaw)?.image) || (o.tradeRefined && commodityInfo(o.tradeRefined)?.image) || null
    add(
      'ore',
      t(o.name),
      [t(RARITY_ORE[o.rarity]?.label), nb(o.spots.length, 'gisement')].filter(Boolean).join(' · '),
      `/minerals/${o.slug}`,
      pic,
      [o.nameEn, o.name, 'minerai ore minage'],
      20,
    )
  }
  for (const e of gearEntries())
    add(
      'mining',
      shortGear(e.name),
      [t(kindLabel(e)), 'manufacturer' in e.it ? e.it.manufacturer : null, e.it.price != null ? t('dès {price} aUEC', { price: uec(e.it.price) }) : null]
        .filter(Boolean)
        .join(' · '),
      `/mining/gear/${e.slug}`,
      e.it.image,
      [
        e.name,
        'minage mining',
        e.kind === 'laser'
          ? 'tete laser head'
          : e.kind === 'module'
            ? 'module'
            : e.kind === 'gadget'
              ? 'gadget'
              : e.kind === 'pod'
                ? 'cuve soute minerai ore pod sac'
                : 'outil tool',
      ],
      e.kind === 'laser' ? 14 : 11,
    )
  for (const m of materials) {
    const href = m.oreSlug ? `/minerals/${m.oreSlug}` : m.commoditySlug ? `/trade/${m.commoditySlug}` : '/crafting'
    add('material', t(m.nameFr || m.name), t('Matériau de fabrication'), href, null, [m.name, m.nameFr, 'materiau craft'], 10)
  }
  for (const c of trade().commodities) {
    const info = commodityInfo(c.slug)
    add(
      'commodity',
      t(c.name),
      [
        t(c.kind),
        c.illegal ? t('illégal') : null,
        c.sell.length
          ? t('revente : {places}', {
              places: nb(c.sell.length, 'lieu', 'lieux'),
            })
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
      `/trade/${c.slug}`,
      info?.image ?? info?.icon,
      [c.nameEn, c.name, c.code, c.kind, 'commodite commodity marchandise'],
      13,
    )
  }

  const { systems, bodies, places } = starmap()
  for (const s of systems)
    add('body', s.name, s.live ? t('Système stellaire') : t('Système à venir'), '/map', null, ['systeme system', s.live ? null : 'bientot'], s.live ? 34 : 10)
  for (const b of bodies)
    add(
      'body',
      t(b.name),
      `${t(BODY_LABEL[b.kind])} · ${b.system}`,
      `/map/${b.slug}`,
      b.image,
      [b.system, b.kind === 'moon' ? 'lune moon' : 'planete planet'],
      22,
    )
  for (const p of places)
    add(
      'place',
      t(p.name),
      [t(PLACE_KIND[p.kind]), t(p.where), p.system].filter(Boolean).join(' · '),
      `/map/${p.slug}`,
      p.kind === 'outpost' ? null : p.image,
      [p.shipShop?.name, ...p.shops, p.home ? 'residence ville home' : null, p.services.refinery ? 'raffinerie refinery' : null],
      p.kind === 'city' ? 28 : p.kind === 'station' ? 15 : 9,
    )

  const fr = namesFr()
  const wk = wikelo()
  for (const c of wk.contracts) {
    const f = wikeloFrench(c)
    add(
      'wikelo',
      t(f?.title) ?? c.name,
      `${t('Échange Wikelo')} · ${c.rewards.map((r) => gameName(r.name, item(r.id)?.nameFr ?? fr[r.name])).join(', ')}`,
      `/wikelo/${c.id}`,
      contractImage(c),
      [c.name, ...c.rewards.map((r) => r.name), ...c.orders.map((o) => o.name)],
      14,
    )
  }
  // ships, guns, parts and ores are found under their sheet, never twice
  for (const i of Object.values(wk.items).filter((x) => !itemTwin(x.name, x.nameFr, x.id)))
    add(
      'item',
      gameName(i.name, i.nameFr),
      [t('Objet Wikelo'), itemType(i.type)].filter(Boolean).join(' · '),
      `/items/${i.id}`,
      i.image,
      [i.name, i.nameFr, i.manufacturer],
      7,
    )

  for (const m of missions().missions)
    add(
      'mission',
      t(m.title),
      [t(m.typeLabel), t(m.contractor), m.retired ? t('Retiré') : null, m.systems.join(', '), m.rewardMax ? `${uec(m.rewardMin, m.rewardMax)} aUEC` : null]
        .filter(Boolean)
        .join(' · '),
      `/contracts/${m.id}`,
      null,
      [m.titleEn, m.title, m.contractor, m.typeLabel, ...m.places.slice(0, 6), ...m.blueprints.slice(0, 6)],
      6,
    )

  // a blueprint's link to its item only when that item has a line of its own
  const hrefs = new Set(out.map((e) => e[3]))
  for (const e of out) if (e[7] && !hrefs.has(e[7]) && !e[7].startsWith('/crafting/')) e.length = 7
  built.set(lang, out)
  return out
}
