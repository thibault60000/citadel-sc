// IAE pages (/events/expo/<key>), written by hand from announcements, patch notes and leaks. French here, translated
// where shown
import { msg } from '@/i18n/runtime'
import { hideImages } from '@/lib/images/registry'
import { LINEUP_IAE_2956 } from '@/lib/events/expo-lineup'
import type { IconName } from '@/components/icon'

// leak: seen in the game files or a test build; rumor: guessed from hints; removed: announced, then pulled
export type Certainty = 'official' | 'leak' | 'rumor' | 'removed'

export const CERTAINTY_LABEL: Record<Certainty, string> = {
  official: msg('Officiel'),
  leak: msg('Leak'),
  rumor: msg('Rumeur'),
  removed: msg('Retiré'),
}

export interface ExpoMaker {
  name: string
  // public/expo/<key>/
  poster: string | null
  // free rentals on the maker's day
  lineup: string[]
}

export interface ExpoSlot {
  from: string
  to: string
  // the show's numbering, "1-2"
  days: string
  kind: 'makers' | 'show' | 'finale'
  makers: ExpoMaker[]
  note: string
}

export interface ExpoShip {
  name: string
  maker: string
  status: Certainty
  text: string
}

export interface ExpoFact {
  status: Certainty
  text: string
}

// pledge store price, in dollars before taxes
export interface ExpoDeal {
  // store name (never translated), or a French label (msg)
  name: string
  price: number
  // regular price, when the show lowers it
  was?: number
  // the dearest of several versions ("Hornet Mk II", 175 to 240)
  upTo?: number
  // new money only, not store credit
  warbond?: boolean
  // else the show's 10 years of insurance
  lti?: boolean
  // when it came or stopped within the block
  since?: string
  until?: string
}

// named as in the announcement
export interface ExpoRange {
  maker: string
  ships: ExpoDeal[]
}

// matches the schedule slot with the same start; ranges come with 10 years of insurance, concepts sell that day only
export interface ExpoShopDay {
  from: string
  deals?: ExpoDeal[]
  upgrades?: ExpoDeal[]
  ranges?: ExpoRange[]
  concepts?: ExpoRange[]
  notes?: string[]
}

const d = (name: string, price: number, more: Omit<ExpoDeal, 'name' | 'price'> = {}): ExpoDeal => ({ name, price, ...more })

export interface PatchGroup {
  title: string
  icon: IconName
  items: string[]
}

export interface Expo {
  key: string
  name: string
  // matching event in events.json
  calendarName: string
  start: string
  end: string
  endTentative?: boolean
  // UTC
  freeFly: { start: string; end: string }
  place: string
  image: string
  schedule: string
  posters: string
  intro: string
  slots: ExpoSlot[]
  ships: ExpoShip[]
  // pledge store, day by day, prices before taxes
  shop: ExpoShopDay[]
  rewards: ExpoFact[]
  hall: ExpoFact[]
  lore: { year: string; text: string }[]
  patch: {
    version: string
    status: string
    // on LIVE, the page stops warning that things may move
    live?: boolean
    // env defaults to PTU
    builds: { date: string; build: string; who: string; env?: 'PTU' | 'LIVE' }[]
    groups: PatchGroup[]
  }
  tips: string[]
  faq: { q: string; a: string }[]
  sources: { label: string; url: string }[]
}

const poster = (key: string, name: string, file: string | null, lineup: string[]): ExpoMaker => ({
  name,
  poster: file ? `/expo/${key}/${file}.webp` : null,
  lineup,
})
const m = (name: string, file: string | null) => poster('iae-2956', name, file, LINEUP_IAE_2956[name] ?? [])

