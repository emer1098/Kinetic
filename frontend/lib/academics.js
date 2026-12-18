/**
 * Funciones puras de cálculo académico reutilizadas por los módulos del dashboard.
 * Sin dependencias de React ni del DOM: fáciles de testear.
 */

import { GRADE_WEIGHTS, PASS_THRESHOLD } from './constants.js'

/** Promedio aritmético simple; devuelve null si no hay valores numéricos. */
export function average(values = []) {
  const nums = values.filter((v) => typeof v === 'number' && !Number.isNaN(v))
  if (nums.length === 0) return null
  return nums.reduce((acc, v) => acc + v, 0) / nums.length
}

/**
 * Promedio ponderado por tipo de evaluación a partir de los promedios de cada tipo.
 * @param {{practice?: number|null, task?: number|null, exam?: number|null, final?: number|null}} byType
 * @returns {number|null} nota final en escala 0-20, o null si no hay datos.
 */
export function weightedAverage(byType = {}) {
  let totalScore = 0
  let totalWeight = 0
  for (const [type, weight] of Object.entries(GRADE_WEIGHTS)) {
    const value = byType[type]
    if (typeof value === 'number' && !Number.isNaN(value)) {
      totalScore += value * weight
      totalWeight += weight
    }
  }
  if (totalWeight === 0) return null
  return Number((totalScore / totalWeight).toFixed(2))
}

export function isPassing(score) {
  return typeof score === 'number' && score >= PASS_THRESHOLD
}

/**
 * Extrae las calificaciones de un resumen de asignatura.
 * El backend expone `breakdown`; se mantiene `grades` como compatibilidad.
 */
export function gradesFromSummary(summaryItem = {}) {
  const source = Array.isArray(summaryItem?.breakdown)
    ? summaryItem.breakdown
    : Array.isArray(summaryItem?.grades)
      ? summaryItem.grades
      : []

  return source
    .filter((g) => g && g.evaluationId && typeof g.score === 'number' && !Number.isNaN(g.score))
    .map((g) => ({
      evaluationId: g.evaluationId,
      score: g.score,
      status: g.status ?? null,
      feedback: g.feedback ?? null,
    }))
}

/**
 * Promedio ponderado usando el peso real de cada evaluación del backend.
 * Mantiene consistencia con `grade.service.js` (pesos desde la BD, no fijos).
 */
export function weightedByEvaluationWeights(grades = [], evaluations = []) {
  const weightById = new Map(evaluations.map((e) => [String(e._id), Number(e.weight) || 0]))
  let totalScore = 0
  let totalWeight = 0

  for (const grade of grades) {
    const weight = weightById.get(String(grade.evaluationId)) || 0
    if (typeof grade.score === 'number' && !Number.isNaN(grade.score) && weight > 0) {
      totalScore += grade.score * weight
      totalWeight += weight
    }
  }

  return totalWeight > 0 ? Number((totalScore / totalWeight).toFixed(2)) : null
}

/**
 * Resumen de asistencia a partir de una lista de registros { status }.
 * @returns {{present:number,late:number,absent:number,excused:number,total:number,rate:number,atRisk:boolean}}
 */
export function summarizeAttendance(records = []) {
  const summary = { present: 0, late: 0, absent: 0, excused: 0, total: records.length, rate: 0, atRisk: false }
  for (const record of records) {
    if (record && Object.prototype.hasOwnProperty.call(summary, record.status)) {
      summary[record.status] += 1
    }
  }
  if (summary.total > 0) {
    summary.rate = Math.round(((summary.present + summary.late) / summary.total) * 100)
    summary.atRisk = summary.absent / summary.total > 0.3
  }
  return summary
}

/** Agrupa registros de asistencia por fecha (YYYY-MM-DD) para reconstruir sesiones. */
export function groupAttendanceByDate(records = []) {
  const groups = new Map()
  for (const record of records) {
    const raw = record?.date
    const key = raw ? new Date(raw).toISOString().slice(0, 10) : 'sin-fecha'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(record)
  }
  return Array.from(groups.entries())
    .map(([date, items]) => ({
      date,
      sessionNumber: items[0]?.sessionNumber ?? null,
      topic: items[0]?.topic || 'Sesión sin tema registrado',
      records: items,
      summary: summarizeAttendance(items),
    }))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
}

/** Formatea una fecha ISO a un texto corto legible (dd mmm yyyy). */
export function formatShortDate(value) {
  if (!value) return '—'
  let date
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    date = new Date(year, month - 1, day)
  } else {
    date = new Date(value)
  }
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

/** Normaliza una fecha a YYYY-MM-DD (input type=date). */
export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

export function toDateInputValue(value = new Date()) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Iniciales para avatares a partir de un nombre. */
export function initialsOf(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || 'U'
}
