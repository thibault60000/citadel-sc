import type { ReactNode } from 'react'
import { initLang } from '@/i18n/server'

import '@/styles/companion.css'
import '@/styles/companion-home.css'
import '@/styles/mfd-landing.css'

export default async function MfdLayout({ children }: { children: ReactNode }) {
  await initLang()
  return (
    <div className="mfd-shell" data-mfd-root="1">
      {children}
    </div>
  )
}
