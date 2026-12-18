import test from 'node:test'
import assert from 'node:assert/strict'

import {
  average,
  weightedAverage,
  isPassing,
  summarizeAttendance,
  groupAttendanceByDate,
  formatShortDate,
  initialsOf,
  toDateInputValue,
  gradesFromSummary,
  weightedByEvaluationWeights,
} from '../lib/academics.js'

test('average ignora valores no numéricos y devuelve null sin datos', () => {
  assert.equal(average([]), null)
  assert.equal(average(['x', null, undefined]), null)
  assert.equal(average([10, 20]), 15)
  assert.equal(average([10, 'x', 20]), 15)
})

test('weightedAverage respeta los pesos 20/20/30/30', () => {
  assert.equal(weightedAverage({ practice: 10, task: 10, exam: 10, final: 10 }), 10)
  assert.equal(weightedAverage({ practice: 20 }), 20)
  assert.equal(weightedAverage({ practice: 15, exam: 10 }), 12)
  assert.equal(weightedAverage({}), null)
})

test('isPassing usa el umbral 10.5', () => {
  assert.equal(isPassing(10.5), true)
  assert.equal(isPassing(10.4), false)
  assert.equal(isPassing(null), false)
})

test('summarizeAttendance calcula el quórum sobre presentes y tardes', () => {
  const summary = summarizeAttendance([
    { status: 'present' },
    { status: 'present' },
    { status: 'late' },
    { status: 'absent' },
  ])
  assert.equal(summary.total, 4)
  assert.equal(summary.present, 2)
  assert.equal(summary.late, 1)
  assert.equal(summary.absent, 1)
  assert.equal(summary.rate, 75)
})

test('groupAttendanceByDate reconstruye sesiones ordenadas por fecha desc', () => {
  const sessions = groupAttendanceByDate([
    { date: '2026-08-18', sessionNumber: 1, topic: 'Intro', status: 'present' },
    { date: '2026-08-18', sessionNumber: 1, topic: 'Intro', status: 'absent' },
    { date: '2026-08-20', sessionNumber: 2, topic: 'Pagos', status: 'present' },
  ])
  assert.equal(sessions.length, 2)
  assert.equal(sessions[0].date, '2026-08-20')
  assert.equal(sessions[1].date, '2026-08-18')
  assert.equal(sessions[1].summary.total, 2)
  assert.equal(sessions[1].summary.rate, 50)
})

test('initialsOf genera iniciales en mayúsculas', () => {
  assert.equal(initialsOf('Carlos Alberto Alvarado'), 'CA')
  assert.equal(initialsOf(''), 'U')
})

test('toDateInputValue normaliza a YYYY-MM-DD con componentes locales', () => {
  assert.equal(toDateInputValue(new Date(2026, 7, 18)), '2026-08-18')
  assert.equal(toDateInputValue('2026-08-18'), '2026-08-18')
  assert.equal(toDateInputValue('invalid'), '')
})

test('formatShortDate no desplaza la fecha para cadenas YYYY-MM-DD', () => {
  assert.match(formatShortDate('2026-08-18'), /18/)
  assert.equal(formatShortDate(''), '—')
  assert.equal(formatShortDate('invalid'), '—')
})

test('gradesFromSummary lee el contrato breakdown del backend', () => {
  const summary = {
    studentId: 's1',
    breakdown: [
      { evaluationId: 'e1', score: 16, status: 'on-time', feedback: null },
      { evaluationId: 'e2', score: 18 },
      { evaluationId: 'e3', score: 'invalido' },
    ],
  }
  const grades = gradesFromSummary(summary)
  assert.equal(grades.length, 2)
  assert.deepEqual(grades[0], { evaluationId: 'e1', score: 16, status: 'on-time', feedback: null })
  assert.deepEqual(gradesFromSummary({}), [])
})

test('weightedByEvaluationWeights usa los pesos reales de cada evaluación', () => {
  const evaluations = [
    { _id: 'e1', weight: 0.2 },
    { _id: 'e2', weight: 0.3 },
    { _id: 'e3', weight: 0.5 },
  ]
  const grades = [
    { evaluationId: 'e1', score: 10 },
    { evaluationId: 'e2', score: 15 },
    { evaluationId: 'e3', score: 20 },
  ]
  assert.equal(weightedByEvaluationWeights(grades, evaluations), 16.5)
  assert.equal(weightedByEvaluationWeights([], evaluations), null)
  assert.equal(weightedByEvaluationWeights([{ evaluationId: 'x', score: 10 }], evaluations), null)
})
