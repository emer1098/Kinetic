'use client'

import Link from 'next/link'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { CourseActions } from './AcademicControls.jsx'
import { getSectionPath } from '@/lib/routes.js'

export function ExecutiveDashboardView({ courses, user }) {
  if (user.role === 'admin') {
    return (
      <div className="workspace-stack">
        <PageHeader title="Administración académica" />
        <div className="workspace-task-grid">
          <Link href={getSectionPath('courses')} className="workspace-task">
            <h2>Gestionar cursos</h2>
            <p>Crea cursos y asígnalos a docentes.</p>
          </Link>
          <Link href={getSectionPath('user-management')} className="workspace-task">
            <h2>Gestionar cuentas</h2>
            <p>Administra el acceso de docentes, estudiantes y administradores.</p>
          </Link>
          <Link href={getSectionPath('grades')} className="workspace-task workspace-task-grades">
            <h2>Consultar calificaciones</h2>
            <p>Revisa las notas registradas y los promedios por asignatura.</p>
          </Link>
        </div>
      </div>
    )
  }

  const singleCourse = courses.length === 1 ? courses[0]._id : undefined

  return (
    <div className="workspace-stack">
      <PageHeader title="Panel docente" subtitle={user.name} />
      <div className="workspace-task-grid">
        <Link href={getSectionPath('grades', { curso: singleCourse })} className="workspace-task workspace-task-grades">
          <span className="workspace-task-mark" aria-hidden="true">✎</span>
          <h2>Ingresar notas</h2>
          <p>Selecciona la asignatura y registra las notas de cada evaluación.</p>
        </Link>
        <Link href={getSectionPath('attendance')} className="workspace-task workspace-task-attendance">
          <span className="workspace-task-mark" aria-hidden="true">✓</span>
          <h2>Tomar asistencia</h2>
          <p>Elige un curso y registra la asistencia de la sesión.</p>
        </Link>
      </div>

      <section className="workspace-panel workspace-pad" aria-labelledby="academic-courses">
        <h2 id="academic-courses">Mis cursos</h2>
        {courses.length === 0 ? <p className="workspace-muted">Tu cuenta todavía no tiene cursos vinculados. Solicita que revisen el perfil docente asociado a tu cuenta.</p> : (
          <ul className="workspace-course-list">
            {courses.map((course) => (
              <li key={course._id}>
                <strong>{course.name}</strong>
                <CourseActions courseId={course._id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
