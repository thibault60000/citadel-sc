'use client'

import type { ReactNode } from 'react'
import { useLang, useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { shareText, STEPS, type FragmentItem, type FragmentMode } from '@/lib/fragment/game'
import { shareUrl } from '@/lib/games/share'
import { AnswerCard, GameWin, Squares } from '@/components/games/win'
import { useCategory } from './category'
import { MODE_ICON } from './modes'

// the same in every language
const TITLE: Record<FragmentMode, string> = { ships: 'Fragment', gear: 'Fragment FPS', places: 'Fragment 📍' }

export function FragmentWin({
  item,
  kind,
  tries,
  won,
  number,
  mode,
  rank,
  onClose,
  children,
}: {
  item: FragmentItem
  kind: FragmentMode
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
  const title = TITLE[kind]
  const url = shareUrl('/fragment', { mode: kind !== 'ships' ? kind : null, j: mode === 'daily' ? number : null })
  const facts: [string, string][] =
    kind === 'places'
      ? [
          [t('Système'), item.maker ?? '?'],
          [t('Planète'), item.planet ?? '—'],
          [t('Lune'), item.moon ?? t('Aucune')],
          [t('Type'), category(item.cat)],
        ]
      : [
          [kind === 'ships' ? t('Constructeur') : t('Fabricant'), item.maker ?? '?'],
          [kind === 'ships' ? t('Type') : t('Catégorie'), category(item.cat)],
          ...(item.size ? ([[t('Taille'), `S${item.size}`]] as [string, string][]) : []),
        ]
  return (
    <GameWin
      id="frg-win-title"
      title={title}
      answer={item.name}
      lostKicker={kind === 'ships' ? t('Le vaisseau était…') : kind === 'places' ? t('Tu étais à…') : t('C’était…')}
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
          sub={kind === 'places' ? item.sub : item.maker}
          icon={MODE_ICON[kind]}
          width={640}
          picClass={kind === 'gear' ? 'frg-card-gear' : undefined}
          facts={facts}
          href={item.href}
          linkLabel={kind === 'places' ? t('Voir le lieu sur la carte') : t('Voir la fiche sur {site}', { site: siteName(lang) })}
          onOpen={() => track('fragment_item_opened', { item: item.slug })}
        />
      }
      board={<Squares tries={tries} won={won} steps={STEPS} />}
      share={shareText({ title: mode === 'free' ? `${title} (${t('partie libre')})` : title, number: mode === 'daily' ? number : null, tries, won, url })}
      onShared={(how) => track('fragment_shared', { how, mode, kind })}
      onClose={onClose}
    >
      {children}
    </GameWin>
  )
}