export const EXPOS: Expo[] = hideImages([
  {
    key: 'iae-2956',
    name: 'Intergalactic Aerospace Expo 2956',
    calendarName: 'Intergalactic Aerospace Expo',
    start: '2026-11-13',
    end: '2026-11-27',
    freeFly: { start: '2026-11-13T16:00:00Z', end: '2026-11-27T20:00:00Z' },
    place: 'New Babbage, microTech',
    image:
      'https://robertsspaceindustries.com/i/0706dece364e091aa4bfe2e9b418908c301355f9/resize(1500,643,cover,crop(1920,822,19,0,ADdPNihJzmPbNuTnFsH1DqUeqBRpXdSXVVtgJTyDDgscGKrzJuoFjResjZSni8gKiwz3TBzpnSpdHsaPKizBGzjMY))/85/iae2600-savedate-fallback-jpeg-1920x860-261106.webp',
    schedule:
      'https://robertsspaceindustries.com/i/99f7172d95b56c30cd5b947dfa151f2e7ab5053f/ADdPNihJzmPbNuTnFsH1DqUeqBRpXdSXVVtgJTyDDgscGKrzJuoFjResev8wyjgsejd3UYUeMC1Y5GVh5w9MKUXFk/iae2956-schedule-16x9-72dpi.jpg',
    posters: 'https://cavalera.news/static/media/58ccdd25920bff8bf8e6.png',
    intro: msg(
      'Le grand salon annuel des vaisseaux pose ses halls à New Babbage, sur microTech, du 13 au 27 novembre. Le jeu est gratuit pendant tout le salon : plus de 200 vaisseaux et véhicules à essayer depuis les bornes du hall, un constructeur à l’honneur tous les deux jours, et quatre nouveaux vaisseaux : le Galaxy dès le jour de RSI, puis le Liberator, le Marauder et le Hyun.',
    ),
    slots: [
      {
        from: '2026-11-13',
        to: '2026-11-14',
        days: '1-2',
        kind: 'makers',
        makers: [m('RSI', 'rsi')],
        note: msg(
          'Ouverture. Le Galaxy, en jeu depuis la 4.10.3, est mis en vente pour clore l’année RSI, et le Skylark se vend seul pour la première fois. Toute la gamme RSI est à essayer.',
        ),
      },
      {
        from: '2026-11-14',
        to: '2026-11-15',
        days: '2-3',
        kind: 'makers',
        makers: [m('Origin Jumpworks', 'origin')],
        note: msg('Le luxe d’Origin, dont le M80, finaliste du Ship Showdown.'),
      },
      {
        from: '2026-11-15',
        to: '2026-11-16',
        days: '3-4',
        kind: 'makers',
        makers: [m('Anvil Aerospace', 'anvil')],
        note: msg(
          'Les chasseurs de la Navy (Hornet Mk II, Lightning), le Carrack, et les véhicules Centurion, Ballista et Spartan. Le Liberator, en jeu depuis la 4.10.3, est lancé le 15 novembre.',
        ),
      },
      {
        from: '2026-11-16',
        to: '2026-11-17',
        days: '4-5',
        kind: 'makers',
        makers: [m('Crusader Industries', 'crusader'), m('Tumbril', 'tumbril')],
        note: msg('Les grands transports de Crusader, puis les véhicules terrestres de Tumbril.'),
      },
      {
        from: '2026-11-17',
        to: '2026-11-18',
        days: '5-6',
        kind: 'makers',
        makers: [m('Drake Interplanetary', 'drake')],
        note: msg('Corsair et Ironclad Assault, deux finalistes du Ship Showdown. Le nouveau Marauder, un chasseur moyen, est lancé le 17 novembre.'),
      },
      {
        from: '2026-11-18',
        to: '2026-11-19',
        days: '6-7',
        kind: 'makers',
        makers: [
          m('Argo Astronautics', 'argo'),
          m('Consolidated Outland', 'consolidated-outland'),
          m('Greycat Industrial', 'greycat'),
          m('Grey’s Market', null),
        ],
        note: msg(
          'Les utilitaires : minage et récupération d’Argo, vaisseaux de départ de Consolidated Outland, véhicules de Greycat (dont le MDC) et deux chasseurs de Grey’s Market, le Basher et le Shiv.',
        ),
      },
      {
        from: '2026-11-19',
        to: '2026-11-20',
        days: '7-8',
        kind: 'makers',
        makers: [m('Kruger Intergalactic', 'kruger'), m('Mirai', 'mirai'), m('MISC', 'misc')],
        note: msg('Petits chasseurs, vaisseaux de course et cargos industriels.'),
      },
      {
        from: '2026-11-20',
        to: '2026-11-21',
        days: '8-9',
        kind: 'makers',
        makers: [m('Aegis Dynamics', 'aegis')],
        note: msg('Les vaisseaux militaires d’Aegis, des chasseurs aux gros croiseurs.'),
      },
      {
        from: '2026-11-21',
        to: '2026-11-22',
        days: '9-10',
        kind: 'makers',
        makers: [m('Aopoa', 'aopoa'), m('Banu', 'banu'), m('Esperia', 'esperia'), m('Gatac', 'gatac')],
        note: msg(
          'Les vaisseaux extraterrestres et leurs répliques : Xi’an, Banu, Tevarin et même Vanduul. Chez Gatac, le Tyilui est à essayer, et le nouveau Hyun est lancé le 21 novembre.',
        ),
      },
      {
        from: '2026-11-22',
        to: '2026-11-23',
        days: '10-11',
        kind: 'show',
        makers: [],
        note: msg(
          'Best in Show : le Perseus a gagné le Ship Showdown, devant l’Ironclad Assault, le Corsair et le M80. Les quatre finalistes s’essaient ce jour-là, et leurs propriétaires reçoivent une peinture Best in Show 2956.',
        ),
      },
      {
        from: '2026-11-23',
        to: '2026-11-27',
        days: '11-15',
        kind: 'finale',
        makers: [],
        note: msg(
          'Finale : dernière chance d’essayer gratuitement tous les vaisseaux déjà ouverts, aux bornes de location du Tobin Center, sans attendre le jour du constructeur.',
        ),
      },
    ],
    ships: [
      {
        name: 'Galaxy',
        maker: 'RSI',
        status: 'official',
        text: msg(
          'Vaisseau modulaire de 110 m pour 6 personnes, en jeu depuis la 4.10.3 : un module central amovible (cargo jusqu’à 720 SCU avec le hangar, ou médical avec lits T1 à T3), un hangar arrière qui répare, ravitaille et réarme les petits vaisseaux, et trois tourelles à 2 armes S5 que le pilote peut tenir seul. En vente depuis l’ouverture du salon, 360 $ en Warbond ; le module de raffinerie viendra plus tard.',
        ),
      },
      {
        name: 'Skylark',
        maker: 'RSI',
        status: 'official',
        text: msg(
          'Le petit chasseur qui s’arrime sous le Constellation Mk V Centaurus : 3 armes S2, 10 missiles S1 et deux générateurs de bouclier. Vendu seul pour la première fois depuis le 13 novembre, avec assurance à vie en Warbond, et à essayer le jour de RSI.',
        ),
      },
      {
        name: 'Liberator',
        maker: 'Anvil Aerospace',
        status: 'official',
        text: msg(
          'Porte-vaisseaux lourd de 119 m, en jeu depuis la 4.10.3 : les véhicules montent par la rampe arrière, les vaisseaux se rangent dans le hangar intérieur ou se posent sur les plateformes, dans la coque ou sur le dos. Tout ce qui est garé à bord est réparé, réarmé et ravitaillé. En vente depuis le jour d’Anvil (15 novembre) : 525 $ en Warbond avec 10 ans d’assurance, 600 $ sinon.',
        ),
      },
      {
        name: 'Constellation Mk V Andromeda',
        maker: 'RSI',
        status: 'rumor',
        text: msg(
          'Sur un plan des halls fuité en août, mais absent de la liste officielle de RSI, qui ne cite que le Centaurus pour le Mk V. D’autres versions sont annoncées, sans date.',
        ),
      },
      {
        name: 'Marauder',
        maker: 'Drake Interplanetary',
        status: 'official',
        text: msg(
          'Nouveau chasseur moyen de Drake, présenté comme celui qui porte le plus d’armes de sa catégorie. En vente depuis le jour de Drake (17 novembre) : 135 $ en Warbond avec assurance à vie (LTI), 150 $ avec 10 ans d’assurance, et un upgrade Warbond à 135 $.',
        ),
      },
      {
        name: 'Hyun',
        maker: 'Gatac',
        status: 'official',
        text: msg(
          'Nouveau vaisseau de Gatac, qui fait à la fois du minage et de la récupération, avec les lignes organiques des Xi’an. En vente depuis le 21 novembre : 200 $ en Warbond avec assurance à vie (LTI), 220 $ avec 10 ans d’assurance, et un upgrade Warbond à 200 $.',
        ),
      },
      {
        name: 'Auxilia · MFC',
        maker: 'Anvil · Greycat',
        status: 'removed',
        text: msg(
          'Deux véhicules de fabrication prévus dans les halls, retirés fin octobre : ils attendent la fabrication de véhicules de l’Alpha 5.0. Le Centurion et le MDC prennent leur place.',
        ),
      },
      {
        name: 'Merchantman',
        maker: 'Banu',
        status: 'official',
        text: msg(
          'Toujours au stade de concept, le Merchantman est en vente le jour de Banu : 650 $ avec 10 ans d’assurance. Un grand hologramme Banu, encore éteint, trône dans le hall d’entrée, et deux artistes ont repris son développement.',
        ),
      },
    ],
    // each block matches the schedule slot with the same start
    shop: [
      {
        from: '2026-11-13',
        deals: [
          d('Galaxy', 360, { was: 400, warbond: true }),
          d('Galaxy Freighter', 425, { warbond: true }),
          d('Galaxy Hospital', 445, { warbond: true }),
          d('Galaxy Refinery', 435, { warbond: true }),
          d('Galaxy Complete', 550, { warbond: true }),
          d(msg('Module cargo du Galaxy'), 70),
          d(msg('Module médical du Galaxy'), 90),
          d(msg('Module de raffinerie du Galaxy'), 80),
          d('Skylark', 40, { warbond: true, lti: true }),
          d('Skylark', 45),
        ],
        upgrades: [d('Galaxy', 360, { was: 400 }), d('Constellation Mk V Centaurus', 275, { was: 300 }), d('Meteor', 240, { until: '2026-11-15' })],
        concepts: [{ maker: 'RSI', ships: [d('Arrastra', 575), d('Orion', 650), d('Zeus Mk II MR', 190)] }],
        notes: [
          msg('Le Galaxy et ses éditions viennent avec 10 ans d’assurance. Le module de raffinerie sera livré dans un prochain patch.'),
          msg('Le Skylark se vend seul pour la première fois.'),
        ],
      },
      {
        from: '2026-11-14',
        deals: [d('890 Jump', 890, { was: 950, warbond: true })],
        upgrades: [d('600i Touring', 410, { until: '2026-11-15' })],
        ranges: [{ maker: 'Origin Jumpworks', ships: [d('85x', 50), d('350r', 125), d('400i', 250), d('M80', 300), d('600i Explorer', 475)] }],
        concepts: [{ maker: 'Origin Jumpworks', ships: [d('G12', 60), d('G12a', 65), d('G12r', 60)] }],
        notes: [msg('La vente Warbond du 890 Jump, arrêtée le 22 novembre, est revenue le 24 novembre.')],
      },
      {
        from: '2026-11-15',
        deals: [d('Liberator', 525, { was: 600, warbond: true })],
        upgrades: [d('Liberator', 525, { was: 600 }), d('F7C-M Super Hornet Mk II', 220, { until: '2026-11-17' })],
        ranges: [
          {
            maker: 'Anvil Aerospace',
            ships: [
              d('C8X Pisces', 45),
              d('Hornet Mk II', 175, { upTo: 240 }),
              d('F8C Lightning', 300),
              d('Asgard', 350),
              d('Crucible', 350),
              d('Paladin', 350),
              d('Valkyrie', 375),
              d('Carrack', 600),
            ],
          },
        ],
        notes: [msg('Le Liberator, en jeu depuis la 4.10.3, est lancé le 15 novembre.')],
      },
      {
        from: '2026-11-16',
        deals: [d('Tumbril Complete Pack', 700, { was: 785, warbond: true })],
        upgrades: [d('C2 Hercules', 360, { was: 400, until: '2026-11-17' })],
        ranges: [
          {
            maker: 'Crusader Industries',
            ships: [
              d('Intrepid', 65),
              d('C1 Spirit', 125),
              d('A1 Spirit', 200),
              d('Ares Ion', 250),
              d('Ares Inferno', 250),
              d('Mercury Star Runner', 260),
              d('M2 Hercules', 520),
              d('A2 Hercules', 750),
            ],
          },
          { maker: 'Tumbril', ships: [d('Cyclone', 55, { upTo: 80 }), d('Storm', 90), d('Storm AA', 100), d('Nova', 120)] },
        ],
        concepts: [
          { maker: 'Crusader Industries', ships: [d('Genesis Starliner', 400), d('E1 Spirit', 150)] },
          { maker: 'Tumbril', ships: [d('Ranger CV', 35), d('Ranger RC', 35), d('Ranger TR', 40)] },
        ],
      },
      {
        from: '2026-11-17',
        deals: [d('Marauder', 135, { was: 150, warbond: true })],
        upgrades: [d('Marauder', 135, { was: 150 }), d('Cutlass Steel', 210, { was: 235, until: '2026-11-18' })],
        ranges: [
          {
            maker: 'Drake Interplanetary',
            ships: [
              d('Dragonfly Black', 40),
              d('Cutlass Black', 110),
              d('Vulture', 175),
              d('Corsair', 250),
              d('Caterpillar', 330),
              d('Ironclad', 600),
              d('Ironclad Assault', 650),
            ],
          },
        ],
        notes: [msg('Le Marauder, un nouveau chasseur moyen, est lancé le 17 novembre.')],
      },
      {
        from: '2026-11-18',
        deals: [d('Pioneer', 825, { was: 925, warbond: true }), d('Greycat Complete Pack', 275, { was: 310, warbond: true })],
        upgrades: [d('MOLE', 295, { was: 315, until: '2026-11-19' })],
        ranges: [
          { maker: 'Argo Astronautics', ships: [d('ATLS', 40), d('SRV', 165), d('RAFT', 190), d('MOLE', 315), d('MOTH', 315)] },
          { maker: 'Consolidated Outland', ships: [d('Mustang', 30, { upTo: 65 }), d('HoverQuad', 30), d('Nomad', 80)] },
          { maker: 'Greycat Industrial', ships: [d('PTV', 15), d('MDC', 50), d('MTC', 50), d('ROC-DS', 75)] },
          { maker: 'Grey’s Market', ships: [d('Basher', 110), d('Shiv', 150)] },
        ],
        notes: [msg('Le Pioneer est encore au stade de concept. Sa vente Warbond, arrêtée le 22 novembre, est revenue le 24 novembre.')],
      },
      {
        from: '2026-11-19',
        deals: [d('Kruger Complete Pack', 390, { was: 425, warbond: true })],
        upgrades: [d('Guardian', 235, { was: 250, until: '2026-11-20' })],
        ranges: [
          { maker: 'Kruger Intergalactic', ships: [d('P-52 Merlin', 25), d('L-21 Wolf', 100), d('L-22 Alpha Wolf', 120), d('S-65 Stingray', 175)] },
          { maker: 'Mirai', ships: [d('Pulse', 30), d('Fury', 55), d('Guardian', 250, { upTo: 290 })] },
          {
            maker: 'MISC',
            ships: [
              d('Starlite', 60),
              d('Reliant', 65, { upTo: 95 }),
              d('Freelancer', 110, { upTo: 175 }),
              d('Prospector', 175),
              d('Starfarer Gemini', 340),
              d('Starlancer TAC', 375),
              d('Hull C', 500),
            ],
          },
        ],
        concepts: [{ maker: 'MISC', ships: [d('Expanse', 150), d('Endeavor', 350), d('Hull D', 550), d('Odyssey', 700), d('Hull E', 750)] }],
      },
      {
        from: '2026-11-20',
        upgrades: [d('Tiburon', 710, { was: 775, until: '2026-11-21' })],
        ranges: [
          {
            maker: 'Aegis Dynamics',
            ships: [
              d('Avenger', 60, { upTo: 85 }),
              d('Gladius', 90, { upTo: 110 }),
              d('Sabre', 175, { upTo: 185 }),
              d('Retaliator', 175),
              d('Vanguard', 240, { upTo: 290 }),
              d('Eclipse', 300),
              d('Redeemer', 330),
              d('Reclaimer', 400),
              d('Hammerhead', 725),
              d('Tiburon', 775),
            ],
          },
        ],
        concepts: [{ maker: 'Aegis Dynamics', ships: [d('Vulcan', 200), d('Nautilus', 725)] }],
      },
      {
        from: '2026-11-21',
        deals: [d('Hyūn', 200, { was: 220, warbond: true })],
        upgrades: [d('Hyūn', 200, { was: 220 }), d('Talon', 105, { was: 115, until: '2026-11-22' })],
        ranges: [
          { maker: 'Aopoa', ships: [d('Nox', 45), d('Khartu-al', 175), d('San’tok.yāi', 240)] },
          { maker: 'Banu', ships: [d('Defender', 220)] },
          { maker: 'Esperia', ships: [d('Talon', 115), d('Blade', 275), d('Stinger', 315), d('Prowler', 440)] },
          { maker: 'Gatac', ships: [d('Syulen', 70), d('Railen', 400), d('Tyilui', 425)] },
        ],
        concepts: [{ maker: 'Banu', ships: [d('Merchantman', 650)] }],
        notes: [msg('Le Hyun est lancé le 21 novembre.')],
      },
      {
        from: '2026-11-22',
        deals: [d('2956 Best in Show Complete Pack', 1700, { was: 1900, warbond: true })],
        upgrades: [d('Perseus', 720, { was: 800 }), d('Ironclad Assault', 600, { was: 650 }), d('M80', 280, { was: 300 }), d('Corsair', 230, { was: 250 })],
        notes: [
          msg(
            'Les quatre finalistes en édition Best in Show 2956, avec la peinture Best in Show 2956 et la pièce du Ship Showdown. Le pack les réunit tous les quatre.',
          ),
        ],
      },
      {
        from: '2026-11-23',
        deals: [d('Heartseeker', 25, { warbond: true, since: '2026-11-24' }), d(msg('Lots d’équipement'), 20, { upTo: 30, warbond: true })],
        upgrades: [d('Nova', 110, { was: 120, until: '2026-11-24' }), d('Asgard', 315, { was: 350, since: '2026-11-24' })],
        notes: [
          msg('Le kit Heartseeker s’installe sur les F7 Hornet Mk II.'),
          msg('Onze lots d’équipement : Goldsmith, Redline, Xy’kara, Disrupt Camo, Heartthrob, Streamline, HighSec, Gideon, Runic, Shadow Gild et SteelTek.'),
        ],
      },
    ],
    rewards: [
      {
        status: 'official',
        text: msg(
          'Twitch Drops du 13 au 27 novembre, sur toute chaîne SC marquée « Drops activés » : 2 h de visionnage pour le Venture Undersuit Black/Grey, 4 h pour le Venture Black Armor Set, 6 h pour le MacFlex Backpack Orange. Lie d’abord ton compte Twitch dans les paramètres de ton compte RSI (Linked Accounts).',
        ),
      },
      {
        status: 'official',
        text: msg(
          'Peinture Best in Show 2956 et pièce du constructeur (avec sa boîte) pour le Perseus, l’Ironclad Assault, le M80 et le Corsair : il faut avoir le vaisseau sur son compte au début du Best in Show.',
        ),
      },
      { status: 'official', text: msg('Un blouson aux couleurs du Perseus, champion du Ship Showdown, pour tous les joueurs.') },
      { status: 'official', text: msg('Une armure, des peintures et des objets exclusifs de l’IAE à récupérer pendant le salon.') },
      { status: 'official', text: msg('Les peintures d’origine du Constellation Mk IV restent disponibles jusqu’à la fin de l’IAE.') },
      { status: 'leak', text: msg('La peinture Starwalker du Galaxy et l’affiche du RSI Discovery Month doivent arriver en jeu dans un prochain patch.') },
    ],
    hall: [
      {
        status: 'official',
        text: msg('Plus de 200 vaisseaux et véhicules à essayer gratuitement depuis les bornes de location du hall, selon le calendrier des constructeurs.'),
      },
      {
        status: 'official',
        text: msg(
          'Sans le jeu : crée un compte, installe le launcher, prends l’Aurora Mk II offert à tous pendant l’IAE à un terminal ASOP, puis file vers microTech.',
        ),
      },
      { status: 'official', text: msg('Des annonces et des surprises sont promises tout au long du salon.') },
      { status: 'leak', text: msg('Un guide vocal animé par une IA t’accueille : choisis un constructeur, il te le présente.') },
      { status: 'leak', text: msg('Une affiche par constructeur, sur le thème « Choose Your Adventure », décore les halls (17 affiches dans les fichiers).') },
      { status: 'official', text: msg('De nouveaux personnages animent les halls cette année, d’après le rapport mensuel d’octobre.') },
    ],
    lore: [
      { year: '2670', text: msg('Audrey Timmerman réunit quelques passionnés sur Castor pour montrer son prototype, le Poby. Le salon ne s’arrêtera plus.') },
      {
        year: '2701',
        text: msg(
          'Un accident fait 15 morts : seuls des pilotes professionnels font désormais les démonstrations, et les acrobaties passent au 999th Test Squadron.',
        ),
      },
      { year: '2712', text: msg('RSI y présente le Constellation, dont le Mk V Centaurus est l’héritier.') },
      {
        year: '2715',
        text: msg('Sous les Messer, le salon est réservé aux entreprises proches du pouvoir, avec Aegis en sponsor. Timmerman refuse et se retire.'),
      },
      { year: '2870', text: msg('Pour ses 200 ans, l’IAE ouvre des salons jumeaux dans d’autres systèmes.') },
      { year: '2913', text: msg('L’édition d’Asura, dans le système Ferron, tourne au fiasco faute d’infrastructures.') },
      { year: '2916', text: msg('Eri City, sur Severus (système Kiel), devient l’hôte permanent, à l’initiative de Joona Tzur, qui gouvernait Severus.') },
      {
        year: '2948',
        text: msg(
          'Embouteillages et pirates sur la route de Kiel : des salons satellites s’ouvrent dans Stanton. Lorville, Area18, puis New Babbage de 2950 à 2954, Orison en 2955, et retour à New Babbage en 2956.',
        ),
      },
    ],
    patch: {
      version: '4.10.3',
      status: msg(
        'En ligne depuis le 12 novembre (build 13165946), la veille de l’ouverture du salon, avec la progression conservée. Elle apporte l’IAE, les incursions vanduul, le Galaxy et le Liberator.',
      ),
      live: true,
      builds: [
        { date: '2026-10-23', build: '12999338', who: 'Evocati' },
        { date: '2026-10-28', build: '13032516', who: msg('Vague 1') },
        { date: '2026-10-30', build: '13055118', who: msg('Toutes les vagues') },
        { date: '2026-11-03', build: '13093654', who: msg('Tous les joueurs') },
        { date: '2026-11-04', build: '13107423', who: msg('Tous les joueurs') },
        { date: '2026-11-07', build: '13132336', who: msg('Toutes les vagues') },
        { date: '2026-11-09', build: '13145606', who: msg('Toutes les vagues') },
        { date: '2026-11-11', build: '13160301', who: msg('Version candidate') },
        { date: '2026-11-12', build: '13165946', who: 'LIVE', env: 'LIVE' },
      ],
      groups: [
        {
          title: msg('Incursion Vanduul'),
          icon: 'i-target',
          items: [
            msg('Nouvelle série de contrats Intersec dans Nyx contre les Vanduul et le clan Shattered Blade, loin des lieux connus, en espace profond.'),
            msg(
              'Six contrats : raid sur les stations du Shattered Blade, reprise d’un vaisseau abordé, extermination de clan par vagues, affrontement à trois, traque d’un boss sur cinq niveaux et récupération de cryocapsules.',
            ),
            msg('Les cryocapsules bleues contiennent un Vanduul mort : elles valent plus que les rouges et s’échangent chez Wikelo.'),
            msg(
              'Les niveaux élevés, pensés pour les équipages, donnent des plans : le fusil Skarnov et son chargeur, deux armures lourdes, une combinaison de vol et des armes de vaisseau.',
            ),
            msg('Plans camouflage « Raider » en récompense : Corbel, Palatino, Tailwind, Skarnov et canons M3A, M4A et M5A.'),
            msg('Armes du Mauler revues plusieurs fois pendant le PTU : il sort bien plus mortel, mais avec moins de points de vie.'),
            msg('Les vaisseaux vanduul emportent plus de munitions et les régénèrent plus vite : ils restent agressifs dans les longs combats.'),
            msg(
              'Il faut d’abord finir les contrats de contrebande de technologie vanduul de Welcome to Nyx. La réputation se partage à parts égales dans le groupe.',
            ),
          ],
        },
        {
          title: msg('Fusil LBCO Skarnov'),
          icon: 'i-target',
          items: [
            msg('Nouveau fusil d’élite à énergie de Lightning Bolt Co. : automatique ou coup par coup, 30 coups, 375 coups par minute.'),
            msg('Chaque tir laisse une décharge qui saute sur les cibles proches, jusqu’à 7,5 m.'),
            msg('Il chauffe plus vite dans les lieux chauds et plus lentement dans le froid. Il pèse 2,9 kg après allègement.'),
          ],
        },
        {
          title: msg('Récupération (salvage)'),
          icon: 'i-recycle',
          items: [
            msg('Champs de fracture et de désintégration plus larges, qui demandent moins de précision.'),
            msg(
              'Réserves agrandies : Reclaimer de 240 à 448 SCU, Moth de 64 à 240 SCU, Vulture de 13 à 16 SCU, Fortune de 13 à 14 SCU, Salvation de 6 à 8 SCU.',
            ),
            msg('Portée avant du Reclaimer de 50 à 200 m, du Moth de 50 à 80 m, du Vulture de 20 à 70 m.'),
          ],
        },
        {
          title: msg('Vaisseaux'),
          icon: 'i-ship',
          items: [
            msg(
              'Nouveaux vaisseaux en jeu : le RSI Galaxy, avec ses modules cargo (jusqu’à 720 SCU) et médical (lits T1 à T3), et l’Anvil Liberator, porte-vaisseaux lourd qui répare, réarme et ravitaille ce qu’il emporte.',
            ),
            msg('Centaurus : moins de blindage, mais une coque de 25 740 à 30 740 points de vie, et un réservoir de 46,8 à 32 SCU.'),
            msg(
              'Polaris mieux blindé. Soutes à bombes S3 et S10 ajoutées au Starlifter ; râteliers de bombes S1 et S3 en vente au showroom Crusader d’Orison.',
            ),
            msg('Radars en taille 3 pour le Carrack, le Perseus, le Starlancer, le Starlancer TAC, le Hammerhead et le Tiburon.'),
            msg('Torpilles S5 et S7 : distance minimale d’armement portée à 700 m.'),
            msg('Modules du Retaliator à 200 SCU chacun, modules de l’Apollo à 180 SCU.'),
            msg(
              'Achetables en aUEC pour la première fois : Tiburon et Starlite (New Deal, Lorville), Ironclad, Pitbull et Starlite (Teach’s, Levski), Ironclad Assault, Pitbull et Basher (Rundown Station, Pyro), M80 et Tyilui (Astro Armada, Area18).',
            ),
            msg('Le Prowler Utility ouvre ses portes de soute sans baisser la rampe, et les hologrammes du HUD prennent la couleur du constructeur.'),
            msg('L’assurance rend aussi les véhicules terrestres et les exosquelettes.'),
          ],
        },
        {
          title: msg('Jeu et confort'),
          icon: 'i-wrench',
          items: [
            msg('Le multi-outil arrive avec son rayon tracteur monté.'),
            msg('Les primes à haut risque donnent 4 000 points de réputation au lieu de 2 000.'),
            msg('Journal rangé par joueur, inventaires triés par ordre alphabétique, nouvelles coiffures et barbes.'),
            msg('Le cache des shaders Vulkan n’est plus limité à 4 Go : moins de recompilations au lancement.'),
          ],
        },
        {
          title: msg('Dans les fichiers'),
          icon: 'i-search',
          items: [
            msg('Le missile Raptor IV revient.'),
            msg('Le Vanduul Hunter, une corvette de 420 m pour 35 membres d’équipage, très armée.'),
            msg(
              'Les récompenses de Luminalia 2956 : armes « Piconalia » avec Pico le pingouin, couteau banu Kamba, et peintures pour le Hurricane, le Raft, le Defender et l’Aurora Mk II.',
            ),
          ],
        },
      ],
    },
    tips: [
      msg('Tous les vaisseaux sont exposés dès le premier jour : seule la location gratuite suit le calendrier des constructeurs.'),
      msg('Tu vises un vaisseau précis ? Note le jour de son constructeur, ou attends la finale du 23 au 27 novembre, où tout se loue.'),
      msg('Pour le Best in Show, garde ton Perseus, Ironclad Assault, M80 ou Corsair sur ton compte le 22 novembre.'),
      msg('Pas de vaisseau pour rejoindre New Babbage ? L’Aurora Mk II est offert à tous pendant tout le salon, à un terminal ASOP.'),
      msg('Les jours d’ouverture et de finale, les serveurs sont chargés : un essai court vaut mieux qu’un long trajet.'),
      msg('Les informations marquées Leak ou Rumeur viennent des fichiers ou des tests : elles peuvent changer jusqu’au dernier moment.'),
    ],
    faq: [
      {
        q: msg('Faut-il payer pour jouer pendant l’IAE ?'),
        a: msg(
          'Non : le jeu est gratuit du 13 novembre, 16 h UTC (17 h à Paris), au 27 novembre, 20 h UTC (21 h à Paris). Crée un compte, installe le launcher, prends l’Aurora Mk II offert à tous à un terminal ASOP et rejoins New Babbage : les vaisseaux se louent aux bornes du hall.',
        ),
      },
      {
        q: msg('Quand essayer un vaisseau précis ?'),
        a: msg('Le jour de son constructeur (voir le calendrier), ou pendant la finale du 23 au 27 novembre, où tous les vaisseaux du salon sont ouverts.'),
      },
      {
        q: msg('Les vaisseaux essayés restent-ils sur mon compte ?'),
        a: msg('Non : ce sont des locations gratuites et temporaires. Pour garder un vaisseau, il faut l’acheter en jeu avec des aUEC.'),
      },
      {
        q: msg('Le Galaxy sera-t-il pilotable dès l’ouverture ?'),
        a: msg('Oui : le Galaxy est en jeu depuis la 4.10.3 (12 novembre) et se loue le jour de RSI, les 13 et 14 novembre, avec le reste de la gamme RSI.'),
      },
      {
        q: msg('Combien coûte le Galaxy ?'),
        a: msg(
          '400 $ hors taxes avec 10 ans d’assurance, ou 360 $ en Warbond (payé en argent neuf, pas en crédit de boutique). Les éditions avec modules vont de 425 $ à 550 $ en Warbond, et chaque module se vend aussi seul, de 70 $ à 90 $.',
        ),
      },
      {
        q: msg('Quel lien entre la 4.10.3 et l’IAE ?'),
        a: msg(
          'La 4.10.3 est le patch qui porte le salon : halls, vaisseaux exposés et récompenses, testés sur le PTU depuis fin octobre. Elle est en ligne depuis le 12 novembre, avec le Galaxy et le Liberator.',
        ),
      },
    ],
    sources: [
      { label: msg('Page officielle de l’IAE 2956 (RSI)'), url: 'https://robertsspaceindustries.com/en/iae2956' },
      { label: msg('Galaxy dans la boutique RSI'), url: 'https://robertsspaceindustries.com/en/pledge/Standalone-Ships/Galaxy-10-Year-Warbond' },
      { label: msg('Liberator dans la boutique RSI'), url: 'https://robertsspaceindustries.com/en/pledge/Standalone-Ships/Liberator-10-Year-Warbond' },
      { label: msg('Twitch Drops : IAE 2956 (RSI)'), url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21434-Twitch-Drops-IAE-2956' },
      {
        label: msg('Free Fly et calendrier des constructeurs (RSI)'),
        url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21386-Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule',
      },
      {
        label: msg('Behind the Ships : RSI Galaxy (RSI)'),
        url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21447-Star-Citizen-Behind-The-Ships-RSI-Galaxy',
      },
      {
        label: msg('Annonce officielle et calendrier des constructeurs'),
        url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21389-Countdown-To-IAE-2956',
      },
      {
        label: msg('Annonce de l’IAE sur Spectrum'),
        url: 'https://robertsspaceindustries.com/spectrum/community/SC/forum/1/thread/intergalactic-aerospace-expo-2956-save-the-date',
      },
      { label: msg('Notes de la 4.10.3 (RSI)'), url: 'https://robertsspaceindustries.com/en/comm-link/Patch-Notes/21429-Star-Citizen-Alpha-4103' },
      {
        label: msg('Notes du PTU 4.10.3'),
        url: 'https://robertsspaceindustries.com/spectrum/community/SC/forum/190048/thread/all-backers-star-citizen-alpha-4-10-3-ptu-patch-no',
      },
      { label: msg('Histoire de l’IAE (starcitizen.tools)'), url: 'https://starcitizen.tools/Intergalactic_Aerospace_Expo' },
      { label: msg('Affiches des constructeurs (Cavalera)'), url: 'https://cavalera.news/editions/2026-11-07' },
    ],
  },
] satisfies Expo[])

export function expos(): Expo[] {
  return EXPOS
}

export function expo(key: string): Expo | undefined {
  return EXPOS.find((e) => e.key === key)
}

export function expoFor(name: string): Expo | undefined {
  return EXPOS.find((e) => e.calendarName === name || e.name === name)
}
