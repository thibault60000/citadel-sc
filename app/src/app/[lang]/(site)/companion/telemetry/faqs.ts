import { msg } from '@/i18n/runtime'

// shown at the end and sent to search engines as is
export const FAQS: [string, string][] = [
  [
    msg('Est-ce que ça touche au jeu ?'),
    msg(
      'Non. L’app ne s’accroche pas au processus du jeu et ne lit pas sa mémoire : elle écoute un service que le jeu ouvre lui-même sur ton PC, quand son réglage le demande. C’est un outil de fans, sans garantie officielle : le studio peut changer ou fermer ce service à tout moment.',
    ),
  ],
  [
    msg('Est-ce que ça coûte des images par seconde ?'),
    msg(
      'Le service fait partie du jeu ; l’app ne fait que lire. Si tu veux que rien ne s’affiche par-dessus le jeu, dis non à l’overlay et garde tes widgets sur un écran en plus.',
    ),
  ],
  [
    msg('Mes données partent-elles quelque part ?'),
    msg('Non. Tout reste sur ton PC. Le site ne reçoit rien de la télémétrie, et l’app ne demande aucun compte.'),
  ],
  [
    msg('La télémétrie est-elle officielle ?'),
    msg(
      'Oui : le jeu l’allume dans ses options (FOIP) et le studio publie sa documentation. Données et actions peuvent évoluer à chaque patch ; l’app le vérifie à chaque lancement.',
    ),
  ],
  [
    msg('Pourquoi ma manette des gaz ne bouge-t-elle pas avec la mienne ?'),
    msg(
      'Le jeu n’envoie pas la position de tes manettes. La manette des gaz de l’app montre ta vitesse rapportée au maximum du mode : elle suit le vaisseau, pas ta main.',
    ),
  ],
  [
    msg('Ça marche sur Steam Deck, Linux, Mac ?'),
    msg('Linux oui, en AppImage (Bazzite, SteamOS en mode Bureau, Fedora…), avec le jeu dans un préfixe Wine. Pas de version Mac.'),
  ],
  [
    msg('Peut-on utiliser un Raspberry Pi (Linux ARM64) comme écran MFD dédié ?'),
    msg(
      'Oui, sans même installer l’app sur le Raspberry Pi : lance Citadelle MFD sur ton PC de jeu, active l’écran réseau (Téléphone / Tablette) et ouvre simplement l’adresse locale dans Chromium en plein écran (mode kiosque) sur le Raspberry Pi. Le rendu se fait côté Raspberry Pi, sans charger le PC de jeu. Une AppImage Linux ARM64 native n’est pas encore packagée.',
    ),
  ],
  [msg('Je peux régler le port ?'), msg('Celui du jeu se règle dans son user.cfg (2942 par défaut) ; l’app le lit tout seul dans Game.log.')],
  [
    msg('À quoi sert la passphrase ?'),
    msg(
      'Le jeu ne répond qu’aux apps qui la connaissent. Copie-la dans ses options (FOIP, Game Telemetry Passphrase) et colle-la dans Citadelle, qui la garde sur ton PC et ne l’envoie qu’au jeu. En la régénérant, tu déconnectes toutes les apps d’un coup.',
    ),
  ],
  [
    msg('Local Only ou External ?'),
    msg(
      'Local Only, sauf si l’app tourne sur un autre PC que le jeu (Réglages › Jeu sur un autre PC). External laisse tout ton réseau lire le jeu et déclencher ses actions, pour qui a la passphrase.',
    ),
  ],
  [
    msg('L’app peut-elle tirer ou piloter à ma place ?'),
    msg(
      'Non. Le jeu n’accepte qu’une liste fermée d’actions (systèmes, portes, réglages, minage, recyclage, scan…), sans tir ni pilotage, et refuse encore les axes. L’app n’envoie rien sans ton clic.',
    ),
  ],
]
