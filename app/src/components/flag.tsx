import type { Lang } from '@/i18n/config'

// drawn because emoji flags show as two letters on Windows; 3:2, rounded by the container
const FLAGS: Record<Lang, React.ReactNode> = {
  fr: (
    <>
      <rect width="1" height="2" fill="#0055a4" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ef4135" />
    </>
  ),
  en: (
    <>
      <rect width="3" height="2" fill="#012169" />
      <path d="M0 0 3 2M3 0 0 2" stroke="#fff" strokeWidth=".4" />
      <path d="M0 0 3 2M3 0 0 2" stroke="#c8102e" strokeWidth=".14" />
      <path d="M1.5 0v2M0 1h3" stroke="#fff" strokeWidth=".6" />
      <path d="M1.5 0v2M0 1h3" stroke="#c8102e" strokeWidth=".34" />
    </>
  ),
  de: (
    <>
      <rect width="3" height=".67" fill="#000" />
      <rect y=".66" width="3" height=".68" fill="#dd0000" />
      <rect y="1.33" width="3" height=".67" fill="#ffce00" />
    </>
  ),
  es: (
    <>
      <rect width="3" height="2" fill="#aa151b" />
      <rect y=".5" width="3" height="1" fill="#f1bf00" />
    </>
  ),
  it: (
    <>
      <rect width="1" height="2" fill="#009246" />
      <rect x="1" width="1" height="2" fill="#fff" />
      <rect x="2" width="1" height="2" fill="#ce2b37" />
    </>
  ),
}

export function Flag({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 3 2" preserveAspectRatio="none" aria-hidden="true">
      {FLAGS[lang]}
    </svg>
  )
}
