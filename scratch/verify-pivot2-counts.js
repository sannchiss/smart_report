import ExcelJS from 'exceljs'
import path from 'node:path'

async function verifyPivot2Counts() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  const wsJa = wb.getWorksheet('JA')
  const counts = {}
  let totalRows = 0

  for (let r = 3; r <= wsJa.rowCount; r++) {
    const row = wsJa.getRow(r)
    const zona = String(row.getCell(32).value && row.getCell(32).value.result !== undefined ? row.getCell(32).value.result : row.getCell(32).value || '').trim()
    const fechaVal = row.getCell(5).value
    const fecha = fechaVal instanceof Date ? fechaVal.toISOString().slice(0, 10) : String(fechaVal || '').slice(0, 10)

    if (zona) {
      totalRows++
      const key = `${zona} | ${fecha}`
      counts[key] = (counts[key] || 0) + 1
    }
  }

  console.log(`Total rows in JA with Zona:`, totalRows)
  console.log('Sample counts by Zona and Fecha:')
  console.table(Object.entries(counts).slice(0, 10))
}

verifyPivot2Counts().catch(console.error)
