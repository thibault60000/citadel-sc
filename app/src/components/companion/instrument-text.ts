'use client'

import { useMemo } from 'react'
import { translate, type T } from 'citadelle-app/core/i18n'
import { useLang } from '@/i18n/client'

// The instruments come with their own translations, keyed by the English text.
export function useInstrumentT(): T {
  const lang = useLang()
  return useMemo<T>(() => (text, vars) => translate(lang, text, vars), [lang])
}
