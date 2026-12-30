import Page from '@/app/[lang]/(site)/ships/page'
import { initLang } from '@/i18n/server'

// /ships with no filter, prerendered (src/lib/static-lists.ts)
export { generateMetadata } from '@/app/[lang]/(site)/ships/page'
export const revalidate = false

export default async function Unfiltered() {
  await initLang()
  return <Page searchParams={Promise.resolve({})} />
}
