import ExcelJS from 'exceljs'
import path from 'node:path'

async function verifyPivot1Counts() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  const wsJa = wb.getWorksheet('JA')
  const counts = {}
  let totalMatches = 0

  for (let r = 3; r <= wsJa.rowCount; r++) {
    const row = wsJa.getRow(r)
    const permiso = String(row.getCell(6).value || '').trim()
    const jj = String(row.getCell(21).value || '').trim()
    const zona = String(row.getCell(32).value && row.getCell(32).value.result !== undefined ? row.getCell(32).value.result : row.getCell(32).value || '').trim()
    const fechaVal = row.getCell(5).value
    const fecha = fechaVal instanceof Date ? fechaVal.toISOString().slice(0, 10) : String(fechaVal || '').slice(0, 10)

    if (permiso.toLowerCase() === 'ninguno' && jj === 'M') {
      totalMatches++
      const key = `${zona} | ${fecha}`
      counts[key] = (counts[key] || 0) + 1
    }
  }

  console.log(`Total rows with Permiso='Ninguno' and JJ='M':`, totalMatches)
  console.log('Breakdown by Zona and Fecha:')
  console.table(counts)
}

verifyPivot1Counts().catch(console.error)
