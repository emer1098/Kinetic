'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { PageHeader } from '@/components/ui/PageHeader.jsx'
import { EmptyState } from '@/components/ui/EmptyState.jsx'
import { api } from '@/services/api.js'
import { useAcademicResource } from '@/lib/use-academic-resource.js'
import { ATTENDANCE_STATUS, ATTENDANCE_STATUS_ORDER, PASS_THRESHOLD } from '@/lib/constants.js'
import { getSectionPath } from '@/lib/routes.js'
import { downloadExcelReport } from '@/lib/excel-report.js'
import { buildAttendanceReport, buildGradeRows } from '@/lib/reports.js'
import { isCalendarDate } from '@/lib/academics.js'
import { CourseSelect, ResourceState } from './AcademicControls.jsx'

const decimals = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 })

const studentColumns = [
  { label: 'Código', width: 17 },
  { label: 'Estudiante', width: 44 },
]

function ExportButton({ disabled, filename, report }) {
  const [status, setStatus] = useState('')

  async function download() {
    setStatus('loading')
    try {
      await downloadExcelReport(filename, report())
      setStatus('')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="workspace-stack">
      <button type="button" className="workspace-button workspace-primary" disabled={disabled || status === 'loading'} onClick={download}>
        {status === 'loading' ? 'Preparando Excel…' : 'Descargar Excel'}
      </button>
      {status === 'error' && <p className="workspace-field-error" role="alert">No se pudo descargar el reporte. Intenta de nuevo.</p>}
    </div>
  )
}

function ReportCell({ label, risk, children }) {
  return (
    <td role="cell" data-risk={risk || undefined}>
      <span className="workspace-mobile-label" aria-hidden="true">{label}</span>
      {children}
    </td>
  )
}

export function ReportsModule({ courses, courseId, role, onContextChange, requestedSubject, requestedKind, from, to, period }) {
  const loadReport = useCallback(() => api.academic.courseReport(courseId, period).then(({ data }) => data), [courseId, period])
  const report = useAcademicResource(courseId && courseId + ':' + period, loadReport)
  const data = report.data
  const canReadAttendance = role === 'docente'
  const kind = !canReadAttendance || requestedKind === 'notas' ? 'notas' : 'asistencia'
  const subjects = data?.subjects ?? []
  const subjectId = requestedSubject ? subjects.find(({ _id }) => _id === requestedSubject)?._id || '' : subjects[0]?._id || ''
  const invalidRange = kind === 'asistencia' && (
    (from && !isCalendarDate(from)) || (to && !isCalendarDate(to)) || (from && to && from > to)
  )

  return (
    <div className="workspace-stack">
      <PageHeader title={canReadAttendance ? 'Reportes académicos' : 'Reporte de calificaciones'} subtitle="Revisa los registros del curso y descarga los resultados en Excel." />
      <section className="workspace-panel workspace-pad workspace-fields" aria-label="Filtros del reporte">
        <CourseSelect courses={courses} courseId={courseId} onChange={(curso) => onContextChange({ curso, tipo: kind })} />
        {canReadAttendance && (
          <label className="workspace-field">
            <span>Tipo de reporte</span>
            <select name="tipo" value={kind} onChange={(event) => onContextChange({ curso: courseId, tipo: event.target.value })}>
              <option value="asistencia">Asistencia</option>
              <option value="notas">Calificaciones</option>
            </select>
          </label>
        )}
        {kind === 'asistencia' && courseId && (
          <>
            <label className="workspace-field">
              <span>Desde</span>
              <input type="date" name="desde" value={from} onChange={(event) => onContextChange({ curso: courseId, tipo: kind, desde: event.target.value, hasta: to })} />
            </label>
            <label className="workspace-field">
              <span>Hasta</span>
              <input type="date" name="hasta" value={to} onChange={(event) => onContextChange({ curso: courseId, tipo: kind, desde: from, hasta: event.target.value })} />
            </label>
            {(from || to) && (
              <button type="button" className="workspace-button" onClick={() => onContextChange({ curso: courseId, tipo: kind })}>Limpiar fechas</button>
            )}
          </>
        )}
        {kind === 'notas' && subjects.length > 0 && (
          <label className="workspace-field">
            <span>Asignatura</span>
            <select name="asignatura" value={subjectId} onChange={(event) => onContextChange({ curso: courseId, tipo: kind, asignatura: event.target.value })}>
              <option value="" disabled>Seleccionar asignatura</option>
              {subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name}</option>)}
            </select>
          </label>
        )}
      </section>
      {invalidRange && <p role="alert" className="workspace-panel workspace-notice workspace-notice-error">Elige un rango de fechas válido. La fecha inicial debe ser anterior o igual a la fecha final.</p>}
      <ResourceState resource={report} loadingLabel="Cargando datos del reporte…" />
      {!courseId && <EmptyState title="Selecciona un curso" description="Verás los registros de sus estudiantes matriculados." />}
      {data && !invalidRange && (
        !data.roster.length ? (
          <div className="workspace-panel workspace-pad workspace-heading-row">
            <p>Este curso aún no tiene estudiantes matriculados en {data.period}.</p>
          </div>
        ) : kind === 'asistencia' ? (
          <AttendanceReport data={data} from={from} to={to} />
        ) : subjectId ? (
          <GradesReport data={data} subjectId={subjectId} />
        ) : <EmptyState title={subjects.length ? 'Selecciona una asignatura válida' : 'Este curso aún no tiene asignaturas'} />
      )}
    </div>
  )
}

