import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspectJaRows() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelFile)

  const wsJa = wb.getWorksheet('JA')
  console.log('JA Row 1 values:', JSON.stringify(wsJa.getRow(1).values))
  console.log('JA Row 2 values:', JSON.stringify(wsJa.getRow(2).values))
  console.log('JA Row 3 values:', JSON.stringify(wsJa.getRow(3).values))

  console.log('\n--- FORMULAS IN ROW 3 of JA: ---')
  wsJa.getRow(3).eachCell((cell, colNumber) => {
    const header = wsJa.getRow(2).getCell(colNumber).value || wsJa.getRow(1).getCell(colNumber).value
    const f = cell.formula || (cell.value && cell.value.formula)
    const res = cell.value && cell.value.result !== undefined ? cell.value.result : cell.value
    console.log(`Col ${colNumber} [${header}]: formula = ${f || 'none'} | result = ${JSON.stringify(res)}`)
  })
}

inspectJaRows().catch(console.error)
