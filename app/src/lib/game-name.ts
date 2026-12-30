import { currentLang } from '@/i18n/runtime'

// game names are never translated; French pages use the site's French name, other languages the game's own
export const gameName = (name: string, nameFr?: string | null): string => (currentLang() === 'fr' && nameFr ? nameFr : name)

// the game's own name under the French one, on French pages where they differ
export const otherName = (name: string, nameFr?: string | null): string | null => (currentLang() === 'fr' && nameFr && nameFr !== name ? name : null)
