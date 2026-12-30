import type { IconName } from '@/components/icon'
import { msg } from '@/i18n/runtime'
import type { AccentId, BgId, FormatId, GroupId, LabelId, LabelSize, ScaleId, SortId } from '@/lib/armada/model'
import type { ViewId } from '@/lib/fleet/media'

export const VIEW_LABEL: Record<ViewId, string> = {
  angled: msg('Trois-quarts avant'),
  angledRear: msg('Trois-quarts arrière'),
  top: msg('Dessus'),
  bottom: msg('Dessous'),
  side: msg('Profil gauche'),
  starboard: msg('Profil droit'),
  front: msg('Face'),
  rear: msg('Arrière'),
}
// short versions, under the angle picker's thumbnails
export const VIEW_SHORT: Record<ViewId, string> = {
  angled: msg('3/4 avant'),
  angledRear: msg('3/4 arrière'),
  top: msg('Dessus'),
  bottom: msg('Dessous'),
  side: msg('Gauche'),
  starboard: msg('Droite'),
  front: msg('Face'),
  rear: msg('Arrière'),
}
export const FORMAT_HINT: Record<FormatId, string> = {
  wide: msg('X, Discord, YouTube'),
  square: msg('Instagram, Reddit'),
  portrait: msg('Instagram'),
  story: msg('Stories, TikTok'),
  banner: msg('Bannière de profil'),
  ultra: msg('Fond d’écran large'),
}
export const BG_LABEL: Record<BgId, string> = {
  nebula: msg('Nébuleuse'),
  void: msg('Espace profond'),
  jump: msg('Point de saut'),
  hangar: msg('Hangar'),
  blueprint: msg('Plan technique'),
  carbon: msg('Carbone'),
  clear: msg('Transparent'),
}
export const SORT_LABEL: Record<SortId, string> = {
  size: msg('Les plus grands d’abord'),
  sizeAsc: msg('Les plus petits d’abord'),
  name: msg('Nom'),
  maker: msg('Constructeur'),
  role: msg('Rôle'),
}
export const GROUP_LABEL: Record<GroupId, string> = {
  none: msg('Aucun'),
  maker: msg('Constructeur'),
  role: msg('Rôle'),
  size: msg('Taille'),
  custom: msg('Mes groupes'),
}
export const SCALE_LABEL: Record<ScaleId, string> = { true: msg('Réelle'), soft: msg('Adoucie'), equal: msg('Égale') }
export const SCALE_HINT: Record<ScaleId, string> = {
  true: msg('Un mètre fait la même taille pour tous les vaisseaux.'),
  soft: msg('Les petits vaisseaux sont grossis pour rester lisibles à côté des géants.'),
  equal: msg('Tous les vaisseaux à la même taille, comme un trombinoscope.'),
}
export const LABELS_LABEL: Record<LabelId, string> = { full: msg('Complètes'), name: msg('Nom seul'), none: msg('Aucune') }
export const SIZE_LABEL: Record<LabelSize, string> = { s: msg('Petit'), m: msg('Moyen'), l: msg('Grand') }

export const SORT_ICON: Record<SortId, IconName> = { size: 'i-arrow-down', sizeAsc: 'i-arrow-up', name: 'i-news', maker: 'i-wrench', role: 'i-target' }
export const GROUP_ICON: Record<GroupId, IconName> = { none: 'i-grid', maker: 'i-wrench', role: 'i-target', size: 'i-ship', custom: 'i-bookmark' }

export const BG_FAMILIES: { label: string; ids: BgId[] }[] = [
  { label: msg('Espace'), ids: ['nebula', 'void', 'jump'] },
  { label: msg('Studio'), ids: ['hangar', 'blueprint', 'carbon', 'clear'] },
]
export const ACCENT_LABEL: Record<AccentId, string> = {
  cyan: msg('Cyan'),
  amber: msg('Ambre'),
  green: msg('Vert'),
  violet: msg('Violet'),
  red: msg('Rouge'),
  white: msg('Blanc'),
}