function AttendanceReport({ data, from, to }) {
  const { rows, summary, days } = buildAttendanceReport(data.roster, data.attendance, from, to)
  const statusColumns = ATTENDANCE_STATUS_ORDER.map((status) => ATTENDANCE_STATUS[status].label)
  const total = summary.total
  const filename = ['asistencia', data.course.name, data.period].join('-')

  function excelReport() {
    return {
      title: 'Asistencia',
      metadata: [
        ['Curso', data.course.name],
        ['Periodo', data.period],
        ['Fechas', [from && ('Desde ' + from), to && ('Hasta ' + to)].filter(Boolean).join(' · ') || 'Todas las fechas'],
      ],
      columns: [
        ...studentColumns,
        ...statusColumns.map((label) => ({ label })),
        { label: 'Marcas' },
        { label: 'Asistencia', width: 16, format: '0%' },
      ],
      rows: rows.map(({ student, summary: item }) => [
        student.code, student.name, ...ATTENDANCE_STATUS_ORDER.map((status) => item[status]),
        item.total, item.total ? item.rate / 100 : null,
      ]),
    }
  }

  return (
    <>
      <section className="workspace-panel workspace-pad workspace-stack">
        <div className="workspace-heading-row">
          <div>
            <h2>Asistencia · {data.course.name}</h2>
            <p className="workspace-muted">Matrícula {data.period} · {days} {days === 1 ? 'fecha con registros' : 'fechas con registros'}</p>
          </div>
          <ExportButton disabled={!total} filename={filename} report={excelReport} />
        </div>
        <p className="workspace-help workspace-muted">
          Las fechas filtran las marcas guardadas. El porcentaje cuenta presentes y tardanzas sobre el total registrado.
        </p>
        {total > 0 && (
          <div className="workspace-distribution">
            <div className="workspace-bar" aria-hidden="true">
              {ATTENDANCE_STATUS_ORDER.filter((status) => summary[status] > 0).map((status) => (
                <span key={status} data-status={status} style={{ flexGrow: summary[status] }} />
              ))}
            </div>
            <ul className="workspace-legend" aria-label="Distribución de las marcas">
              {ATTENDANCE_STATUS_ORDER.map((status) => (
                <li key={status}><i aria-hidden="true" data-status={status} />{ATTENDANCE_STATUS[status].label} <strong>{summary[status]}</strong></li>
              ))}
            </ul>
          </div>
        )}
        <Link href={getSectionPath('attendance', { curso: data.course._id, vista: 'historial' })} className="workspace-text-link">Abrir historial de asistencia →</Link>
      </section>
      {total ? (
        <div className="workspace-panel workspace-table-scroll" role="region" aria-label="Resultados de asistencia" tabIndex={0}>
          <table className="workspace-table workspace-report-table" role="table">
            <thead role="rowgroup"><tr role="row"><th scope="col">Estudiante</th>{statusColumns.map((label) => <th scope="col" key={label}>{label}</th>)}<th scope="col">Asistencia</th></tr></thead>
            <tbody role="rowgroup">
              {rows.map(({ student, summary: item }) => (
                <tr key={student._id} role="row">
                  <th scope="row" role="rowheader">{student.name}<small>{student.code}</small></th>
                  {ATTENDANCE_STATUS_ORDER.map((status) => (
                    <ReportCell key={status} label={ATTENDANCE_STATUS[status].label}>{item.total ? item[status] : '—'}</ReportCell>
                  ))}
                  <ReportCell label="Asistencia">{item.total ? item.rate + '%' : 'Sin marcas'}</ReportCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title="No hay marcas de asistencia en estas fechas" description="Cambia el rango o registra una sesión en Asistencia." />}
    </>
  )
}

function GradesReport({ data, subjectId }) {
  const subject = data.subjects.find(({ _id }) => _id === subjectId)
  const evaluations = data.evaluations.filter((item) => item.subjectId === subjectId)
  const rows = buildGradeRows(data.roster, evaluations, data.grades)
  const recorded = rows.reduce((count, row) => count + row.scores.size, 0)
  const pending = rows.reduce((count, row) => count + row.pending, 0)
  const lowAverage = rows.filter(({ average }) => average !== null && average < PASS_THRESHOLD).length
  const subjectCode = subject.code === 'CURSO-' + data.course._id ? '' : subject.code
  const filename = ['calificaciones', data.course.name, subjectCode || subject.name, data.period].join('-')
  const gradeContext = { curso: data.course._id, asignatura: subjectId }

  function excelReport() {
    return {
      title: 'Calificaciones',
      metadata: [
        ['Curso', data.course.name],
        ['Periodo', data.period],
        ['Asignatura', subject.name + (subjectCode ? ' · ' + subjectCode : '')],
      ],
      columns: [
        ...studentColumns,
        ...evaluations.map(({ title, weight }) => ({ label: title + ' (' + decimals.format(weight * 100) + ' %)', format: '0.00' })),
        { label: 'Promedio parcial', format: '0.00', minimum: PASS_THRESHOLD },
        { label: 'Notas pendientes', width: 20 },
      ],
      rows: rows.map(({ student, scores, average, pending: missing }) => [
        student.code, student.name, ...evaluations.map(({ _id }) => scores.get(String(_id))?.score ?? null), average, missing,
      ]),
    }
  }

  return (
    <>
      <section className="workspace-panel workspace-pad workspace-stack">
        <div className="workspace-heading-row">
          <div>
            <h2>Calificaciones · {subject.name}</h2>
            <p className="workspace-muted">{data.course.name} · Matrícula {data.period}</p>
          </div>
          <ExportButton disabled={!evaluations.length} filename={filename} report={excelReport} />
        </div>
        <dl className="workspace-metrics">
          <div><dt>Notas registradas</dt><dd>{recorded}</dd></div>
          <div><dt>Notas pendientes</dt><dd>{pending}</dd></div>
          <div><dt>Promedio menor a {PASS_THRESHOLD}</dt><dd>{lowAverage}</dd></div>
        </dl>
        <p className="workspace-help workspace-muted">El promedio parcial usa el peso de las notas registradas. Una celda vacía indica una nota pendiente.</p>
        <Link href={getSectionPath('grades', gradeContext)} className="workspace-text-link">Ver calificaciones →</Link>
      </section>
      {evaluations.length ? (
        <div className="workspace-panel workspace-table-scroll" role="region" aria-label="Resultados de calificaciones" tabIndex={0}>
          <table className="workspace-table workspace-report-table" role="table">
            <thead role="rowgroup"><tr role="row"><th scope="col">Estudiante</th><th scope="col">Promedio parcial</th><th scope="col">Notas pendientes</th><th scope="col">Acción</th></tr></thead>
            <tbody role="rowgroup">
              {rows.map(({ student, average, pending: missing }) => (
                <tr key={student._id} role="row">
                  <th scope="row" role="rowheader">{student.name}<small>{student.code}</small></th>
                  <ReportCell label="Promedio parcial" risk={average !== null && average < PASS_THRESHOLD}>{average === null ? '—' : decimals.format(average)}</ReportCell>
                  <ReportCell label="Notas pendientes">{missing}</ReportCell>
                  <ReportCell label="Acción">
                    <Link className="workspace-text-link" href={getSectionPath('grades', { ...gradeContext, estudiante: student._id })} aria-label={'Consultar notas de ' + student.name}>Revisar notas</Link>
                  </ReportCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title="Todavía no hay evaluaciones para esta asignatura" />}
    </>
  )
}
