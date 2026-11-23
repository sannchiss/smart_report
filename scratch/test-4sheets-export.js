import ExcelJS from 'exceljs'
import fs from 'node:fs'
import path from 'node:path'

async function test4SheetsExport() {
  console.log('Testing 4-sheet Excel generation...')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'SmartReport Test'
  workbook.created = new Date()

  // Sheet 1: dot
  const wsDot = workbook.addWorksheet('dot')
  const dotHeaders = ['Rut', 'DV', 'Rut', 'nombre completo', 'Inicio Contrato', 'Fin Estimado', 'Fin Contrato', 'Denominación del', 'Nombre Supervisor', 'SUCURSAL', 'Descripción', 'ZONA', 'OBS']
  wsDot.addRow(dotHeaders)
  wsDot.addRow(['10018918', '6', '10018918-6', 'JUAN MARCELO NUNEZ ZAMORANO', '16-05-2026', '31-12-9999', '', '', 'RABANAL RIVERA PEDRO DANIEL', 'SANTIAGO', 'MERCADERISTA PART TIME', 'SANTIAGO', ''])

  // Sheet 2: JA
  const wsJa = workbook.addWorksheet('JA')
  const jaHeaders = ['Apellidos', 'Nombres', 'Identificación', 'Grupo', 'Fecha', 'Marcas', 'Total', 'Tipo', 'N° Marcas', 'Es Jornada Abierta', 'ZONA', 'SUCURSAL', 'Supervisor']
  wsJa.addRow(jaHeaders)
  wsJa.addRow(['NUNEZ', 'JUAN', '10018918-6', 'GRUPO 1', '07-09-2026', '08:30', '4.5', 'REGULAR', 1, 'SI', 'SANTIAGO', 'SANTIAGO', 'RABANAL RIVERA PEDRO DANIEL'])

  // Sheet 3: TD ZONA
  const wsTdZona = workbook.addWorksheet('TD ZONA')
  wsTdZona.addRow(['Cuenta de Grupo (Jornadas Abiertas)', '07-09-2026', '08-09-2026', '09-09-2026', '10-09-2026', '11-09-2026', '12-09-2026', '13-09-2026', 'Total general'])
  wsTdZona.addRow(['CENTRO SUR', 2, 2, 2, 0, 4, 4, 0, 14])
  wsTdZona.addRow(['NORTE', 4, 4, 3, 2, 2, 6, 1, 22])
  wsTdZona.addRow(['SANTIAGO', 2, 0, 4, 1, 3, 7, 3, 20])
  wsTdZona.addRow(['SUR', 2, 0, 2, 4, 5, 17, 4, 34])
  wsTdZona.addRow(['Total general', 10, 6, 11, 7, 14, 34, 8, 90])

  // Sheet 4: TD ZONA-SUCURSAL
  const wsTdZS = workbook.addWorksheet('TD ZONA-SUCURSAL')
  wsTdZS.addRow(['ZONA', 'SUCURSAL', '07-09-2026', '08-09-2026', '09-09-2026', '10-09-2026', '11-09-2026', '12-09-2026', '13-09-2026', 'Total general'])
  wsTdZS.addRow(['CENTRO SUR', 'CHILLAN', 2, 1, 1, 0, 0, 2, 0, 6])
  wsTdZS.addRow(['', 'Total CENTRO SUR', 2, 2, 2, 0, 4, 4, 0, 14])

  const outDir = path.resolve('scratch')
  const filePath = path.join(outDir, 'test_jornadas_abiertas_4sheets.xlsx')
  await workbook.xlsx.writeFile(filePath)

  console.log('SUCCESS: Generated 4-sheet workbook at:', filePath)
  console.log('File size in bytes:', fs.statSync(filePath).size)
  console.log('Sheet names:', workbook.worksheets.map(w => w.name))
}

test4SheetsExport().catch(console.error)
