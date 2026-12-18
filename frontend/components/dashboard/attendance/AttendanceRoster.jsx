'use client'

import { ATTENDANCE_STATUS, ATTENDANCE_STATUS_ORDER } from '@/lib/constants.js'

export function AttendanceRoster({ students, marks, onMark, onMarkPending, disabled }) {
  function handleShortcut(event) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const status = ATTENDANCE_STATUS_ORDER.find((item) => ATTENDANCE_STATUS[item].short.toLowerCase() === event.key.toLowerCase())
    const row = event.target.closest('[data-student]')
    if (!status || !row) return
    event.preventDefault()
    onMark(row.dataset.student, status)
    row.nextElementSibling?.querySelector('button')?.focus()
  }

  return (
    <section className="workspace-panel workspace-pad workspace-stack">
      <div className="workspace-heading-row">
        <div>
          <h2>Lista de asistencia</h2>
          {!disabled && <p className="workspace-help workspace-muted">Enfoca una marca y usa P, T, F o J para registrar y avanzar.</p>}
        </div>
        {onMarkPending && !disabled && <button type="button" className="workspace-button" onClick={onMarkPending}>Marcar pendientes como presentes</button>}
      </div>
      <ul className="workspace-course-list workspace-roster" onKeyDown={handleShortcut}>
        {students.map((student) => {
          const currentStatus = marks[student._id]
          return (
            <li key={student._id} data-student={student._id}>
              <div>
                <strong>{student.name}</strong>
                <p className="workspace-muted">{student.code}{!currentStatus && ' · Pendiente'}</p>
              </div>
              {disabled ? <span>{ATTENDANCE_STATUS[currentStatus]?.label || 'Pendiente'}</span> : (
                <div className="workspace-actions workspace-marks" role="group" aria-label={'Asistencia de ' + student.name}>
                  {ATTENDANCE_STATUS_ORDER.map((status) => (
                    <button key={status} type="button" className="workspace-button" data-mark={status}
                      aria-pressed={currentStatus === status} onClick={() => onMark(student._id, status)}>
                      {ATTENDANCE_STATUS[status].label}
                    </button>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
