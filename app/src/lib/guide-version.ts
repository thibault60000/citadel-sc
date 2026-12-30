// the site tour shows once per version; raising it (only when asked) shows it again to every visitor
const GUIDE_VERSION = 4

const guideSeenKey = `lc-guide-v${GUIDE_VERSION}`

// keys older versions left in the browser (older guide marks, the removed page tours and reading mode), cleared once
export function dropOldGuideKeys() {
  try {
    for (const k of Object.keys(localStorage))
      if ((/^lc-guide-v\d+$/.test(k) && k !== guideSeenKey) || /^lc-tour-/.test(k) || k === 'lc-tours-auto' || k === 'lc-mode') localStorage.removeItem(k)
  } catch {
    // no storage, nothing to clear
  }
}
