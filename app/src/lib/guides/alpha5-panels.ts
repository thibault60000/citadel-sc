import type { A5Point } from './alpha5-content'

// "new in 5.0" panels of the other pages, with the same sources as the guide
export type UpcomingSpot = 'contracts' | 'reputations' | 'wikelo' | 'weapons' | 'minerals' | 'map'

export const UPCOMING: Record<UpcomingSpot, { title: string; points: A5Point[]; anchor: string }> = {
  contracts: {
    title: 'Nouveau en 5.0 : les tableaux de contrats',
    anchor: 'guilds',
    points: [
      {
        text: 'Sur Nyx I, les contrats se prennent aussi sur des tableaux : Guild Contracts (crédits et réputation) ou Personal Contracts (crédits seulement).',
        proof: 'official',
      },
      { text: 'Chaque contrat a une portée : Local, Regional, Global ou Intra-System. L’offre dépend des lieux voisins.', proof: 'official' },
      { text: 'Plus de 300 contrats annoncés pour Nyx I, dont des missions de maintenance à pied et des primes sur les lieux générés.', proof: 'official' },
    ],
  },
  reputations: {
    title: 'Nouveau en 5.0 : la réputation de guilde',
    anchor: 'guilds',
    points: [
      {
        text: 'Chaque Guild Hall de Nyx I a les tableaux de Mercenary Guild, Interstellar Transport Guild, United Resource Workers et Academy of Science.',
        proof: 'datamine',
      },
      { text: 'Pour certains contrats, la réputation de guilde s’ajoute à celle de la faction qui t’emploie.', proof: 'official' },
      {
        text: 'Rangs et récompenses pour Covalex, Hockrow, Ling, Cornerstone, Northrock, Eckhart, Rayari, Adagio et FTL ; carrières débloquées dans l’ordre.',
        proof: 'official',
      },
      { text: 'Les rangs demandent bien moins de points qu’en 4.10 : 21 150 au lieu de 95 250 pour Elite Contractor.', proof: 'datamine' },
    ],
  },
  wikelo: {
    title: 'Nouveaux échanges Wikelo de la 5.0',
    anchor: 'wikelo',
    points: [
      {
        text: 'Nouveaux vaisseaux à échanger en versions spéciales : Pitbull, Ironclad, Ironclad Assault, Tiburon et Starlite.',
        proof: 'official',
      },
      {
        text: 'Six nouveaux métamatériaux, fabriqués notamment avec du Savrilium, du Widow, de la Pouchweed, de la Carinite pure et des crocs d’Apex Valakkar.',
        proof: 'datamine',
      },
      { text: 'Refonte du butin : des récompenses autrefois réservées à Wikelo rejoignent le butin du verse.', proof: 'official' },
    ],
  },
  weapons: {
    title: 'Nouvelles armes de la 5.0',
    anchor: 'combat',
    points: [
      { text: 'Kastak Arms Hellion (pistolet) et Verdict (mitrailleuse légère), avec plusieurs variantes.', proof: 'official' },
      { text: 'Nouvelles variantes du DMR ASD Model-K2 et refonte du butin (Loot Refresh).', proof: 'official' },
      { text: 'Inventaire : le volume d’un objet dépend de sa catégorie, les chargeurs sont rangés par type d’arme.', proof: 'official' },
    ],
  },
  minerals: {
    title: 'Ce qui change pour le minage en 5.0',
    anchor: 'fauna',
    points: [
      { text: 'Nouvelles roches à miner sur Nyx I, et des sites d’extraction parmi ses lieux générés.', proof: 'official' },
      { text: 'Le Sand Apex Valakkar laisse à sa mort des roches de Carinite pure à extraire directement.', proof: 'datamine' },
      { text: 'Interface de minage : résistance et instabilité affichées avant même d’allumer le laser.', proof: 'datamine' },
    ],
  },
  map: {
    title: 'Nyx I, transformée par la 5.0',
    anchor: 'nyx',
    points: [
      { text: 'Nyx I devient une planète Genesis : huit biomes, près de 2 000 lieux générés, halls de guilde et terraformeurs géants.', proof: 'official' },
      { text: 'Son point de Lagrange est déplacé pour mieux l’éclairer depuis Delta Station.', proof: 'official' },
      { text: 'Nyx II et Nyx III suivront en Alpha 5.1.', proof: 'official' },
    ],
  },
}
