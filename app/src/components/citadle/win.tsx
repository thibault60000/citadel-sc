'use client'

import { useLang, useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { shareText, type CitadleShip } from '@/lib/citadle/game'
import type { Row } from '@/lib/citadle/store'
import { careerGlow } from '@/lib/ui'
import { shareUrl } from '@/lib/games/share'
import { AnswerCard, GameWin } from '@/components/games/win'
import { useColumnValue } from './parts'

// the found or given-up ship in a window that fits the screen; the share grid spoils nothing

// as the share text draws it, a long game keeps its first and last rows
function MiniGrid({ rows }: { rows: Row[] }) {
  const shown = rows.length > 8 ? [...rows.slice(0, 3), null, ...rows.slice(-4)] : rows
  return (
    <ol className="ctd-mini" aria-hidden="true">
      {shown.map((r, i) =>
        r ? (
          <li key={i}>
            {r.cells.map((c, j) => (
              <i key={j} className={`ctd-mini-${c.s}`} />
            ))}
          </li>
        ) : (
          <li key={i} className="ctd-mini-gap">
            ⋮
          </li>
        ),
      )}
    </ol>
  )
}

function useShare(rows: Row[], number: number | null, mode: 'daily' | 'free') {
  const t = useT()
  const url = shareUrl('/citadle', { j: mode === 'daily' ? number : null })
  return shareText({
    title: mode === 'free' ? `Citadle (${t('partie libre')})` : 'Citadle',
    number: mode === 'free' ? null : number,
    tries: rows.length,
    rows: rows.map((r) => r.cells),
    url,
  })
}

// light and sparks behind the title
function Burst() {
  return (
    <div className="ctd-burst" aria-hidden="true">
      <i className="ctd-ring" />
      <i className="ctd-ring ctd-ring--2" />
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} className="ctd-spark" style={{ '--a': `${(i * 360) / 28 + (i % 3) * 4}deg`, '--r': `${150 + ((i * 37) % 90)}px`, '--k': (i % 5) / 5 }} />
      ))}
    </div>
  )
}

export function WinDialog({
  ship,
  rows,
  won,
  number,
  mode,
  rank,
  onClose,
  children,
}: {
  ship: CitadleShip
  rows: Row[]
  won: boolean
  number: number | null
  mode: 'daily' | 'free'
  // the player's rank on today's board, once signed
  rank?: string | null
  onClose: () => void
  children?: React.ReactNode
}) {
  const t = useT()
  const lang = useLang()
  const value = useColumnValue()
  const text = useShare(rows, number, mode)
  return (
    <GameWin
      id="ctd-win-title"
      title="Citadle"
      answer={ship.name}
      lostKicker={t('Le vaisseau était…')}
      tries={rows.length}
      won={won}
      number={number}
      mode={mode}
      rank={rank}
      burst={<Burst />}
      card={
        <AnswerCard
          glow={careerGlow(ship.career)}
          image={ship.image}
          name={ship.name}
          sub={ship.maker}
          icon="i-ship"
          width={480}
          scan
          facts={[
            [t('Carrière'), value('career', ship)],
            [t('Rôle'), value('role', ship)],
            [t('Taille'), value('size', ship)],
            [t('Équipage'), value('crew', ship)],
            [t('Soute'), value('cargo', ship)],
            [t('Longueur'), value('length', ship)],
          ]}
          href={ship.href}
          linkLabel={t('Voir la fiche sur {site}', { site: siteName(lang) })}
          onOpen={() => track('citadle_ship_opened', { ship: ship.slug })}
        />
      }
      board={<MiniGrid rows={rows} />}
      share={text}
      onShared={(how) => track('citadle_shared', { how, mode })}
      onClose={onClose}
    >
      {children}
    </GameWin>
  )
}
