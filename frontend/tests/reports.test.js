import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAttendanceReport, buildGradeRows, toCsv } from '../lib/reports.js'
import { getSectionPath, getSectionsForRole, isSectionAllowed } from '../lib/routes.js'
import { isCalendarDate } from '../lib/academics.js'

const roster = [{ _id: 'alice' }, { _id: 'bea' }]

test('la planilla conserva el cero y omite notas ajenas a la asignatura y matrícula', () => {
  const evaluations = [{ _id: 'practice', weight: 0.2 }, { _id: 'exam', weight: 0.8 }]
  const rows = buildGradeRows(roster, evaluations, [
    { studentId: 'alice', evaluationId: 'practice', score: 0 },
    { studentId: 'alice', evaluationId: 'exam', score: 10 },
    { studentId: 'alice', evaluationId: 'other-subject', score: 20 },
    { studentId: 'other-student', evaluationId: 'exam', score: 20 },
  ])
  assert.equal(rows[0].average, 8)
  assert.equal(rows[0].pending, 0)
  assert.equal(rows[0].scores.get('practice').score, 0)
  assert.equal(rows[1].average, null)
  assert.equal(rows[1].pending, 2)
})

test('el reporte cuenta marcas de la matrícula dentro de los límites de fecha', () => {
  const result = buildAttendanceReport(roster, [
    { studentId: 'alice', date: '2026-11-25T00:00:00Z', status: 'late' },
    { studentId: 'alice', date: '2026-11-26T00:00:00Z', status: 'absent' },
    { studentId: 'bea', date: '2026-11-24T00:00:00Z', status: 'present' },
    { studentId: 'other-student', date: '2026-11-25T00:00:00Z', status: 'present' },
  ], '2026-11-25', '2026-11-26')
  assert.equal(result.days, 2)
  assert.equal(result.summary.rate, 50)
  assert.equal(result.rows[1].summary.total, 0)
})

test('CSV preserva notas cero, comillas y texto que empieza con operadores', () => {
  assert.equal(toCsv([['A, "B"', 0, null, '=texto']]).slice(1), '"A, ""B""","0","","\'=texto"')
})

test('la navegación conserva curso, asignatura y estudiante en el enlace de revisión', () => {
  assert.equal(getSectionPath('grades', { curso: 'A & B', asignatura: 'x', estudiante: 'y', fecha: '' }),
    '/calificaciones?curso=A+%26+B&asignatura=x&estudiante=y')
  assert.ok(getSectionsForRole('docente').some(({ id }) => id === 'reports'))
  assert.ok(!getSectionsForRole('estudiante').some(({ id }) => id === 'reports'))
})

test('las fechas de sesión rechazan días inexistentes', () => {
  assert.equal(isCalendarDate('2026-02-30'), false)
  assert.equal(isCalendarDate('2024-02-29'), true)
})

test('el administrador gestiona cuentas y cursos y el docente registra asistencia', () => {
  assert.equal(isSectionAllowed('user-management', 'admin'), true)
  assert.equal(isSectionAllowed('grades', 'admin'), true)
  assert.equal(isSectionAllowed('attendance', 'admin'), false)
  assert.equal(isSectionAllowed('courses', 'admin'), true)
  assert.equal(getSectionPath('courses'), '/cursos')
  assert.equal(isSectionAllowed('courses', 'docente'), false)
  assert.equal(isSectionAllowed('courses', 'estudiante'), false)
  assert.equal(isSectionAllowed('attendance', 'docente'), true)
  assert.equal(isSectionAllowed('my-record', 'docente'), false)
  assert.equal(isSectionAllowed('grades', 'docente'), true)
  assert.equal(isSectionAllowed('user-management', 'docente'), false)
  assert.equal(isSectionAllowed('my-record', 'estudiante'), true)
  assert.equal(isSectionAllowed('grades', 'estudiante'), false)
  assert.equal(getSectionPath('enrollment'), '/matricula')
  assert.equal(isSectionAllowed('enrollment', 'estudiante'), true)
  assert.equal(isSectionAllowed('enrollment', 'admin'), false)
  assert.equal(isSectionAllowed('enrollment', 'docente'), false)
})
