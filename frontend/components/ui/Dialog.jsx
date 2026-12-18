'use client'

import { useEffect, useId, useRef } from 'react'

export function Dialog({ title, subtitle, side = false, busy, onClose, children }) {
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  return (
    <dialog className={'workspace-dialog' + (side ? ' workspace-drawer' : '')}
      ref={dialog} aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}>
      <div className="workspace-dialog-content workspace-stack">
        <div className="workspace-heading-row">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p className="workspace-muted">{subtitle}</p>}
          </div>
          {side && <button type="button" className="workspace-button" onClick={onClose}>Cerrar ficha</button>}
        </div>
        {children}
      </div>
    </dialog>
  )
}
