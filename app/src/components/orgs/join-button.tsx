'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useHref, useT } from '@/i18n/client'
import { ErrorLine, ERRORS, postJson } from './org-ui'

export function JoinButton({ code }: { code: string }) {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="org-actions">
      <button
        type="button"
        className="btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          const out = await postJson('/api/orgs/join', { code })
          setBusy(false)
          if (typeof out.error === 'string') setError(t(ERRORS[out.error] ?? ERRORS.unavailable))
          else router.push(href(`/orgs/${out.slug}`))
        }}
      >
        {t('Rejoindre l’organisation')}
      </button>
      <ErrorLine error={error} />
    </div>
  )
}
