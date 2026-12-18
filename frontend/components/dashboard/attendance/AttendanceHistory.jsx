'use client'

import Link from 'next/link'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { formatShortDate, groupAttendanceByDate } from '@/lib/academics.js'
import { getSectionPath } from '@/lib/routes.js'

export function AttendanceHistory({ records, courseId }) {
  const sessions = groupAttendanceByDate(records)
  if (sessions.length === 0) return <EmptyState title="Todavía no hay sesiones registradas" description="Las fechas con marcas guardadas aparecerán aquí." />

  return (
    <section className="workspace-panel workspace-pad workspace-stack">
      <h2>Historial de sesiones</h2>
      <ul className="workspace-course-list">
        {sessions.map((session) => (
          <li key={session.date}>
            <div>
              <strong>{formatShortDate(session.date)}</strong>
              <p className="workspace-muted">{session.topic} · {session.records.length} marcas</p>
            </div>
            <Link className="workspace-button" href={getSectionPath('attendance', { curso: courseId, fecha: session.date })}>
              Abrir sesión
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
