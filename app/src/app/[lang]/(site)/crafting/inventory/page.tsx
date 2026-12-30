import { permanentRedirect } from 'next/navigation'
import { initLang } from '@/i18n/server'
import { currentLang } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'

// « Mes plans » is now a tab of /crafting
export default async function BlueprintInventoryRoute() {
  await initLang()
  permanentRedirect(localePath(currentLang(), '/crafting?plans=mine'))
}
