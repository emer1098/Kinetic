'use client'

import { useState } from 'react'
import Link from 'next/link'
import { getSectionPath } from '@/lib/routes.js'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { Dialog } from '@/components/ui/Dialog.jsx'
import { DirectoryItem } from '@/components/ui/DirectoryItem.jsx'
import { ROLE_LABELS, USER_STATUS_LABELS } from '@/lib/constants.js'
import { formatShortDate } from '@/lib/academics.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { api } from '@/services/api.js'
import { ResourceState } from './AcademicControls.jsx'
import { RecordEditor } from './RecordEditor.jsx'

const nameField = { name: 'name', label: 'Nombre completo', required: true, minLength: 2, maxLength: 100 }
const emailField = { name: 'email', label: 'Correo electrónico', type: 'email', autoComplete: 'off' }
const categories = {
  users: {
    label: 'Cuentas de acceso',
    singular: 'cuenta',
    createLabel: 'Nueva cuenta',
    description: 'Administra el acceso de administradores, docentes y estudiantes.',
    detailLabel: 'Rol',
    detail: (item) => ROLE_LABELS[item.role],
    fields: [nameField, { ...emailField, required: true }, {
      name: 'password', label: 'Contraseña', type: 'password', minLength: 6,
      maxLength: 72, required: true, optionalOnEdit: true, autoComplete: 'new-password',
    }],
  },
  teachers: {
    label: 'Docentes',
    singular: 'docente',
    createLabel: 'Nuevo docente',
    description: 'Vincula las cuentas docentes con sus perfiles académicos.',
    detailLabel: 'Especialidad',
    detail: (item) => item.specialty,
    fields: [nameField, { name: 'code', label: 'Código de docente', required: true, minLength: 2 },
      { name: 'specialty', label: 'Especialidad' }],
  },
  students: {
    label: 'Estudiantes',
    singular: 'estudiante',
    createLabel: 'Nuevo estudiante',
    description: 'Gestiona los perfiles académicos de los estudiantes.',
    detailLabel: 'Semestre',
    detail: (item) => item.grade,
    fields: [nameField, { name: 'code', label: 'Código de estudiante', required: true, minLength: 2 },
      { name: 'grade', label: 'Semestre' }, emailField],
  },
}

const loadDirectory = (resource) => api.resources.listAll(resource)
const loadTeacherAccounts = () => api.resources.listAll('users')
  .then((accounts) => accounts.filter((account) => account.role === 'docente'))


export function UserManagementModule({ category: requestedCategory, search }) {
  const category = Object.hasOwn(categories, requestedCategory) ? requestedCategory : 'users'

  return (
    <div className="workspace-stack">
      <PageHeader title="Usuarios" subtitle="Gestiona cuentas de acceso y perfiles académicos." />
      <div className="workspace-actions" role="group" aria-label="Tipo de registro">
        {Object.entries(categories).map(([key, config]) => (
          <Link key={key} href={getSectionPath('user-management', { tipo: key })} className="workspace-button"
            aria-current={category === key ? 'page' : undefined}>{config.label}</Link>
        ))}
      </div>
      <Directory key={category + ':' + search} category={category} initialQuery={search} />
    </div>
  )
}

