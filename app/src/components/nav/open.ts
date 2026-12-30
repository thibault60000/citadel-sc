// opens the pages from anywhere: a category, or every page without one (side-nav.tsx and phone-nav.tsx listen)
export const OPEN_PAGES = 'open-apps'
export const openPages = (sector?: string) => window.dispatchEvent(new CustomEvent(OPEN_PAGES, { detail: { sector } }))
