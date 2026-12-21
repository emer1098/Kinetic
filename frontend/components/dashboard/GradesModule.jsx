'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { Dialog } from '@/components/ui/Dialog.jsx'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { api } from '@/services/api.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { PASS_THRESHOLD } from '@/lib/constants.js'
import { gradesFromSummary } from '@/lib/academics.js'
import { buildGradeRows } from '@/lib/reports.js'
import { getSectionPath } from '@/lib/routes.js'
import { CourseSelect, ResourceState } from './AcademicControls.jsx'
import { GradeGrid } from './grades/GradeGrid.jsx'

const loadSheet = (id) => api.academic.subjectSummary(id).then(({ data }) => data)

export function GradesModule({ courses, courseId, role, requestedSubject, studentId, onContextChange, period }) {
  const canEdit = role === 'docente'
  const loadWorkspace = useCallback(() => api.academic.courseWorkspace(courseId, period).then(({ data }) => data), [courseId, period])
  const workspace = useAcademicResource(courseId && courseId + ':' + period, loadWorkspace)
  const subjects = workspace.data?.subjects ?? []
  const subjectId = requestedSubject ? subjects.find(({ _id }) => _id === requestedSubject)?._id || '' : subjects[0]?._id || ''

  return (
    <div className="workspace-stack">
      <PageHeader title="Calificaciones" subtitle={canEdit
        ? 'Ingresa las notas de las evaluaciones de tus cursos.'
        : 'Consulta las notas registradas y los promedios por asignatura.'} />
      <section className="workspace-panel workspace-pad workspace-fields" aria-label="Seleccionar curso y asignatura">
        <CourseSelect courses={courses} courseId={courseId} onChange={(curso) => onContextChange({ curso })} />
        {workspace.data && subjects.length > 0 && (
          <label className="workspace-field">
            <span>Asignatura</span>
            <select name="asignatura" value={subjectId} onChange={(event) => onContextChange({ curso: courseId, asignatura: event.target.value })}>
              <option value="" disabled>Seleccionar asignatura</option>
              {subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name}</option>)}
            </select>
          </label>
        )}
        {courseId && subjectId && (
          <div className="workspace-actions">
            <Link className="workspace-button" href={getSectionPath('reports', { curso: courseId, tipo: 'notas', asignatura: subjectId })}>Ver reporte de notas</Link>
          </div>
        )}
      </section>
      <ResourceState resource={workspace} loadingLabel="Cargando asignaturas y matrículas…" />
      {!courseId && <EmptyState title="Selecciona un curso" description="Elige un curso para abrir su libro de notas." />}
      {workspace.data && workspace.data.roster.length === 0 && (
        <div className="workspace-panel workspace-pad workspace-heading-row">
          <p>Este curso aún no tiene estudiantes matriculados en {period}.</p>
          <button className="workspace-button" type="button" onClick={workspace.retry}>Actualizar matrícula</button>
        </div>
      )}
      {workspace.data?.roster.length > 0 && (subjectId ? (
        <GradeSheet key={subjectId + ':' + period} courseId={courseId} subjectId={subjectId} period={period}
          roster={workspace.data.roster} studentId={studentId} canEdit={canEdit} />
      ) : subjects.length > 0 ? (
        <EmptyState title="Selecciona una asignatura válida" />
      ) : (
        <EvaluationSetup courseId={courseId} canEdit={canEdit} onSaved={workspace.retry} />
      ))}
    </div>
  )
}

