'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Dialog } from '@/components/ui/Dialog.jsx'
import { DirectoryItem } from '@/components/ui/DirectoryItem.jsx'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { getSectionPath } from '@/lib/routes.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { api } from '@/services/api.js'
import { ResourceState } from './AcademicControls.jsx'

const loadCourses = () => api.resources.listAll('courses')
const loadTeachers = () => api.resources.listAll('users')
  .then((accounts) => accounts.filter(({ role }) => role === 'docente'))

const previousAssignment = 'previous'

export function CourseManagementModule() {
  const courses = useAcademicResource('courses', loadCourses)
  const teachers = useAcademicResource('teachers', loadTeachers)
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const accountById = new Map((teachers.data || []).map((account) => [account._id, account]))

  function openEditor(course) {
    setNotice('')
    setEditor({ course })
  }

  return (
    <div className="workspace-stack">
      <PageHeader title="Cursos"
        primaryAction={{ label: 'Nuevo curso', onClick: () => openEditor(null), disabled: !courses.data }} />
      <p className="workspace-feedback" role="status">{notice}</p>
      <ResourceState resource={courses} loadingLabel="Cargando cursos…" />
      {courses.data && (courses.data.length === 0 ? (
        <EmptyState title="Todavía no hay cursos" description="Crea un curso para comenzar a organizar el trabajo docente." />
      ) : (
        <ul className="workspace-panel workspace-directory" aria-label="Cursos registrados">
          {courses.data.map((course) => {
            const teacher = accountById.get(course.teacherUserId)
            let assignment = 'Sin docente asignado'
            if (course.teacherUserId) assignment = teacher?.name ?? 'Cuenta docente vinculada'
            else if (course.teacherId) assignment = 'Perfil docente vinculado'
            return (
              <DirectoryItem key={course._id} title={course.name} subtitle={course.grade}
                details={[{ label: 'Docente', value: assignment }]}>
                <button type="button" className="workspace-button" aria-label={'Editar ' + course.name}
                  onClick={() => openEditor(course)}>Editar</button>
                <Link className="workspace-button" href={getSectionPath('grades', { curso: course._id })}>Ver notas</Link>
              </DirectoryItem>
            )
          })}
        </ul>
      ))}
      {editor && (
        <CourseEditor course={editor.course} teachers={teachers} onClose={() => setEditor(null)}
          onSaved={() => {
            setNotice(editor.course ? 'Cambios guardados.' : 'Curso creado.')
            setEditor(null)
            courses.retry()
          }} />
      )}
    </div>
  )
}

function CourseEditor({ course, teachers, onClose, onSaved }) {
  const savedAssignment = course?.teacherUserId || (course?.teacherId ? previousAssignment : '')
  const [assignment, setAssignment] = useState(savedAssignment)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const activeTeachers = (teachers.data || []).filter(({ status }) => status !== 'inactive')
  const retainSavedAssignment = savedAssignment && !activeTeachers.some(({ _id }) => _id === savedAssignment)

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const fields = new FormData(event.currentTarget)
    const name = fields.get('name').trim()
    if (name.length < 2) {
      setError('Escribe al menos dos caracteres para el nombre del curso.')
      event.currentTarget.elements.namedItem('name').focus()
      return
    }
    const data = { name, grade: fields.get('grade').trim() }
    if (assignment !== savedAssignment) data.teacherUserId = assignment || null

    setSaving(true)
    setError('')
    try {
      if (course) await api.resources.update('courses', course._id, data)
      else await api.resources.create('courses', data)
      onSaved()
    } catch (error) {
      setError(error.details?.[0]?.mensaje || error.message)
      setSaving(false)
    }
  }

  return (
    <Dialog title={course ? 'Editar curso' : 'Nuevo curso'} busy={saving} onClose={onClose}>
      <form className="workspace-stack" onSubmit={save}>
        <label className="workspace-field">
          <span>Nombre del curso</span>
          <input name="name" defaultValue={course?.name} required minLength={2} maxLength={100} readOnly={saving} />
        </label>
        <label className="workspace-field">
          <span>Semestre (opcional)</span>
          <input name="grade" defaultValue={course?.grade} maxLength={50} readOnly={saving} />
        </label>
        <ResourceState resource={teachers} loadingLabel="Cargando cuentas docentes…" />
        <label className="workspace-field">
          <span>Docente</span>
          <select name="teacherUserId" value={assignment} disabled={saving || !teachers.data}
            onChange={(event) => setAssignment(event.target.value)}>
            <option value="">Sin asignar</option>
            {retainSavedAssignment && <option value={savedAssignment}>Conservar asignación actual</option>}
            {activeTeachers.map(({ _id, name, email }) => (
              <option key={_id} value={_id}>{name} · {email}</option>
            ))}
          </select>
        </label>
        {teachers.data && activeTeachers.length === 0 && (
          <p className="workspace-muted">Para asignar un curso, crea una cuenta con rol Docente en Usuarios.</p>
        )}
        {error && <p role="alert" className="workspace-field-error">{error}</p>}
        <div className="workspace-actions">
          <button type="button" className="workspace-button" disabled={saving} onClick={onClose}>Cancelar</button>
          <button type="submit" className="workspace-button workspace-primary" disabled={saving}>
            {saving ? 'Guardando…' : course ? 'Guardar cambios' : 'Crear curso'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
