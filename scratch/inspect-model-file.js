import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspect() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  console.log('Inspecting model file:', modelFile)

  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  console.log('Worksheets in model file:', wb.worksheets.map(w => w.name))

  for (const ws of wb.worksheets) {
    console.log('\n========================================')
    console.log(`WORKSHEET: ${ws.name} (rowCount: ${ws.rowCount}, colCount: ${ws.columnCount})`)
    console.log('========================================')

    const row1 = ws.getRow(1)
    const row2 = ws.getRow(2)

    console.log('Row 1 (Headers):', JSON.stringify(row1.values))
    console.log('Row 2 values (first 25):', JSON.stringify(Array.isArray(row2.values) ? row2.values.slice(0, 25) : row2.values))

    ws.getRow(2).eachCell((cell, colNumber) => {
      const f = cell.formula || (cell.value && cell.value.formula)
      if (f) {
        console.log(`Col ${colNumber} [${row1.getCell(colNumber).value}] FORMULA:`, f)
      }
    })

    // If TD ZONA or TD ZONA-SUCURSAL, print rows 4 to 25
    if (ws.name.includes('TD')) {
      console.log('\nSample rows in', ws.name)
      for (let r = 4; r <= Math.min(35, ws.rowCount); r++) {
        const rowVals = ws.getRow(r).values
        if (rowVals && rowVals.length > 1) {
          console.log(`Row ${r}:`, JSON.stringify(rowVals.slice(1, 12)))
        }
      }
    }
  }

  console.log('\n========================================')
  console.log('INSPECTING RAW FILES:')
  console.log('========================================')

  const dotRaw = new ExcelJS.Workbook()
  await dotRaw.xlsx.readFile(path.resolve('data example/DOT 15-09-2026.XLSX'))
  console.log('Raw DOT Sheet 1 columns (Row 1):', JSON.stringify(dotRaw.worksheets[0].getRow(1).values))
  console.log('Raw DOT Row 2 sample:', JSON.stringify(dotRaw.worksheets[0].getRow(2).values.slice(1, 15)))

  const astRaw = new ExcelJS.Workbook()
  await astRaw.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  console.log('Raw Asistencia Sheet 1 columns (Row 1):', JSON.stringify(astRaw.worksheets[0].getRow(1).values))
  console.log('Raw Asistencia Row 2 sample:', JSON.stringify(astRaw.worksheets[0].getRow(2).values.slice(1, 15)))
}

inspect().catch(console.error)
