// spoiler-free share text for Écho and Fragment (a row of squares, then the link)
export function stepShareText({
  title,
  number,
  tries,
  won,
  url,
  steps,
  mark,
}: {
  title: string
  number: number | null
  tries: number
  won: boolean
  url: string
  steps: number
  mark: string
}): string {
  const used = Math.min(tries, steps)
  const squares = Array.from({ length: steps }, (_, i) => (i < used - (won ? 1 : 0) ? '🟥' : i === used - 1 && won ? '🟩' : '⬛')).join('')
  const extra = tries > steps ? ` +${tries - steps}` : ''
  return `${title}${number ? ` #${number}` : ''} · ${won ? tries : 'X'} ${mark}\n${squares}${extra}\n${url}`
}

// the day's number in the URL keeps chat apps from showing a stale preview
export function shareUrl(path: string, params: Record<string, string | number | null | undefined> = {}): string {
  if (typeof window === 'undefined') return ''
  const query = Object.entries(params)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${v}`)
    .join('&')
  return `${window.location.origin}${path}${query ? `?${query}` : ''}`
}
