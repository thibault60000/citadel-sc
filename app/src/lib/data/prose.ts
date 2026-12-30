import { t } from '@/i18n/runtime'
import { snapshot } from './snapshot'

// our own wording of every description (never the source text), keyed "ship:slug", "ore:slug"… The french text is the
// translation key (src/i18n); data loaders use proseFr since what they keep is shared by every language
export function proseFr(key: string): string | null {
  return snapshot<Record<string, string>>('prose.json', {})[key] ?? null
}
export function prose(key: string): string | null {
  return t(proseFr(key))
}
