'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { ATTENDANCE_STATUS } from '@/lib/constants.js'
import { formatShortDate, isCalendarDate, toDateInputValue } from '@/lib/academics.js'
import { getSectionPath } from '@/lib/routes.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { api } from '@/services/api.js'
import { AttendanceRoster } from './attendance/AttendanceRoster.jsx'
import { AttendanceHistory } from './attendance/AttendanceHistory.jsx'
import { CourseActions, CourseSelect, ResourceState } from './AcademicControls.jsx'

const loadHistory = (id) => api.academic.attendanceByCourseDate(id).then(({ data }) => data)

export function AttendanceModule({ courses, courseId, onContextChange, view, date, period }) {
  const loadWorkspace = useCallback(() => api.academic.courseWorkspace(courseId, period).then(({ data }) => data), [courseId, period])
  const workspace = useAcademicResource(courseId && courseId + ':' + period, loadWorkspace)
  const history = useAcademicResource(courseId && view === 'historial' ? courseId : '', loadHistory)
  const sessionDate = isCalendarDate(date) ? date : toDateInputValue()
  const [dirty, setDirty] = useState(false)
  const historyActive = view === 'historial'

  useEffect(() => {
    if (!dirty) return
    function warnUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    function confirmExit(event) {
      if (!window.confirm('Hay cambios de asistencia sin guardar. ¿Quieres salir de la sesión?')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    function warnLink(event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const link = event.target.closest?.('a[href]')
      if (!link || link.origin !== location.origin || link.target === '_blank') return
      if (link.pathname === location.pathname && link.search === location.search) return
      confirmExit(event)
    }
    function warnSearch(event) {
      if (event.target.matches('.workspace-search')) confirmExit(event)
    }
    window.addEventListener('beforeunload', warnUnload)
    document.addEventListener('click', warnLink, true)
    document.addEventListener('submit', warnSearch, true)
    return () => {
      window.removeEventListener('beforeunload', warnUnload)
      document.removeEventListener('click', warnLink, true)
      document.removeEventListener('submit', warnSearch, true)
    }
  }, [dirty])

  function changeContext(context) {
    if (!dirty || window.confirm('Hay cambios de asistencia sin guardar. ¿Quieres salir de la sesión?')) {
      setDirty(false)
      onContextChange(context)
    }
  }

  return (
    <div className="workspace-stack">
      <PageHeader title="Asistencia" subtitle="Marca la asistencia de una sesión o consulta las fechas registradas." />
      <section className="workspace-panel workspace-pad workspace-stack" aria-label="Configurar asistencia">
        <div className="workspace-fields">
          <CourseSelect courses={courses} courseId={courseId} onChange={(curso) => changeContext({ curso, vista: historyActive ? 'historial' : '' })} />
          {!historyActive && (
            <label className="workspace-field">
              <span>Fecha de la sesión</span>
              <input type="date" name="fecha" required value={sessionDate} onChange={(event) => {
                if (event.target.value) changeContext({ curso: courseId, fecha: event.target.value })
              }} />
            </label>
          )}
          {courseId && <CourseActions courseId={courseId} exclude="attendance"
            context={{ reports: historyActive ? {} : { desde: sessionDate, hasta: sessionDate } }} />}
        </div>
        {courseId && (
          <div className="workspace-actions" aria-label="Vistas de asistencia">
            <Link className="workspace-button" aria-current={!historyActive ? 'page' : undefined}
              href={getSectionPath('attendance', { curso: courseId, fecha: sessionDate })}>Tomar asistencia</Link>
            <Link className="workspace-button" aria-current={historyActive ? 'page' : undefined}
              href={getSectionPath('attendance', { curso: courseId, fecha: sessionDate, vista: 'historial' })}>Historial de sesiones</Link>
          </div>
        )}
      </section>
      <ResourceState resource={workspace} loadingLabel="Cargando lista de matriculados…" />
      {!courseId && <EmptyState title="Selecciona un curso" description="Kinetic abrirá la lista de estudiantes matriculados." />}
      {workspace.data && (historyActive ? (
        <>
          <ResourceState resource={history} loadingLabel="Cargando historial de sesiones…" />
          {history.data && <AttendanceHistory records={history.data} courseId={courseId} />}
        </>
      ) : workspace.data.roster.length > 0 ? (
        <Session key={courseId + ':' + period + ':' + sessionDate} course={workspace.data.course} date={sessionDate} period={period}
          roster={workspace.data.roster} onDirtyChange={setDirty} onRefreshRoster={workspace.retry} />
      ) : (
        <div className="workspace-panel workspace-pad workspace-heading-row">
          <p>Este curso aún no tiene estudiantes matriculados en {period}.</p>
          <button className="workspace-button" type="button" onClick={workspace.retry}>Actualizar matrícula</button>
        </div>
      ))}
    </div>
  )
}

function Session({ course, date, period, roster, onDirtyChange, onRefreshRoster }) {
  const load = useCallback(() => api.academic.attendanceByCourseDate(course._id, date).then(({ data }) => data), [course._id, date])
  const records = useAcademicResource(course._id + ':' + date, load)

  if (!records.data) return <ResourceState resource={records} loadingLabel="Cargando marcas de la sesión…" />
  return <SessionEditor course={course} date={date} period={period} roster={roster} records={records.data} onDirtyChange={onDirtyChange} onRefreshRoster={onRefreshRoster} />
}

function SessionEditor({ course, date, period, roster, records, onDirtyChange, onRefreshRoster }) {
  const [saved, setSaved] = useState(() => ({
    marks: Object.fromEntries(records.map(({ studentId, status }) => [studentId, status])),
    sessionNumber: String(records[0]?.sessionNumber ?? 1),
    topic: records[0]?.topic || '',
  }))
  const [draft, setDraft] = useState(saved)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const dialog = useRef(null)
  const counts = { present: 0, late: 0, absent: 0, excused: 0 }
  const savedCount = roster.filter(({ _id }) => Boolean(saved.marks[_id])).length
  const locked = savedCount === roster.length && !editing
  for (const student of roster) {
    if (draft.marks[student._id]) counts[draft.marks[student._id]] += 1
  }
  const pending = roster.length - Object.values(counts).reduce((total, count) => total + count, 0)
  const changed = draft.sessionNumber !== saved.sessionNumber || draft.topic !== saved.topic ||
    roster.some(({ _id }) => draft.marks[_id] !== saved.marks[_id])
  const validSessionNumber = /^[1-9]\d*$/.test(draft.sessionNumber) && Number.isSafeInteger(Number(draft.sessionNumber))

  useEffect(() => {
    onDirtyChange(changed || saving)
    return () => onDirtyChange(false)
  }, [changed, saving, onDirtyChange])

  function mark(studentId, status) {
    setDraft((current) => ({ ...current, marks: { ...current.marks, [studentId]: status } }))
  }

  function markPending() {
    setDraft((current) => ({
      ...current,
      marks: Object.fromEntries(roster.map(({ _id }) => [_id, current.marks[_id] || 'present'])),
    }))
  }

  function cancel() {
    setDraft(saved)
    setEditing(false)
    setNotice(null)
  }

  async function save() {
    if (saving || pending || !validSessionNumber) return
    setSaving(true)
    setNotice(null)
    try {
      await api.academic.saveAttendanceSession({
        courseId: course._id, period, date, sessionNumber: Number(draft.sessionNumber),
        topic: draft.topic.trim(),
        marks: roster.map(({ _id }) => ({ studentId: _id, status: draft.marks[_id] })),
      })
      setSaved(draft)
      setEditing(false)
      setNotice({ text: 'Asistencia guardada para ' + roster.length + ' estudiantes.' })
    } catch (error) {
      setNotice({
        error: true,
        rosterChanged: error.status === 409,
        text: error.status === 409 ? error.message : 'No pudimos confirmar el guardado. Conservamos tus marcas aquí para que puedas reintentar.',
      })
    } finally {
      dialog.current?.close()
      setSaving(false)
    }
  }

  return (
    <>
      <section className="workspace-panel workspace-pad workspace-stack">
        <div className="workspace-heading-row">
          <div>
            <h2>{course.name}</h2>
            <p className="workspace-muted">{formatShortDate(date)} · {roster.length} estudiantes</p>
          </div>
          {locked ? (
            <div className="workspace-actions">
              <span className="workspace-session-status" data-complete>Asistencia guardada</span>
              <button type="button" className="workspace-button" onClick={() => { setEditing(true); setNotice(null) }}>Editar asistencia</button>
            </div>
          ) : (
            <span className="workspace-session-status">{changed ? 'Cambios sin guardar' : savedCount ? 'Registro incompleto' : 'Sesión pendiente'}</span>
          )}
        </div>
        <div className="workspace-fields">
          <label className="workspace-field">
            <span>Número de sesión</span>
            <input type="number" name="sesion" min="1" step="1" required value={draft.sessionNumber}
              readOnly={locked || saving} onChange={(event) => setDraft({ ...draft, sessionNumber: event.target.value })} />
          </label>
          <label className="workspace-field workspace-field-wide">
            <span>Tema de la clase <span className="workspace-muted">(opcional)</span></span>
            <input name="tema" autoComplete="off" maxLength={200} value={draft.topic}
              readOnly={locked || saving} onChange={(event) => setDraft({ ...draft, topic: event.target.value })} />
          </label>
        </div>
        <dl className="workspace-metrics">
          <div><dt>Pendientes de marcar</dt><dd>{pending}</dd></div>
          <div><dt>Presentes</dt><dd>{counts.present}</dd></div>
          <div><dt>Tardanzas</dt><dd>{counts.late}</dd></div>
          <div><dt>Faltas</dt><dd>{counts.absent}</dd></div>
          <div><dt>Justificadas</dt><dd>{counts.excused}</dd></div>
        </dl>
      </section>

      <AttendanceRoster students={roster} marks={draft.marks} onMark={mark}
        onMarkPending={pending > 0 ? markPending : undefined} disabled={locked || saving} />

      <section className="workspace-panel workspace-pad workspace-heading-row">
        <div>
          <div aria-live="polite" className="workspace-feedback" data-error={notice?.error || undefined}>{notice?.text}</div>
          {!locked && <p className="workspace-muted">
            {pending ? 'Marca a todos los estudiantes para poder guardar.' :
              !validSessionNumber ? 'Ingresa un número de sesión mayor o igual a 1.' : 'Revisa las marcas antes de guardar.'}
          </p>}
        </div>
        {!locked && (
          <div className="workspace-actions">
            {notice?.rosterChanged && <button type="button" className="workspace-button" onClick={() => {
              if (window.confirm('Actualizar la matrícula descartará los cambios que todavía no guardaste. ¿Quieres continuar?')) onRefreshRoster()
            }}>Actualizar matrícula</button>}
            {(changed || editing) && <button type="button" className="workspace-button" disabled={saving} onClick={cancel}>Cancelar cambios</button>}
            <button type="button" className="workspace-button workspace-primary" disabled={saving || pending > 0 || !validSessionNumber}
              onClick={() => dialog.current.showModal()}>Guardar asistencia</button>
          </div>
        )}
      </section>

      <dialog className="workspace-dialog" ref={dialog} aria-labelledby="attendance-confirm-title" onCancel={(event) => { if (saving) event.preventDefault() }}>
        <h2 id="attendance-confirm-title">Guardar asistencia de la sesión</h2>
        <p>{course.name} · {formatShortDate(date)} · {roster.length} marcas</p>
        <ul className="workspace-confirm-counts">
          {Object.entries(counts).map(([status, count]) => <li key={status}>{ATTENDANCE_STATUS[status].label} <strong>{count}</strong></li>)}
        </ul>
        <div className="workspace-actions">
          <button type="button" className="workspace-button" disabled={saving} onClick={() => dialog.current.close()}>Volver a revisar</button>
          <button type="button" className="workspace-button workspace-primary" disabled={saving} onClick={save}>{saving ? 'Guardando…' : 'Confirmar guardado'}</button>
        </div>
      </dialog>
    </>
  )
}
