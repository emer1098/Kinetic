'use client'

import { useEffect, useRef } from 'react'
import { EditableCell } from '@/components/ui/EditableCell.jsx'
import { PASS_THRESHOLD } from '@/lib/constants.js'

const number = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 })

export function GradeGrid({ evaluations, rows, onCommit, studentId }) {
  const tableRef = useRef(null)

  useEffect(() => {
    if (!studentId) return
    const target = document.getElementById('calificacion-' + studentId)
    if (target) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'nearest' })
    }
  }, [studentId])

  function focusNext(rowIndex, colIndex) {
    tableRef.current?.rows[rowIndex + 2]?.cells[colIndex + 1]?.querySelector('input')?.focus()
  }

  return (
    <div className="workspace-panel workspace-table-scroll" tabIndex={0} role="region" aria-label="Libro de notas">
      <table className="workspace-table workspace-grade-table" ref={tableRef}>
        <thead>
          <tr>
            <th scope="col">Estudiante</th>
            {evaluations.map((evaluation) => (
              <th scope="col" key={evaluation._id}>
                {evaluation.title}<small>{number.format(evaluation.weight * 100)}%</small>
              </th>
            ))}
            <th scope="col">Promedio parcial</th>
            <th scope="col">Pendientes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ student, scores, average, pending }, rowIndex) => (
            <tr key={student._id} id={'calificacion-' + student._id} tabIndex={-1} data-selected={studentId === student._id || undefined}>
              <th scope="row">{student.name}<small>{student.code}</small></th>
              {evaluations.map((evaluation, colIndex) => {
                const score = scores.get(String(evaluation._id))?.score ?? null
                return (
                  <td key={evaluation._id}>
                    {onCommit ? (
                      <EditableCell value={score} label={student.name + ' · ' + evaluation.title}
                        onSave={(value) => onCommit(student, evaluation, value)}
                        onNext={() => focusNext(rowIndex, colIndex)} />
                    ) : score === null ? '—' : number.format(score)}
                  </td>
                )
              })}
              <td data-risk={average !== null && average < PASS_THRESHOLD || undefined}>{average === null ? '—' : number.format(average)}</td>
              <td>{pending}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
