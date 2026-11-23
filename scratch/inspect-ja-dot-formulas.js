import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspectJaAndDot() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  // 1. Inspect 'dot' in model file
  const wsDot = wb.getWorksheet('dot')
  console.log('--- MODEL FILE "dot" COLUMNS (Row 1): ---')
  wsDot.getRow(1).eachCell((cell, colNumber) => {
    console.log(`Col ${colNumber} (${cell.address}): ${cell.value}`)
  })
  console.log('--- MODEL FILE "dot" ROW 2 SAMPLE: ---')
  wsDot.getRow(2).eachCell((cell, colNumber) => {
    const f = cell.formula || (cell.value && cell.value.formula)
    console.log(`Col ${colNumber}: val=${JSON.stringify(cell.value)} formula=${f || 'none'}`)
  })

  // 2. Inspect 'JA' in model file
  const wsJa = wb.getWorksheet('JA')
  console.log('\n--- MODEL FILE "JA" COLUMNS & FORMULAS (Row 1 & Row 2): ---')
  const row1Ja = wsJa.getRow(1)
  const row2Ja = wsJa.getRow(2)

  for (let c = 1; c <= wsJa.columnCount; c++) {
    const colName = row1Ja.getCell(c).value
    const cell2 = row2Ja.getCell(c)
    const f = cell2.formula || (cell2.value && cell2.value.formula)
    const val = cell2.value && cell2.value.result !== undefined ? cell2.value.result : cell2.value
    console.log(`Col ${c} [${colName}]: val=${JSON.stringify(val)} formula=${f || 'none'}`)
  }

  // 3. Inspect Raw Asistencia in detail
  const astRaw = new ExcelJS.Workbook()
  await astRaw.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const wsAst = astRaw.worksheets[0]
  console.log(`\n--- RAW ASISTENCIA (rowCount=${wsAst.rowCount}): ---`)
  for (let r = 1; r <= 5; r++) {
    const vals = wsAst.getRow(r).values
    console.log(`Row ${r}:`, JSON.stringify(Array.isArray(vals) ? vals.slice(1, 20) : vals))
  }
}

inspectJaAndDot().catch(console.error)
