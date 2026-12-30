'use client'

import type { ReactNode } from 'react'
import { useLang, useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { shareText, STEPS } from '@/lib/echo/game'
import type { FragmentItem } from '@/lib/fragment/game'
import { shareUrl } from '@/lib/games/share'
import { AnswerCard, GameWin, Squares } from '@/components/games/win'
import { useCategory } from '@/components/fragment/category'

export function EchoWin({
  item,
  tries,
  won,
  number,
  mode,
  rank,
  onClose,
  children,
}: {
  item: FragmentItem
  tries: number
  won: boolean
  number: number | null
  mode: 'daily' | 'free'
  rank?: string | null
  onClose: () => void
  children?: ReactNode
}) {
  const t = useT()
  const lang = useLang()
  const category = useCategory()
  const url = shareUrl('/echo', { j: mode === 'daily' ? number : null })
  const facts: [string, string][] = [
    [t('Constructeur'), item.maker ?? '?'],
    [t('Type'), category(item.cat)],
    ...(item.size ? ([[t('Taille'), `S${item.size}`]] as [string, string][]) : []),
  ]
  return (
    <GameWin
      id="eco-win-title"
      title="Écho"
      answer={item.name}
      lostKicker={t('Le vaisseau était…')}
      tries={tries}
      triesLabel={won ? undefined : t('Abandonné')}
      won={won}
      number={number}
      mode={mode}
      rank={rank}
      card={
        <AnswerCard
          glow="var(--green)"
          image={item.image}
          name={item.name}
          sub={item.maker}
          icon="i-ship"
          width={640}
          facts={facts}
          href={item.href}
          linkLabel={t('Voir la fiche sur {site}', { site: siteName(lang) })}
          onOpen={() => track('echo_item_opened', { item: item.slug })}
        />
      }
      board={<Squares tries={tries} won={won} steps={STEPS} />}
      share={shareText({ title: mode === 'free' ? `Écho (${t('partie libre')})` : 'Écho', number: mode === 'daily' ? number : null, tries, won, url })}
      onShared={(how) => track('echo_shared', { how, mode })}
      onClose={onClose}
    >
      {children}
    </GameWin>
  )
}
