import test from 'node:test'
import assert from 'node:assert/strict'
import ExcelJS from 'exceljs'
import { buildExcelReport } from '../lib/excel-report.js'

test('Excel conserva códigos, ceros, porcentajes y celdas pendientes con filtros', async () => {
  const columns = [
    { label: 'Código', width: 17 },
    { label: 'Estudiante', width: 44 },
    { label: 'Nota', format: '0.00', minimum: 10.5 },
    { label: 'Asistencia', format: '0%' },
  ]
  const output = await buildExcelReport({
    title: 'Calificaciones',
    metadata: [['Curso', 'Electrónica'], ['Periodo', '2026-II']],
    columns,
    rows: [['00042', '=Ejemplo', 0, 0.75], ['00043', 'Juana Pérez', null, null]],
  })
  const reopened = new ExcelJS.Workbook()
  await reopened.xlsx.load(output)
  const sheet = reopened.getWorksheet('Calificaciones')
  assert.equal(sheet.getCell('B2').value, 'Electrónica')
  assert.equal(sheet.getCell('A5').value, 'Código')
  assert.equal(sheet.getCell('A6').value, '00042')
  assert.equal(sheet.getCell('B6').type, ExcelJS.ValueType.String)
  assert.equal(sheet.getCell('B6').value, '=Ejemplo')
  assert.equal(sheet.getCell('C6').value, 0)
  assert.equal(sheet.getCell('C6').numFmt, '0.00')
  assert.equal(sheet.getCell('C6').fill.fgColor.argb, 'FFFFE8E5')
  assert.equal(sheet.getCell('D6').value, 0.75)
  assert.equal(sheet.getCell('D6').numFmt, '0%')
  assert.equal(sheet.getCell('C7').value, null)
  assert.equal(sheet.getColumn(2).width, 44)
  assert.equal(sheet.autoFilter, 'A5:D7')
  assert.equal(sheet.views[0].state, 'frozen')
})
