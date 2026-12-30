'use client'

import { useEffect, useRef } from 'react'
import { useT } from '@/i18n/client'
import '@/styles/confirm-dialog.css'

// before something that cannot be undone: Cancel (focused) or the red button
export function ConfirmDialog({
  open,
  title,
  text,
  yes,
  onYes,
  onClose,
}: {
  open: boolean
  title: string
  text: string
  yes: string
  onYes: () => void
  onClose: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      className="cfd"
      role="alertdialog"
      aria-labelledby="cfd-title"
      aria-describedby="cfd-text"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="cfd-box">
        <h2 id="cfd-title">{title}</h2>
        <p id="cfd-text">{text}</p>
        <div className="cfd-act">
          <button type="button" className="btn btn--ghost" autoFocus onClick={onClose}>
            {t('Annuler')}
          </button>
          <button type="button" className="btn cfd-yes" onClick={onYes}>
            {yes}
          </button>
        </div>
      </div>
    </dialog>
  )
}
