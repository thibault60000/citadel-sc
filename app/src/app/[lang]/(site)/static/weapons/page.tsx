import Page from '@/app/[lang]/(site)/weapons/page'
import { initLang } from '@/i18n/server'

// /weapons with no filter, prerendered (src/lib/static-lists.ts)
export { generateMetadata } from '@/app/[lang]/(site)/weapons/page'
export const revalidate = false

export default async function Unfiltered() {
  await initLang()
  return <Page searchParams={Promise.resolve({})} />
}
