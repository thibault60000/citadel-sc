import { shipUrlSlug } from '../../ships/url'
import { IMG } from './images'
import type { PlayGuide } from './types'

export const refueling: PlayGuide = {
  slug: 'refueling',
  kind: 'activite',
  title: 'Ravitaillement en carburant',
  kicker: 'Faire le plein, ou vendre le sien',
  summary:
    'Hydrogène pour les propulseurs, carburant quantique pour les sauts : comment faire le plein, appeler un ravitailleur quand on est à sec, et en faire un métier avec un Starfarer.',
  cover: IMG.refuelGemini,
  system: 'Stanton · Pyro · Nyx',
  facts: [
    { label: 'Plein en station', value: 'App Vehicle Maintenance' },
    {
      label: 'À sec en vol',
      value: 'Balise « Refueling Service »',
      tone: 'amber',
    },
    {
      label: 'Vaisseaux ravitailleurs',
      value: 'Starfarer, Gemini, Starlite',
      tone: 'violet',
    },
    { label: 'Contrats', value: 'United Wayfarers Club', tone: 'green' },
  ],
  gear: [
    'Pour faire le plein : rien, juste l’app de services du vaisseau en station',
    'Pour ravitailler : un Starfarer (72 SCU en 6 pods), un Starfarer Gemini (plus solide) ou un Starlite (2 pods de 12 SCU)',
    'Des pods de carburant : Nemec (16 SCU, le plus rapide), Rumford (12 SCU), GSX-EX (16,8 SCU mais lent)',
    'Une buse rapide : Bendix et Ezra sont les meilleures, à gagner par les contrats UWC',
  ],
  steps: [
    {
      title: 'Les deux carburants',
      text: [
        'L’hydrogène fait tourner les propulseurs : sans lui, plus de manœuvre.',
        'Le carburant quantique alimente les sauts : sans lui, plus de voyage entre planètes.',
        'En station, ouvre l’app de services du vaisseau dans le mobiGlas (Vehicle Maintenance Services) : plein automatique ou quantité choisie.',
      ],
      image: IMG.starfarer,
    },
    {
      title: 'En panne sèche : appeler un ravitailleur',
      text: [
        'mobiGlas > Contracts Manager > Balises : crée une balise « Refueling Service ». Un PNJ (souvent un Starfarer) ou un joueur vient à toi.',
        'Cible le ravitailleur (T), puis Alt droit + N pour demander l’amarrage (maintenir pour l’amarrage auto).',
        'Choisis la quantité, paie, puis Alt droit + N pour te détacher.',
      ],
      image: IMG.refuelShip,
      tip: 'Dans Pyro, méfie-toi des fausses balises : approche lentement, scanne, garde tes boucliers.',
    },
    {
      title: 'Devenir ravitailleur : préparer les pods',
      text: [
        'En station, remplis les pods en mode manuel. Un pod ne contient qu’un seul type de carburant.',
        'Les prix de l’hydrogène et du carburant quantique changent selon les stations : compare-les sur la page Commerce avant de remplir.',
        'La plupart des contrats consomment surtout de l’hydrogène : garde un seul pod de quantique.',
      ],
      image: IMG.starfarerBridge,
    },
    {
      title: 'Faire le transfert',
      text: [
        'Sur place, va à la console derrière le siège pilote et déploie la perche (M).',
        'Accepte l’amarrage du client (ou demande-le si c’est un PNJ).',
        'Fixe ton prix (le prix automatique ajoute 10 % à ton coût d’achat), choisis le débit dans « Pod Management », puis ouvre la buse.',
        'Ferme la buse à la fin. Un débit trop fort fait déborder : buse abîmée et carburant perdu.',
      ],
      image: IMG.starlite,
    },
    {
      title: 'Monter chez United Wayfarers Club',
      text: [
        '« UWC’s Hiring Refuelers » pour débuter (rang Neutre), puis « Refuel Request » (Prestataire Junior), « Urgent Convoy Refuel » (Senior), « Critical Refuel Request » et « Critical Fleet Refuel » (Principal), « Urgent Capital Fleet Refuel » (Élite).',
        'Le client paie le carburant au SCU, l’UWC ajoute une prime : de quelques milliers à 400 000 aUEC pour les flottes.',
        'Chaque contrat rapporte 200 points de réputation ; les contrats donnent aussi des plans de buses plus rapides.',
      ],
    },
  ],
  rewards: [
    'Prime UWC plus la marge sur le carburant vendu',
    'Plans de buses de ravitaillement (Bendix, Ezra…)',
    'Un service qui manque toujours aux autres joueurs',
  ],
  tips: [
    'Le quantique rapporte environ cinq fois plus par pod que l’hydrogène, mais les clients en demandent peu.',
    'Monte le débit progressivement : le débordement coûte cher.',
    'Fais-toi escorter dans Pyro et Nyx : un ravitailleur immobile est une cible.',
  ],
  dangers: ['Fausses balises de détresse', 'Pas d’armistice hors des stations de Pyro et Nyx', 'Débordement de la buse'],
  gallery: [
    {
      src: IMG.refuelGemini,
      caption: 'Starfarer Gemini ravitaillant un Gladius',
    },
    { src: IMG.starlite, caption: 'Starlite ravitaillant un Hornet' },
    { src: IMG.refuelShip, caption: 'Transfert entre vaisseaux' },
  ],
  contracts: /refuel/i,
  links: [
    { href: `/ships/${shipUrlSlug('misc-starfarer')}`, label: 'Fiche du Starfarer' },
    { href: '/trade/hydrogen-fuel', label: 'Prix de l’hydrogène' },
    { href: '/trade/quantum-fuel', label: 'Prix du carburant quantique' },
  ],
}
