import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { msg, t } from '@/i18n/runtime'
import type { Mission, MissionOffer } from '@/lib/missions/types'
import { minutes, nb, num, uec } from '@/lib/ui'
import '@/styles/contract-boards.css'

export type BoardKey = 'mobiglas' | 'guild' | 'personal'
type Look = { name: string; icon: 'i-target' | 'i-shield' | 'i-user'; color: string; where: string; gives: string }

// names as the game writes them, never translated
export const BOARDS: Record<BoardKey, Look> = {
  mobiglas: {
    name: 'mobiGlas',
    icon: 'i-target',
    color: '#55b4e0',
    where: msg('Partout, depuis l’application Contracts.'),
    gives: msg('Des crédits et la réputation de l’entreprise, parfois celle de sa guilde.'),
  },
  guild: {
    name: 'Guild Contracts',
    icon: 'i-shield',
    color: '#a890e8',
    where: msg('Sur le tableau d’une guilde, dans un Guild Hall de Nyx I.'),
    gives: msg('Des crédits et deux réputations : celle de l’entreprise et celle de sa guilde. Les contrats au-dessus de ton rang restent verrouillés.'),
  },
  personal: {
    name: 'Personal Contracts',
    icon: 'i-user',
    color: '#74c27a',
    where: msg('Sur le tableau des habitants, sur Nyx I.'),
    gives: msg('Des crédits seulement : ni rang demandé, ni réputation gagnée.'),
  },
}
export const boardOf = (m: Mission): BoardKey => m.board ?? 'mobiglas'

// the range of a contract, in the game's words
export const SCOPES = ['Local', 'Regional', 'Global', 'Intra-System'] as const

export function BoardsPanel({ counts, href }: { counts: (b: BoardKey) => number; href: (b: BoardKey) => string }) {
  return (
    <section className="boards" aria-label={t('Où prendre un contrat')}>
      {(Object.keys(BOARDS) as BoardKey[]).map((k) => (
        <Link key={k} href={href(k)} className="panel board" style={{ '--board': BOARDS[k].color }}>
          <b className="board-name">
            <Icon name={BOARDS[k].icon} size={18} /> {BOARDS[k].name}
          </b>
          <span>{t(BOARDS[k].where)}</span>
          <span className="muted">{t(BOARDS[k].gives)}</span>
          <span className="link-more">{nb(counts(k), 'contrat', 'contrats')} →</span>
        </Link>
      ))}
    </section>
  )
}

const amount = (h: MissionOffer['haul'][number]) =>
  `${h.min ? `${h.max && h.max !== h.min ? `${h.min}–${h.max}` : h.min}${h.scu ? ' SCU' : '×'} ` : ''}${t(h.name)}`

// variants asking for and giving the same things read as one line, with every cargo they can bring
function rows(offers: MissionOffer[]) {
  const out = new Map<string, MissionOffer & { cargo: Set<string>; pays: number[] }>()
  for (const o of offers) {
    const key = [o.scope, o.standing, o.guildRank, o.reputation, o.guildReputation].join('|')
    const row = out.get(key) ?? { ...o, cargo: new Set<string>(), pays: [] }
    if (o.haul.length) row.cargo.add(o.haul.map(amount).join(' + '))
    if (o.reward) row.pays.push(o.reward)
    row.minutes = Math.max(row.minutes ?? 0, o.minutes ?? 0) || null
    out.set(key, row)
  }
  return [...out.values()]
}

const gain = (n: number | null) => (n ? `+${num(n)}` : '—')

export function BoardOffers({ m }: { m: Mission }) {
  if (!m.board) return null
  const b = BOARDS[m.board]
  const list = rows(m.offers ?? [])
  const guild = m.board === 'guild'
  const cargo = list.some((r) => r.cargo.size)
  return (
    <section className="panel block" id="board">
      <h2>
        <Icon name={b.icon} size={18} /> {b.name}
      </h2>
      <p className="muted">
        {t(b.where)} {t(b.gives)}
      </p>
      <ul className="offers">
        {list.map((r, i) => (
          <li key={i} className="offer">
            <b>{r.scope ?? b.name}</b>
            <dl>
              {guild ? (
                <>
                  <div>
                    <dt>{m.contractor ? t(m.contractor) : t('Entreprise')}</dt>
                    <dd>
                      {r.standing ? t('Rang {standing}', { standing: t(r.standing) }) : t('Aucun rang demandé')} · {gain(r.reputation)}
                    </dd>
                  </div>
                  {m.guild ? (
                    <div>
                      <dt>{m.guild}</dt>
                      <dd>
                        {r.guildRank ? t('Rang {standing}', { standing: t(r.guildRank) }) : t('Aucun rang demandé')} · {gain(r.guildReputation)}
                      </dd>
                    </div>
                  ) : null}
                </>
              ) : null}
              {r.pays.length ? (
                <div>
                  <dt>{t('Paie')}</dt>
                  <dd>≈ {uec(Math.min(...r.pays), Math.max(...r.pays))} aUEC</dd>
                </div>
              ) : null}
              {r.minutes ? (
                <div>
                  <dt>{t('Durée estimée')}</dt>
                  <dd>{minutes(r.minutes)}</dd>
                </div>
              ) : null}
              {cargo && r.cargo.size ? (
                <div>
                  <dt>{t('À fournir')}</dt>
                  <dd>{[...r.cargo].join(', ')}</dd>
                </div>
              ) : null}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  )
}
