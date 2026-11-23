import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspectJj() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  const wsJa = wb.getWorksheet('JA')
  console.log('JA Col 21 header (row 2):', wsJa.getRow(2).getCell(21).value)
  console.log('JA Col 21 row 1:', wsJa.getRow(1).getCell(21).value)

  // Check 10 rows of JA col 21
  for (let r = 3; r <= 15; r++) {
    const cell = wsJa.getRow(r).getCell(21)
    const f = cell.formula || (cell.value && cell.value.formula)
    const val = cell.value && cell.value.result !== undefined ? cell.value.result : cell.value
    console.log(`Row ${r}: Col 21 value=${JSON.stringify(val)} formula=${f || 'none'}`)
  }

  // Also check raw asistencia: what column does raw asistencia have around col 20-22?
  const astRaw = new ExcelJS.Workbook()
  await astRaw.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const wsAst = astRaw.worksheets[0]
  console.log('\nRaw Asistencia Row 2 columns around 18-25:')
  for (let c = 18; c <= 25; c++) {
    console.log(`Col ${c}: ${wsAst.getRow(2).getCell(c).value}`)
  }

  // Check how many rows have JJ = 'M' vs other values
  let mCount = 0
  let otherCount = 0
  const otherVals = new Set()
  for (let r = 3; r <= wsJa.rowCount; r++) {
    const cell = wsJa.getRow(r).getCell(21)
    const v = cell.value && cell.value.result !== undefined ? cell.value.result : cell.value
    if (v === 'M') mCount++
    else {
      otherCount++
      if (v) otherVals.add(v)
    }
  }
  console.log(`\nIn JA sheet: JJ='M': ${mCount}, other: ${otherCount}, other values:`, Array.from(otherVals))

  // And in Table 2 of TD ZONA (Row 19):
  // Let's see what filters Table 2 has!
  const wsTd = wb.getWorksheet('TD ZONA')
  console.log('\nTD ZONA rows 15-18 (filters for Table 2):')
  for (let r = 14; r <= 18; r++) {
    console.log(`Row ${r}:`, JSON.stringify(wsTd.getRow(r).values))
  }
}

inspectJj().catch(console.error)
