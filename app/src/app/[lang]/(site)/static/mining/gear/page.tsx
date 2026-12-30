import Page from '@/app/[lang]/(site)/mining/gear/page'
import { initLang } from '@/i18n/server'

// /mining/gear with no filter, prerendered (src/lib/static-lists.ts)
export { generateMetadata } from '@/app/[lang]/(site)/mining/gear/page'
export const revalidate = false

export default async function Unfiltered() {
  await initLang()
  return <Page searchParams={Promise.resolve({})} />
}
