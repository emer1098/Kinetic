const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })
const excelMimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export async function buildExcelReport({ title, metadata, columns, rows }) {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Kinetic EduControl'

  const headerNumber = metadata.length + 3
  const sheet = workbook.addWorksheet(title, { views: [{ state: 'frozen', xSplit: 2, ySplit: headerNumber }] })
  const width = columns.length
  sheet.columns = columns.map(({ label, width: columnWidth }) => ({
    width: columnWidth ?? Math.max(14, Math.min(label.length + 4, 28)),
  }))

  sheet.mergeCells(1, 1, 1, width)
  const heading = sheet.getCell('A1')
  heading.value = title
  heading.fill = fill('FF123047')
  heading.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 18 }
  heading.alignment = { vertical: 'middle', indent: 1 }
  sheet.getRow(1).height = 35

  metadata.forEach(([label, value], index) => {
    const row = sheet.getRow(index + 2)
    row.getCell(1).value = label
    row.getCell(1).font = { bold: true, color: { argb: 'FF123047' } }
    sheet.mergeCells(row.number, 2, row.number, width)
    row.getCell(2).value = value
    row.alignment = { vertical: 'middle', wrapText: true }
    row.height = 28
  })

  const header = sheet.getRow(headerNumber)
  header.values = columns.map(({ label }) => label)
  const headerLines = columns.map(({ label }, index) => Math.ceil(label.length / (sheet.getColumn(index + 1).width - 4)))
  header.height = Math.max(39, 14 * Math.max(...headerLines) + 9)
  header.eachCell((cell, index) => {
    cell.fill = fill('FF17574F')
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }
    cell.alignment = { vertical: 'middle', horizontal: index > 2 ? 'center' : 'left', wrapText: true }
  })

  for (const values of rows) {
    const row = sheet.addRow(values)
    row.height = Math.max(30, 14 * Math.ceil(String(values[1] ?? '').length / (sheet.getColumn(2).width - 4)))
    columns.forEach(({ format, minimum }, index) => {
      const cell = row.getCell(index + 1)
      cell.fill = fill(row.number % 2 === 0 ? 'FFF0F5F8' : 'FFFFFFFF')
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFD0DCE6' } } }
      cell.alignment = { vertical: 'middle', horizontal: index > 1 ? 'center' : 'left', wrapText: true }
      if (format) cell.numFmt = format
      if (typeof cell.value === 'number' && cell.value < minimum) {
        cell.fill = fill('FFFFE8E5')
        cell.font = { color: { argb: 'FF992724' }, bold: true }
      }
    })
  }

  sheet.autoFilter = { from: { row: headerNumber, column: 1 }, to: { row: headerNumber + rows.length, column: width } }
  return workbook.xlsx.writeBuffer()
}

export async function downloadExcelReport(filename, report) {
  const file = new Blob([await buildExcelReport(report)], { type: excelMimeType })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').slice(0, 150) + '.xlsx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
