'use client'

import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog.jsx'
import { ROLE_LABELS } from '@/lib/constants.js'
import { api } from '@/services/api.js'
import { ResourceState } from './AcademicControls.jsx'

const normalizeEmail = (value) => String(value || '').trim().toLowerCase()
const emailConflict = 'Este correo ya pertenece a otra cuenta. Usa otro correo o abre la cuenta existente.'

export function RecordEditor({ category, config, item, items, teacherAccounts, onClose, onFindAccount, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(config.fields.map(({ name, type }) => [name, type === 'password' ? '' : item?.[name] || ''])),
    role: '',
    userId: item?.userId || '',
  }))
  const [issue, setIssue] = useState(null)
  const [saving, setSaving] = useState(false)
  const accounts = category === 'users'
  const title = item ? 'Editar ' + config.singular : config.createLabel

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    if (!issue?.field || issue.field === name) setIssue(null)
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const fields = event.currentTarget.elements
    const payload = {}
    for (const field of config.fields) {
      const value = field.type === 'password' ? form[field.name] : form[field.name].trim()
      const required = field.required && !(item && field.optionalOnEdit)
      if ((required && !value) || (value && field.minLength && value.length < field.minLength)) {
        setIssue({
          field: field.name,
          text: !value ? 'Completa este campo.' : 'Escribe al menos ' + field.minLength + ' caracteres.',
        })
        fields.namedItem(field.name).focus()
        return
      }
      if (value || (item && !field.optionalOnEdit && field.type !== 'email')) payload[field.name] = value
    }
    if (category === 'teachers' && teacherAccounts.data) payload.userId = form.userId || null
    if (accounts) {
      const email = normalizeEmail(payload.email)
      payload.email = email
      if (items.some((account) => account._id !== item?._id && normalizeEmail(account.email) === email)) {
        setIssue({ field: 'email', text: emailConflict, email })
        fields.namedItem('email').focus()
        return
      }
      if (!item) payload.role = form.role
    }

    setSaving(true)
    setIssue(null)
    try {
      if (item) await api.resources.update(category, item._id, payload)
      else await api.resources.create(category, payload)
      onSaved()
    } catch (error) {
      const validation = Array.isArray(error.details) ? error.details[0] : null
      const emailTaken = accounts && (error.field === 'email' || error.status === 409)
      const field = emailTaken ? 'email' : validation?.campo
      setIssue({
        field,
        email: emailTaken ? payload.email : null,
        text: emailTaken ? emailConflict : validation?.mensaje || error.message,
      })
      if (field) fields.namedItem(field)?.focus()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog title={title} busy={saving} onClose={onClose}>
      <form className="workspace-stack" onSubmit={submit}>
        {config.fields.map((field) => (
          <div key={field.name} className="workspace-editor-field">
            <label className="workspace-field">
              <span>{field.label}{item && field.optionalOnEdit ? ' (opcional)' : ''}</span>
              <input name={field.name} type={field.type || 'text'} value={form[field.name]}
                autoComplete={field.autoComplete || 'off'}
                required={field.required && !(item && field.optionalOnEdit)}
                minLength={field.minLength} maxLength={field.maxLength}
                readOnly={saving} aria-invalid={issue?.field === field.name}
                aria-describedby={issue?.field === field.name ? 'directory-field-error' : undefined}
                onChange={(event) => setField(field.name, event.target.value)} />
            </label>
            {issue?.field === field.name && <p role="alert" className="workspace-field-error" id="directory-field-error">{issue.text}</p>}
            {issue?.field === field.name && issue.email && (
              <button type="button" className="workspace-button" onClick={() => onFindAccount(issue.email)}>Ver cuenta existente</button>
            )}
          </div>
        ))}
        {category === 'teachers' && (
          <>
            <ResourceState resource={teacherAccounts} loadingLabel="Cargando cuentas docentes…" />
            {teacherAccounts.data && (
              <label className="workspace-field">
                <span>Cuenta de acceso docente</span>
                <select name="userId" value={form.userId} disabled={saving} onChange={(event) => setField('userId', event.target.value)}>
                  <option value="">Sin cuenta vinculada</option>
                  {form.userId && !teacherAccounts.data.some(({ _id }) => _id === form.userId) && (
                    <option value={form.userId}>Cuenta vinculada no disponible</option>
                  )}
                  {teacherAccounts.data.map(({ _id, name, email, status }) => (
                    <option key={_id} value={_id}>{name} · {email}{status === 'inactive' ? ' (Inactiva)' : ''}</option>
                  ))}
                </select>
                <small className="workspace-muted">La cuenta vinculada puede ingresar a los cursos asignados a este perfil. Crea una cuenta con rol Docente si aún no existe.</small>
              </label>
            )}
          </>
        )}
        {accounts && !item && (
          <label className="workspace-field">
            <span>Rol de acceso</span>
            <select name="role" value={form.role} required disabled={saving} onChange={(event) => setField('role', event.target.value)}>
              <option value="">Seleccionar rol</option>
              {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        {issue && !config.fields.some(({ name }) => name === issue.field) && <p role="alert" className="workspace-field-error">{issue.text}</p>}
        <div className="workspace-actions">
          <button type="button" className="workspace-button" disabled={saving} onClick={onClose}>Cancelar</button>
          <button type="submit" className="workspace-button workspace-primary" disabled={saving}>{saving ? 'Guardando…' : item ? 'Guardar cambios' : 'Crear ' + config.singular}</button>
        </div>
      </form>
    </Dialog>
  )
}
