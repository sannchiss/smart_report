import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspectPivotFilters() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  const wsJa = wb.getWorksheet('JA')
  console.log('--- JA VALUES FOR COL 21 (JJ) SAMPLE: ---')
  const jjVals = new Set()
  for (let r = 2; r <= Math.min(200, wsJa.rowCount); r++) {
    const val = wsJa.getRow(r).getCell(21).value
    const f = wsJa.getRow(r).getCell(21).formula || (val && val.formula)
    if (f) console.log(`Row ${r} Col 21 formula:`, f)
    if (val !== undefined && val !== null) jjVals.add(typeof val === 'object' && val.result !== undefined ? val.result : val)
  }
  console.log('Sample JJ values in JA:', Array.from(jjVals))

  console.log('\n--- TD ZONA ROWS 1 to 20: ---')
  const wsTd = wb.getWorksheet('TD ZONA')
  for (let r = 1; r <= 20; r++) {
    console.log(`Row ${r}:`, JSON.stringify(wsTd.getRow(r).values))
  }

  console.log('\n--- TD ZONA-SUCURSAL ROWS 1 to 20: ---')
  const wsTdZS = wb.getWorksheet('TD ZONA-SUCURSAL')
  for (let r = 1; r <= 20; r++) {
    console.log(`Row ${r}:`, JSON.stringify(wsTdZS.getRow(r).values))
  }
}

inspectPivotFilters().catch(console.error)
