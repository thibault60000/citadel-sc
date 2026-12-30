// sharing a haul between the crew. One member sold the ore and holds the money; each transfer they send costs a
// fee (0.5 % in game), taken out of the pot before sharing so everyone carries it. Order: costs paid back, fixed
// sums, percentages of what is left, then shares of the remainder (the order Regolith's crews used)

import { intlLocale, t } from '@/i18n/runtime'

export type SplitKind = 'share' | 'percent' | 'fixed'

export interface SplitMember {
  name: string
  kind: SplitKind
  // shares (1, 2…), a percentage (10 = 10 %) or aUEC
  value: number
  // aUEC this member spent for the run (fuel, refinery fee, repairs) and gets back
  expenses: number
}

interface SplitLine {
  name: string
  // what the member earns, costs paid back, what the seller sends them and that transfer's fee
  earned: number
  back: number
  send: number
  fee: number
  seller: boolean
}

interface SplitResult {
  lines: SplitLine[]
  // pot after costs and fees, the fees together, and what no rule took (fixed sums over the pot…)
  shared: number
  fees: number
  short: number
}

export const TRANSFER_FEE = 0.005

const floor = (n: number) => Math.max(0, Math.floor(n))

function share(pot: number, members: SplitMember[]) {
  const earned = members.map(() => 0)
  let left = pot
  members.forEach((m, i) => {
    if (m.kind !== 'fixed') return
    const v = Math.min(left, Math.max(0, m.value))
    earned[i] = v
    left -= v
  })
  const base = left
  members.forEach((m, i) => {
    if (m.kind !== 'percent') return
    const v = Math.min(left, (base * Math.max(0, m.value)) / 100)
    earned[i] = v
    left -= v
  })
  const shares = members.reduce((s, m) => s + (m.kind === 'share' ? Math.max(0, m.value) : 0), 0)
  members.forEach((m, i) => {
    if (m.kind === 'share' && shares > 0) earned[i] = (left * Math.max(0, m.value)) / shares
  })
  return { earned, short: shares > 0 ? 0 : left }
}

export function splitHaul(total: number, members: SplitMember[], seller = 0, fee = TRANSFER_FEE): SplitResult {
  const expenses = members.reduce((s, m) => s + Math.max(0, m.expenses), 0)
  const pot = Math.max(0, total - expenses)
  // fees depend on what is sent and what is sent depends on the fees, so a few rounds settle it
  let fees = 0
  let out = share(pot, members)
  for (let k = 0; k < 6; k++) {
    const sent = members.reduce((s, m, i) => (i === seller ? s : s + out.earned[i] + Math.max(0, m.expenses)), 0)
    const next = sent * fee
    if (Math.abs(next - fees) < 0.5) break
    fees = next
    out = share(Math.max(0, pot - fees), members)
  }
  const lines = members.map((m, i) => {
    const back = Math.max(0, m.expenses)
    const send = i === seller ? 0 : out.earned[i] + back
    return { name: m.name, earned: floor(out.earned[i]), back: floor(back), send: floor(send), fee: floor(send * fee), seller: i === seller }
  })
  return { lines, shared: floor(pot - fees), fees: floor(fees), short: floor(out.short) }
}

// as text to paste in a Discord channel
export function splitText(total: number, r: SplitResult, fmt: (n: number) => string) {
  const seller = r.lines.find((l) => l.seller)
  return [
    `**${t('Partage : {total} aUEC', { total: fmt(total) })}**`,
    ...r.lines.map(
      (l) =>
        `- ${l.name} : ${fmt(l.earned)} aUEC${l.back ? ` + ${t('{n} de frais remboursés', { n: fmt(l.back) })}` : ''}${l.seller ? ` ${t('(vendeur, garde sa part)')}` : ` → ${t('à envoyer : {n}', { n: fmt(l.send) })}`}`,
    ),
    r.fees ? t('Frais de transfert ({pct} %) : {n} aUEC, pris sur le total', { pct: (TRANSFER_FEE * 100).toLocaleString(intlLocale()), n: fmt(r.fees) }) : '',
    seller ? t('Vendeur : {name}', { name: seller.name }) : '',
  ]
    .filter(Boolean)
    .join('\n')
}

// the split encoded in the URL, so a link reopens it with no account and nothing stored
export function encodeSplit(total: number, members: SplitMember[], seller: number) {
  const k = { share: 's', percent: 'p', fixed: 'f' } as const
  return [Math.round(total), seller, ...members.map((m) => [encodeURIComponent(m.name), k[m.kind], m.value, Math.round(m.expenses)].join('~'))].join('!')
}
export function decodeSplit(raw: string): { total: number; seller: number; members: SplitMember[] } | null {
  const parts = raw.split('!')
  const total = Number(parts[0])
  const seller = Number(parts[1])
  if (!Number.isFinite(total) || !Number.isFinite(seller)) return null
  const kinds: Record<string, SplitKind> = { s: 'share', p: 'percent', f: 'fixed' }
  const members = parts
    .slice(2, 22)
    .map((p) => p.split('~'))
    .map(([name, kind, value, expenses]) => {
      let n = ''
      try {
        n = decodeURIComponent(name ?? '').slice(0, 30)
      } catch {
        n = ''
      }
      return {
        name: n || t('Membre'),
        kind: kinds[kind] ?? 'share',
        value: Math.max(0, Number(value) || 0),
        expenses: Math.max(0, Number(expenses) || 0),
      }
    })
  if (!members.length) return null
  return { total: Math.max(0, total), seller: Math.min(Math.max(0, seller), members.length - 1), members }
}