function EvaluationSetup({ courseId, subjectId, canEdit = true, onSaved, initial = true }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function openForm() {
    setError('')
    setOpen(true)
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const fields = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    try {
      await api.academic.createCourseEvaluation(courseId, {
        subjectId: subjectId || undefined,
        title: fields.get('title'),
        weight: Number(fields.get('weight')) / 100,
      })
      setOpen(false)
      onSaved()
    } catch (err) {
      setError(err.details?.[0]?.mensaje || err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {initial ? (
        <EmptyState title="Todavía no hay evaluaciones"
          description={canEdit ? 'Crea la primera evaluación para abrir el libro de notas de tus estudiantes.' : undefined}
          actionLabel={canEdit ? 'Crear primera evaluación' : undefined}
          onAction={canEdit ? openForm : undefined} />
      ) : <button type="button" className="workspace-button" onClick={openForm}>Nueva evaluación</button>}
      {open && (
        <Dialog title="Nueva evaluación" busy={saving} onClose={() => setOpen(false)}>
          <form className="workspace-stack" onSubmit={submit}>
            <label className="workspace-field">
              <span>Nombre de la evaluación</span>
              <input name="title" required minLength={2} maxLength={120} autoComplete="off" readOnly={saving} />
            </label>
            <label className="workspace-field">
              <span>Peso (%)</span>
              <input name="weight" type="number" min={0} max={100} step="0.01"
                defaultValue={initial ? 100 : undefined} required readOnly={saving} />
            </label>
            {error && <p role="alert" className="workspace-field-error">{error}</p>}
            <div className="workspace-actions">
              <button type="button" className="workspace-button" disabled={saving} onClick={() => setOpen(false)}>Cancelar</button>
              <button type="submit" className="workspace-button workspace-primary" disabled={saving}>
                {saving ? 'Guardando…' : 'Guardar evaluación'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}

function GradeSheet({ courseId, subjectId, period, roster, studentId, canEdit }) {
  const sheet = useAcademicResource(subjectId, loadSheet)
  const [overrides, setOverrides] = useState({})
  const [filter, setFilter] = useState('all')
  const [feedback, setFeedback] = useState(null)

  if (!sheet.data) return <ResourceState resource={sheet} loadingLabel="Cargando libro de notas…" />

  const evaluations = sheet.data.evaluations
  if (evaluations.length === 0) {
    return <EvaluationSetup courseId={courseId} subjectId={subjectId} canEdit={canEdit} onSaved={sheet.retry} />
  }

  const grades = new Map()
  for (const student of sheet.data.students) {
    for (const grade of gradesFromSummary(student)) {
      const key = student.studentId + ':' + grade.evaluationId
      grades.set(key, { ...grade, studentId: student.studentId })
    }
  }
  for (const [key, grade] of Object.entries(overrides)) grades.set(key, grade)
  const rows = buildGradeRows(roster, evaluations, [...grades.values()])
  const pending = rows.reduce((count, row) => count + row.pending, 0)
  const filtered = rows.filter((row) => {
    if (filter === 'pending') return row.pending > 0
    if (filter === 'risk') return row.average !== null && row.average < PASS_THRESHOLD
    return true
  })

  async function saveGrade(student, evaluation, score) {
    try {
      const grade = { studentId: student._id, evaluationId: evaluation._id, score }
      await api.academic.recordGrade({ ...grade, period })
      const key = student._id + ':' + evaluation._id
      setOverrides((current) => ({ ...current, [key]: grade }))
      setFeedback({ text: 'Nota guardada para ' + student.name + '.' })
      return true
    } catch (error) {
      setFeedback({ error: true, text: error.message || 'No se pudo guardar la nota de ' + student.name + '.' })
      return false
    }
  }

  return (
    <>
      <section className="workspace-panel workspace-pad">
        <div className="workspace-heading-row">
          <div>
            <h2>{canEdit ? 'Libro de notas' : 'Notas registradas'}</h2>
            <p className="workspace-muted">{roster.length} estudiantes · {pending} notas pendientes</p>
          </div>
          <label className="workspace-field">
            <span>Mostrar estudiantes</span>
            <select name="filtro" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">Todos</option>
              <option value="pending">Con notas pendientes</option>
              <option value="risk">Promedio menor a {PASS_THRESHOLD}</option>
            </select>
          </label>
        </div>
        {canEdit && (
          <p id="grade-edit-help" className="workspace-muted workspace-help">
            Escribe una nota de 0 a 20. Enter guarda y avanza. Tab recorre las celdas y Esc cancela la edición.
          </p>
        )}
        {canEdit && <div className="workspace-actions">
          <EvaluationSetup courseId={courseId} subjectId={subjectId} onSaved={sheet.retry} initial={false} />
        </div>}
        <p className="workspace-muted workspace-help">El promedio parcial usa el peso de las notas registradas.</p>
        {evaluations.length > 1 && <p className="workspace-muted workspace-grade-scroll-hint">Desliza la tabla para ver más evaluaciones.</p>}
        <div aria-live="polite" className="workspace-feedback" data-error={feedback?.error || undefined}>{feedback?.text}</div>
      </section>
      {filtered.length ? (
        <GradeGrid rows={filtered} evaluations={evaluations} onCommit={canEdit ? saveGrade : undefined} studentId={studentId} />
      ) : <EmptyState title="No hay estudiantes para este filtro" actionLabel="Ver todos" onAction={() => setFilter('all')} />}
    </>
  )
}
