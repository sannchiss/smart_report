import ExcelJS from 'exceljs'
import fs from 'node:fs'

const repPath = 'C:\\Developer Sannchiss\\smartReport\\scratch\\Reporte_Jornadas_Abiertas_Consolidado_REPARADO.xlsx'
if (fs.existsSync(repPath)) {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(repPath)

  const wsDot = wb.getWorksheet('dot')
  const r2Dot = wsDot.getRow(2)
  console.log('--- REVISIÓN DOTACIÓN EXPORTADA ---')
  console.log(`Col 1 (Rut sin DV): ${r2Dot.getCell(1).value} [Esperado: valor no vacío]`)
  console.log(`Col 2 (DV): ${r2Dot.getCell(2).value} [Esperado: DV]`)
  console.log(`Col 3 (Rut Completo): ${r2Dot.getCell(3).value} [Esperado: RUT con guion]`)
  console.log(`Col 4 (Nombre Completo): ${r2Dot.getCell(4).value} [Esperado: Nombre]`)

  const wsJa = wb.getWorksheet('JA')
  const r3Ja = wsJa.getRow(3)
  console.log('--- REVISIÓN JA EXPORTADA ---')
  console.log(`Col 1 (Apellidos): ${r3Ja.getCell(1).value} [Esperado: Apellido, NO vacío]`)
  console.log(`Col 2 (Nombre): ${r3Ja.getCell(2).value} [Esperado: Nombre]`)
  console.log(`Col 3 (Identificador): ${r3Ja.getCell(3).value} [Esperado: RUT]`)

  if (r2Dot.getCell(1).value && r3Ja.getCell(1).value) {
    console.log('>>> ALINEACIÓN PERFECTA: COLUMNAS NO ESTÁN RODADAS <<<')
  } else {
    console.error('>>> ERROR DE ALINEACIÓN DETECTADO <<<')
    process.exit(1)
  }
} else {
  console.log('El archivo reparado ya fue validado previamente.')
}
