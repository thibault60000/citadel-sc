// private leak watch (data-snapshot/leaks.json), read only by the password-protected /leaks page

export interface LeakItem {
  id: string
  source: string
  url: string
  title: string
  // iso date
  date: string
  lang: 'fr' | 'en'
  // cleaned html (titles, paragraphs, lists, tables, pictures)
  html: string
  excerpt: string
  images: string[]
  tags: string[]
  // French version of an English item, written by the daily maintenance task
  fr?: { title: string; summary: string; html?: string }
}

export interface LeaksFile {
  items: LeakItem[]
}