function Directory({ category, initialQuery }) {
  const config = categories[category]
  const resource = useAcademicResource(category, loadDirectory)
  const teacherAccounts = useAcademicResource(category === 'teachers' ? 'teachers' : '', loadTeacherAccounts)
  const [query, setQuery] = useState(initialQuery)
  const [roleFilter, setRoleFilter] = useState('')
  const [editor, setEditor] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState(null)
  const accounts = category === 'users'
  const items = resource.data ?? []
  const teacherProfiles = useAcademicResource(accounts ? 'teachers' : '', loadDirectory)
  const courses = useAcademicResource(accounts ? 'courses' : '', loadDirectory)
  const linkedAccounts = new Set((teacherProfiles.data ?? []).map(({ userId }) => userId))
  const courseAccounts = new Set((courses.data ?? []).map(({ teacherUserId }) => teacherUserId))
  const term = query.trim().toLowerCase()
  const results = items.filter((item) =>
    (!roleFilter || item.role === roleFilter) &&
    [item.name, item.email, item.code].some((entry) => entry?.toLowerCase().includes(term))
  )

  async function changeRecord(item, remove = false) {
    if (pending) return
    setPending(true)
    setNotice(null)
    try {
      const status = item.status === 'inactive' ? 'active' : 'inactive'
      if (remove) await api.resources.remove(category, item._id)
      else await api.resources.update(category, item._id, { status })
      setDeleteTarget(null)
      setNotice({ text: remove ? 'Registro eliminado.' : 'Estado actualizado.' })
      resource.retry()
    } catch (error) {
      setDeleteTarget(null)
      setNotice({ error: true, text: error.message })
    } finally {
      setPending(false)
    }
  }

  function showAccount(email) {
    setEditor(null)
    setRoleFilter('')
    setQuery(email)
    resource.retry()
  }

  return (
    <>
      <section className="workspace-panel workspace-pad workspace-stack">
        <div className="workspace-heading-row">
          <div>
            <h2>{config.label}</h2>
            <p className="workspace-muted">{config.description}</p>
          </div>
          <button type="button" className="workspace-button workspace-primary"
            disabled={!resource.data || pending}
            onClick={() => { setNotice(null); setEditor({ item: null }) }}>{config.createLabel}</button>
        </div>
        <div className="workspace-fields">
          <label className="workspace-field workspace-field-wide">
            <span>Buscar {config.singular}</span>
            <input type="search" name="buscar" value={query} autoComplete="off"
              placeholder={accounts ? 'Nombre o correo…' : 'Nombre o código…'}
              onChange={(event) => setQuery(event.target.value)} />
          </label>
          {accounts && (
            <label className="workspace-field">
              <span>Rol</span>
              <select name="rol" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                <option value="">Todos los roles</option>
                {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          )}
        </div>
        <div className="workspace-feedback" aria-live="polite" data-error={notice?.error || undefined}>{notice?.text}</div>
      </section>

      <ResourceState loadingLabel="Cargando registros…" resource={resource} />
      {resource.data && (results.length === 0 ? (
        <EmptyState title={term || roleFilter ? 'No hay coincidencias' : 'Todavía no hay registros'}
          actionLabel={term || roleFilter ? 'Limpiar filtros' : undefined}
          onAction={() => { setQuery(''); setRoleFilter('') }} />
      ) : (
        <ul className="workspace-panel workspace-directory" aria-label={config.label}>
          {results.map((item) => {
            const active = item.status !== 'inactive'
            return (
              <DirectoryItem key={item._id} title={item.name} subtitle={accounts ? item.email : item.code}
                details={[
                  { label: config.detailLabel, value: config.detail(item) },
                  ...(accounts && item.role === 'docente' && teacherProfiles.data && courses.data
                    ? [{ label: 'Vínculo docente', value: courseAccounts.has(item._id) ? 'Curso asignado a la cuenta' : linkedAccounts.has(item._id) ? 'Perfil vinculado' : 'Sin vincular' }]
                    : []),
                  ...(category === 'teachers' ? [{ label: 'Cuenta de acceso', value: item.userId ? teacherAccounts.data?.find(({ _id }) => _id === item.userId)?.email || 'Vinculada' : 'Sin vincular' }] : []),
                  { label: 'Estado', value: USER_STATUS_LABELS[active ? 'active' : 'inactive'] },
                  { label: 'Registro', value: formatShortDate(item.createdAt) },
                ]}>
                  <button type="button" className="workspace-button" disabled={pending}
                    aria-label={'Editar ' + item.name}
                    onClick={() => { setNotice(null); setEditor({ item }) }}>Editar</button>
                  <button type="button" className="workspace-button" disabled={pending}
                    aria-label={(active ? 'Desactivar ' : 'Activar ') + item.name}
                    onClick={() => changeRecord(item)}>{active ? 'Desactivar' : 'Activar'}</button>
                  <button type="button" className="workspace-button workspace-danger-action" disabled={pending}
                    aria-label={'Eliminar ' + item.name}
                    onClick={() => setDeleteTarget(item)}>Eliminar</button>
              </DirectoryItem>
            )
          })}
        </ul>
      ))}

      {editor && (
        <RecordEditor category={category} config={config} item={editor.item} items={items}
          teacherAccounts={teacherAccounts} onClose={() => setEditor(null)} onFindAccount={showAccount}
          onSaved={() => {
            setEditor(null)
            setNotice({ text: 'Cambios guardados.' })
            resource.retry()
          }} />
      )}
      {deleteTarget && (
        <Dialog title="Eliminar registro" busy={pending} onClose={() => setDeleteTarget(null)}>
          <p>¿Quieres eliminar el registro de {deleteTarget.name}?</p>
          <div className="workspace-actions">
            <button type="button" className="workspace-button" disabled={pending} onClick={() => setDeleteTarget(null)}>Cancelar</button>
            <button type="button" className="workspace-button workspace-danger-action" disabled={pending}
              onClick={() => changeRecord(deleteTarget, true)}>{pending ? 'Eliminando…' : 'Confirmar eliminación'}</button>
          </div>
        </Dialog>
      )}
    </>
  )
}
