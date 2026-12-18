import { summarizeAttendance, weightedByEvaluationWeights } from './academics.js'

export function buildGradeRows(roster, evaluations, grades) {
  const evaluationIds = new Set(evaluations.map(({ _id }) => String(_id)))
  const byStudent = new Map()
  for (const grade of grades) {
    if (!evaluationIds.has(String(grade.evaluationId))) continue
    const key = String(grade.studentId)
    if (!byStudent.has(key)) byStudent.set(key, new Map())
    byStudent.get(key).set(String(grade.evaluationId), grade)
  }
  return roster.map((student) => {
    const scores = byStudent.get(String(student._id)) || new Map()
    return {
      student,
      scores,
      average: weightedByEvaluationWeights([...scores.values()], evaluations),
      pending: evaluations.length - scores.size,
    }
  })
}

export function buildAttendanceReport(roster, attendance, from = '', to = '') {
  const byStudent = new Map(roster.map(({ _id }) => [String(_id), []]))
  const dates = new Set()
  for (const record of attendance) {
    const date = String(record.date || '').slice(0, 10)
    const records = byStudent.get(String(record.studentId))
    if (!date || !records || (from && date < from) || (to && date > to)) continue
    records.push(record)
    dates.add(date)
  }
  const rows = roster.map((student) => ({
    student,
    summary: summarizeAttendance(byStudent.get(String(student._id))),
  }))
  const summary = summarizeAttendance([...byStudent.values()].flat())
  return { rows, summary, days: dates.size }
}

export function toCsv(rows) {
  return '﻿' + rows.map((row) => row.map((value) => {
    let field = String(value ?? '')
    if (typeof value === 'string' && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(field)) field = "'" + field
    return '"' + field.replaceAll('"', '""') + '"'
  }).join(',')).join('\r\n')
}

export function downloadCsv(filename, rows) {
  const file = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
