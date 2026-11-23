import ExcelJS from 'exceljs'
import path from 'node:path'

async function compareJaRows() {
  const modelFile = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  const wbModel = new ExcelJS.Workbook()
  await wbModel.xlsx.readFile(modelFile)
  const wsJaModel = wbModel.getWorksheet('JA')

  console.log('Model JA rowCount:', wsJaModel.rowCount)

  // What filters or conditions exist in JA?
  // Let's check: are all rows in JA present in raw Asistencia?
  // Or did JA filter out rows where e.g. dotMatch is undefined, or Cargo is something specific?
  const modelRuts = new Set()
  const modelCargos = new Set()
  const modelPermisos = new Set()
  const modelFechas = new Set()

  for (let r = 3; r <= wsJaModel.rowCount; r++) {
    const row = wsJaModel.getRow(r)
    const rut = String(row.getCell(3).value || '').trim()
    const cargo = String(row.getCell(28).value || '').trim()
    const cargoDot = String(row.getCell(31).value && row.getCell(31).value.result !== undefined ? row.getCell(31).value.result : row.getCell(31).value || '').trim()
    const permiso = String(row.getCell(6).value || '').trim()
    const fecha = String(row.getCell(5).value || '').slice(0, 10)

    modelRuts.add(rut)
    modelCargos.add(cargo)
    modelPermisos.add(permiso)
    modelFechas.add(fecha)
  }

  console.log('Model JA Cargos (Col 28):', Array.from(modelCargos))
  console.log('Model JA Fechas (Col 5):', Array.from(modelFechas))

  // Now check raw asistencia: which rows in raw Asistencia are NOT in Model JA?
  const astRaw = new ExcelJS.Workbook()
  await astRaw.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const wsAst = astRaw.worksheets[0]

  let notInModel = 0
  const missingCargos = new Set()
  const missingFechas = new Set()

  for (let r = 3; r <= wsAst.rowCount; r++) {
    const row = wsAst.getRow(r)
    const rawRut = String(row.getCell(3).value || '').trim().replace(/\./g, '')
    const cargo = String(row.getCell(28).value || '').trim()
    const fecha = String(row.getCell(5).value || '').slice(0, 10)

    if (!modelRuts.has(rawRut)) {
      notInModel++
      missingCargos.add(cargo)
      missingFechas.add(fecha)
    }
  }

  console.log(`Raw Asistencia rows NOT in model JA: ${notInModel}`)
  console.log('Missing cargos in raw:', Array.from(missingCargos))
  console.log('Missing fechas in raw:', Array.from(missingFechas))
}

compareJaRows().catch(console.error)
