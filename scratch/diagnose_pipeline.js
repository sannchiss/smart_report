import ExcelJS from 'exceljs'
import path from 'node:path'
import fs from 'node:fs'

// Import from the processor composable
// Since composable uses Vue ref, let's see if we can instantiate or replicate exactly what it does
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

async function diagnose() {
  console.log('=== DIAGNOSTICO COMPLETO SMARTREPORT ===')
  const {
    parseDotacionFile,
    parseAsistenciaFile,
    generateTDZona,
    generateTDZonaSucursal,
    computeSupervisoresAnalytics,
    computeLocalesCriticosAnalytics,
    computeReincidentesAnalytics
  } = useJornadasAbiertasProcessor()

  // 1. Cargar archivo DOT raw
  const dotBuffer = fs.readFileSync(path.resolve('data example/DOT 15-09-2026.XLSX'))
  const dotBlob = {
    arrayBuffer: async () => dotBuffer.buffer.slice(dotBuffer.byteOffset, dotBuffer.byteOffset + dotBuffer.byteLength),
    name: 'DOT 15-09-2026.XLSX'
  }
  const dotList = await parseDotacionFile(dotBlob)
  console.log('Dotacion procesada (registros):', dotList.length)

  // 2. Cargar archivo Asistencia raw
  const astBuffer = fs.readFileSync(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const astBlob = {
    arrayBuffer: async () => astBuffer.buffer.slice(astBuffer.byteOffset, astBuffer.byteOffset + astBuffer.byteLength),
    name: 'GestióndeAsistencia20260920.xlsx'
  }
  const astList = await parseAsistenciaFile(astBlob, dotList)
  console.log('Asistencia procesada (registros):', astList.length)

  // Fechas detectadas
  const dates = Array.from(new Set(astList.map(a => a.fecha))).filter(Boolean)
  console.log('Fechas detectadas en Asistencia:', dates)

  // Calculemos TD ZONA
  const tdZona = generateTDZona(astList)
  console.log('\n--- TD ZONA RESULTANTE (TABLA 1: CASOS ABIERTOS) ---')
  console.log('Fechas columnas:', tdZona.dates)
  tdZona.table1.rows.forEach(r => {
    console.log(`${r.rowKey}:`, r.dates, 'Total:', r.totalGeneral)
  })
  console.log('TOTALES POR FECHA T1:', tdZona.table1.totalsPerDate)
  console.log('GRAN TOTAL T1:', tdZona.table1.grandTotal, '(Modelo espera: 90)')

  console.log('\n--- TD ZONA RESULTANTE (TABLA 2: DOTACION TOTAL) ---')
  tdZona.table2.rows.forEach(r => {
    console.log(`${r.rowKey}:`, r.dates, 'Total:', r.totalGeneral)
  })
  console.log('TOTALES POR FECHA T2:', tdZona.table2.totalsPerDate)
  console.log('GRAN TOTAL T2:', tdZona.table2.grandTotal, '(Modelo espera: 8221)')

  // 3. Inspeccionar el modelo oficial
  const wbModel = new ExcelJS.Workbook()
  await wbModel.xlsx.readFile(path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx'))
  const wsTd = wbModel.getWorksheet('TD ZONA')
  console.log('\n--- MODELO OFICIAL TD ZONA ---')
  console.log('CENTRO SUR T1:', wsTd.getRow(7).values.slice(1, 10))
  console.log('NORTE T1:     ', wsTd.getRow(8).values.slice(1, 10))
  console.log('SANTIAGO T1:  ', wsTd.getRow(9).values.slice(1, 10))
  console.log('SUR T1:       ', wsTd.getRow(10).values.slice(1, 10))
  console.log('TOTAL T1:     ', wsTd.getRow(11).values.slice(1, 10))

  console.log('CENTRO SUR T2:', wsTd.getRow(21).values.slice(1, 10))
  console.log('NORTE T2:     ', wsTd.getRow(22).values.slice(1, 10))
  console.log('SANTIAGO T2:  ', wsTd.getRow(23).values.slice(1, 10))
  console.log('SUR T2:       ', wsTd.getRow(24).values.slice(1, 10))
  console.log('TOTAL T2:     ', wsTd.getRow(25).values.slice(1, 10))
}

diagnose().catch(console.error)
