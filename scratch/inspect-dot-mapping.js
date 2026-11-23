import ExcelJS from 'exceljs'
import path from 'node:path'

async function inspectDotMapping() {
  const dotModel = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wbModel = new ExcelJS.Workbook()
  await wbModel.xlsx.readFile(dotModel)
  const wsDotModel = wbModel.getWorksheet('dot')

  const dotRaw = path.resolve('data example/DOT 15-09-2026.XLSX')
  const wbRaw = new ExcelJS.Workbook()
  await wbRaw.xlsx.readFile(dotRaw)
  const wsDotRaw = wbRaw.worksheets[0]

  console.log('--- MODEL DOT COLUMNS (13 columns): ---')
  for (let c = 1; c <= 13; c++) {
    console.log(`Col ${c}: ${wsDotModel.getRow(1).getCell(c).value} | sample val: ${JSON.stringify(wsDotModel.getRow(2).getCell(c).value)}`)
  }

  console.log('\n--- SUCURSAL TO ZONA TABLE IN MODEL DOT (Col 17 & 18): ---')
  for (let r = 1; r <= 20; r++) {
    const suc = wsDotModel.getRow(r).getCell(17).value
    const zona = wsDotModel.getRow(r).getCell(18).value
    if (suc || zona) {
      console.log(`Row ${r}: Sucursal = ${suc} -> Zona = ${zona}`)
    }
  }

  console.log('\n--- RAW DOT ROW 1 COLUMNS: ---')
  wsDotRaw.getRow(1).eachCell((cell, colNumber) => {
    console.log(`Raw Col ${colNumber}: ${cell.value}`)
  })
}

inspectDotMapping().catch(console.error)
