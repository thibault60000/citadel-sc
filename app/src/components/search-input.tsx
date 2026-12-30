'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, type InputHTMLAttributes } from 'react'

// the page follows the typing a moment after the last key; Enter still submits, so it works without scripts
// the page keeps this input in place, so focus and caret stay
const DELAY = 350

export function SearchInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'>) {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const go = (input: HTMLInputElement) => {
    const form = input.form
    if (!form) return
    const params = new URLSearchParams()
    for (const [k, v] of new FormData(form)) if (typeof v === 'string' && v.trim() && k !== 'page') params.set(k, v.trim())
    const action = form.getAttribute('action') || window.location.pathname
    router.replace(`${action}${params.size ? `?${params}` : ''}`, { scroll: false })
  }

  return (
    <input
      {...props}
      type="search"
      onChange={(e) => {
        const input = e.currentTarget
        clearTimeout(timer.current)
        timer.current = setTimeout(() => go(input), DELAY)
      }}
      onKeyDown={(e) => {
        // Enter submits at once, no pending update needed
        if (e.key === 'Enter') clearTimeout(timer.current)
      }}
    />
  )
}
