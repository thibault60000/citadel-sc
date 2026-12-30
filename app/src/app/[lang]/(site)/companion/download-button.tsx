import { Icon } from '@/components/icon'
import { DownloadLink } from '@/components/companion-client'
import type { Os, Setup } from '@/lib/desktop/setup'
import { currentLang, intlLocale, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'

export const mb = (bytes: number) => `${(bytes / 1048576).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} ${t('Mo')}`

export const OS_NAME: Record<Os, string> = { windows: 'Windows', linux: 'Linux' }
export const href = (os: Os) => localePath(currentLang(), os === 'linux' ? '/companion/download?os=linux' : '/companion/download')

export function Download({ os, s, from, ghost = false }: { os: Os; s: Setup | null; from: string; ghost?: boolean }) {
  if (!s) return null
  return (
    <DownloadLink className={ghost ? 'btn btn--ghost cmp-btn' : 'btn cmp-btn'} href={href(os)} os={os} from={from}>
      <Icon name="i-download" size={18} />
      {t('Télécharger pour {os}', { os: OS_NAME[os] })}
    </DownloadLink>
  )
}
