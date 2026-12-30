import Page from '@/app/[lang]/(site)/routes/page'
import { initLang } from '@/i18n/server'

// /routes with no filter, prerendered (src/lib/static-lists.ts)
export { generateMetadata } from '@/app/[lang]/(site)/routes/page'
export const revalidate = false

export default async function Unfiltered() {
  await initLang()
  return <Page searchParams={Promise.resolve({})} />
}
