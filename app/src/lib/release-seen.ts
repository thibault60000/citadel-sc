// the patch-notes release this browser has read (components/whats-new.tsx). Before the first paint, WN_BOOT marks
// <html> when it is the latest, so the CSS hides the « new » marks at once and nothing moves on hydration
export const SEEN_RELEASE = 'lc-seen-release'
export const wnBoot = (id: string) =>
  `try{if(localStorage.getItem('${SEEN_RELEASE}')===${JSON.stringify(JSON.stringify(id))})document.documentElement.dataset.wnRead='1'}catch(e){}`
