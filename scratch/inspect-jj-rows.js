import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspectJJRows() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  const wsJa = wb.getWorksheet('JA')
  const headers = wsJa.getRow(2).values

  console.log('--- 5 ROWS WHERE JJ === "M" IN JA SHEET ---')
  let count = 0
  for (let r = 3; r <= wsJa.rowCount && count < 5; r++) {
    const row = wsJa.getRow(r)
    const jjVal = row.getCell(21).value
    if (jjVal === 'M') {
      count++
      console.log(`\nRow ${r}:`)
      for (let c = 1; c <= wsJa.columnCount; c++) {
        const val = row.getCell(c).value
        const f = row.getCell(c).formula || (val && val.formula)
        const res = val && val.result !== undefined ? val.result : val
        if (res !== null && res !== undefined && res !== '') {
          console.log(`  Col ${c} (${headers[c]}): ${JSON.stringify(res)}${f ? ' [formula=' + f + ']' : ''}`)
        }
      }
    }
  }

  // Also check raw Asistencia for those same rows or where Tipo has 'M'
  const astRaw = new ExcelJS.Workbook()
  await astRaw.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const wsAst = astRaw.worksheets[0]
  console.log('\n--- RAW ASISTENCIA HEADERS ROW 2: ---')
  for (let c = 1; c <= wsAst.columnCount; c++) {
    console.log(`Col ${c}: ${wsAst.getRow(2).getCell(c).value}`)
  }
}

inspectJJRows().catch(console.error)
