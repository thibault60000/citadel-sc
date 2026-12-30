// ready answers of the event form: a title and posts by kind, a briefing skeleton, start times and lengths
import { msg } from '@/i18n/runtime'
import type { EventKind } from '@/lib/orgs/model'

// a title to start from, by kind
export const TITLE_HINT: Record<EventKind, string> = {
  combat: msg('Chasse aux primes VHRT dans Stanton'),
  minage: msg('Minage de quantanium sur Aberdeen'),
  recuperation: msg('Récupération d’épaves autour de Yela'),
  commerce: msg('Boucle commerciale Hurston ↔ ArcCorp'),
  transport: msg('Convoi de cargaison vers Pyro'),
  exploration: msg('Repérage des grottes de Daymar'),
  course: msg('Course de motos sur Microtech'),
  social: msg('Soirée bar à Lorville'),
  autre: msg('Sortie d’orga du samedi'),
}
// the posts an event of this kind usually needs
export const SLOT_HINT: Record<EventKind, string[]> = {
  combat: [msg('Pilote de chasse'), msg('Artilleur'), msg('Fantassin'), msg('Médecin'), msg('Ravitailleur')],
  minage: [msg('Mineur'), msg('Escorte'), msg('Transporteur'), msg('Éclaireur')],
  recuperation: [msg('Récupérateur'), msg('Escorte'), msg('Transporteur')],
  commerce: [msg('Transporteur'), msg('Escorte'), msg('Éclaireur')],
  transport: [msg('Pilote'), msg('Escorte'), msg('Manutentionnaire')],
  exploration: [msg('Éclaireur'), msg('Pilote'), msg('Médecin')],
  course: [msg('Pilote'), msg('Mécanicien'), msg('Commissaire de course')],
  social: [msg('Pilote'), msg('Passager')],
  autre: [msg('Pilote'), msg('Escorte'), msg('Médecin')],
}
export const BRIEFING = [msg('Objectif :'), msg('Déroulé :'), msg('Partage du butin :'), msg('Canal vocal :')]

export const p2 = (n: number) => String(n).padStart(2, '0')
// a date as the value of a datetime-local field, in the visitor's zone
export const toLocal = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`
export const local = (iso: string | null) => (iso ? toLocal(new Date(iso)) : '')
export const DURATIONS = [60, 120, 180, 240]
export type Dur = number | 'none' | 'custom'

// tonight (if still ahead), tomorrow, next Saturday and Sunday
export function presets(now: Date, t: (s: string) => string): { value: string; label: string }[] {
  const at = (days: number, h: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() + days)
    d.setHours(h, 0, 0, 0)
    return d
  }
  const out: { value: string; label: string }[] = []
  if (now.getHours() < 20) out.push({ value: toLocal(at(0, 21)), label: t('Ce soir 21:00') })
  out.push({ value: toLocal(at(1, 21)), label: t('Demain 21:00') })
  const sat = (6 - now.getDay() + 7) % 7 || 7
  if (sat > 1) out.push({ value: toLocal(at(sat, 21)), label: t('Samedi 21:00') })
  const sun = (7 - now.getDay()) % 7 || 7
  if (sun > 1) out.push({ value: toLocal(at(sun, 15)), label: t('Dimanche 15:00') })
  return out
}
