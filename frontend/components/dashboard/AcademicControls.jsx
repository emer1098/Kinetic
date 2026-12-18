'use client'

import Link from 'next/link'
import { getSectionPath } from '@/lib/routes.js'

export function CourseSelect({ courses, courseId, onChange, disabled = false }) {
  return (
    <label className="workspace-field">
      <span>Curso</span>
      <select name="curso" value={courseId} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        <option value="">Seleccionar curso</option>
        {courses.map((course) => <option key={course._id} value={course._id}>{course.name}</option>)}
      </select>
    </label>
  )
}

export function CourseActions({ courseId, exclude, context }) {
  const links = [
    ['grades', 'Ingresar notas'],
    ['attendance', 'Tomar asistencia'],
    ['reports', 'Ver reportes'],
  ]
  return (
    <div className="workspace-actions">
      {links.filter(([id]) => id !== exclude).map(([id, label]) => (
        <Link className="workspace-button" key={id} href={getSectionPath(id, { curso: courseId, ...context?.[id] })}>
          {label}
        </Link>
      ))}
    </div>
  )
}

export function ResourceState({ resource, loadingLabel }) {
  if (resource.loading) {
    return <div className="workspace-panel workspace-notice" role="status">{loadingLabel}</div>
  }
  if (resource.error) {
    return (
      <div className="workspace-panel workspace-notice workspace-notice-error">
        <p role="alert">{resource.error}</p>
        <button type="button" className="workspace-button" onClick={resource.retry}>Reintentar</button>
      </div>
    )
  }
  return null
}
