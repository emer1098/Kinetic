'use client'

import { useId, useRef, useState } from 'react'

export function EditableCell({ value, label, onSave, onNext }) {
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const skipBlur = useRef(false)
  const errorId = useId()
  const savedValue = value === null ? '' : String(value)
  const clean = draft?.trim().replace(',', '.')
  const score = Number(clean)
  const invalid = draft !== null && (clean === '' ? value !== null : !/^\d{1,2}(?:\.\d{1,2})?$/.test(clean) || score > 20)

  async function commit() {
    if (skipBlur.current) {
      skipBlur.current = false
      return
    }
    if (draft === null || saving) return
    if (invalid) {
      setError('Escribe una nota de 0 a 20 con hasta dos decimales.')
      return
    }
    if (clean === '' && value === null) {
      setDraft(null)
      setError('')
      return
    }
    if (score === value) {
      setDraft(null)
      setError('')
      return
    }

    setSaving(true)
    const saved = await onSave(score)
    if (saved) {
      setDraft(null)
      setError('')
    } else {
      setError('Vuelve a la celda y presiona Enter para reintentar.')
    }
    setSaving(false)
  }

  return (
    <div className="workspace-grade-cell">
      <input
        type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
        className="workspace-score"
        aria-label={label} aria-describedby={error ? 'grade-edit-help ' + errorId : 'grade-edit-help'}
        aria-invalid={Boolean(error)} aria-busy={saving}
        value={draft ?? savedValue} placeholder="—" readOnly={saving}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => { setDraft(event.target.value); setError('') }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            skipBlur.current = true
            setDraft(null)
            setError('')
            event.currentTarget.blur()
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (invalid) {
              commit()
              return
            }
            event.currentTarget.blur()
            onNext()
          }
        }}
      />
      {saving && <small role="status">Guardando…</small>}
      {error && <small id={errorId} role="alert" className="workspace-cell-error">{error}</small>}
    </div>
  )
}
