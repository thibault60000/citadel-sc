// notifications go through the service worker when there is one, so they show with the tab in the background.
// sound and notification can each be turned off, the choice kept in this browser
import { localStore } from '../local-store'
import { localePath } from '@/i18n/config'
import { currentLang } from '@/i18n/runtime'

interface AlertPrefs {
  sound: boolean
  notify: boolean
  // seconds before a countdown ends to say it is nearly ready (0: only at the end)
  early: number
}
export const EARLY = [0, 60, 120, 300, 600]
export const alertPrefs = localStore<AlertPrefs>('lc-timer-alerts', { sound: true, notify: true, early: 0 }, (v) => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<AlertPrefs>
  return { sound: o.sound !== false, notify: o.notify !== false, early: EARLY.includes(Number(o.early)) ? Number(o.early) : 0 }
})

export const canNotify = () => typeof window !== 'undefined' && 'Notification' in window
export const notifyState = () => (canNotify() ? Notification.permission : 'denied')

export async function askNotify() {
  if (!canNotify()) return 'denied'
  if (Notification.permission !== 'default') return Notification.permission
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

let audio: AudioContext | null = null
// three rising notes, quiet
export function chime() {
  try {
    audio ??= new AudioContext()
    const t = audio.currentTime
    ;[880, 1108.7, 1318.5].forEach((f, i) => {
      const o = audio!.createOscillator()
      const g = audio!.createGain()
      o.type = 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0, t + i * 0.16)
      g.gain.linearRampToValueAtTime(0.12, t + i * 0.16 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.5)
      o.connect(g).connect(audio!.destination)
      o.start(t + i * 0.16)
      o.stop(t + i * 0.16 + 0.55)
    })
  } catch {
    // no sound on this browser
  }
}

export async function tell(title: string, body: string, tag: string) {
  const prefs = alertPrefs.get()
  if (prefs.sound) chime()
  if (!prefs.notify || notifyState() !== 'granted') return
  const opts: NotificationOptions = {
    body,
    tag,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { url: localePath(currentLang(), '/timers') },
  }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return void (await reg.showNotification(title, opts))
    new Notification(title, opts)
  } catch {
    // blocked: the chime and the panel are enough
  }
}
