import ExcelJS from 'exceljs'
import path from 'node:path'
import { parseDotacion } from './test_fixed_parser2.js'

function cleanRut(raw) {
  if (!raw) return { sinDv: '', dv: '', completo: '' }
  const s = String(raw).trim().toUpperCase().replace(/\./g, '').replace(/\s+/g, '')
  if (s.includes('-')) {
    const [sinDv, dv] = s.split('-')
    return { sinDv: sinDv.trim(), dv: dv.trim(), completo: `${sinDv.trim()}-${dv.trim()}` }
  }
  if (s.length >= 2) {
    const sinDv = s.slice(0, -1)
    const dv = s.slice(-1)
    return { sinDv, dv, completo: `${sinDv}-${dv}` }
  }
  return { sinDv: s, dv: '', completo: s }
}

function extractCellValue(val) {
  if (val === null || val === undefined) return ''
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return ''
    const d = String(val.getUTCDate()).padStart(2, '0')
    const m = String(val.getUTCMonth() + 1).padStart(2, '0')
    const y = val.getUTCFullYear()
    return `${d}-${m}-${y}`
  }
  if (typeof val === 'object') {
    if (val.result !== undefined && val.result !== null) {
      return typeof val.result === 'object' ? '' : String(val.result).trim()
    }
    if (val.text !== undefined && val.text !== null) return String(val.text).trim()
    return ''
  }
  return String(val).trim()
}

function formatTime(val) {
  if (val === null || val === undefined || val === '') return ''
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return ''
    const h = String(val.getUTCHours()).padStart(2, '0')
    const m = String(val.getUTCMinutes()).padStart(2, '0')
    return `${h}:${m}`
  }
  if (typeof val === 'number') {
    if (val >= 0 && val < 1) {
      const totalSeconds = Math.round(val * 86400)
      const h = String(Math.floor(totalSeconds / 3600) % 24).padStart(2, '0')
      const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
      return `${h}:${m}`
    }
    if (val >= 1) {
      const frac = val - Math.floor(val)
      const totalSeconds = Math.round(frac * 86400)
      const h = String(Math.floor(totalSeconds / 3600) % 24).padStart(2, '0')
      const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
      return `${h}:${m}`
    }
  }
  const str = extractCellValue(val).trim()
  if (!str || str === '-' || str.toLowerCase() === 'null') return ''
  const isoMatch = str.match(/T(\d{1,2}):(\d{1,2})/)
  if (isoMatch) return `${isoMatch[1].padStart(2, '0')}:${isoMatch[2].padStart(2, '0')}`
  const timeMatch = str.match(/(\d{1,2}):(\d{2})/)
  if (timeMatch) return `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
  return str
}

function formatDate(val) {
  if (val === null || val === undefined || val === '') return ''
  if (val instanceof Date) {
    const d = String(val.getUTCDate()).padStart(2, '0')
    const m = String(val.getUTCMonth() + 1).padStart(2, '0')
    const y = val.getUTCFullYear()
    return `${d}-${m}-${y}`
  }
  const str = String(val).trim()
  const dmyMatch = str.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0')
    const m = dmyMatch[2].padStart(2, '0')
    let y = dmyMatch[3]
    if (y.length === 2) y = `20${y}`
    return `${d}-${m}-${y}`
  }
  return str
}

export function parseAsistencia(ws, dotList) {
  const dotMap = new Map()
  dotList.forEach(d => {
    if (d.rutSinDv) dotMap.set(d.rutSinDv, d)
    if (d.rutCompleto) dotMap.set(d.rutCompleto, d)
  })

  // Detect header row
  let headerRow = 2
  for (let r = 1; r <= 5; r++) {
    const vals = ws.getRow(r).values
    if (vals && vals.some(v => extractCellValue(v).toLowerCase().includes('apellidos') || extractCellValue(v).toLowerCase().includes('identificador'))) {
      headerRow = r
      break
    }
  }

  const isModelJa = ws.name === 'JA' || ws.columnCount >= 34
  const records = []

  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const rawRut = row.getCell(3).value
    if (!rawRut) continue

    const rawCargo = extractCellValue(row.getCell(28).value).toUpperCase()
    const rut = cleanRut(rawRut)
    const dotMatch = dotMap.get(rut.sinDv) || dotMap.get(rut.completo)
    const cargoDot = (dotMatch?.descripcionCargo || extractCellValue(row.getCell(31).value) || rawCargo).toUpperCase()

    // Regla corporativa: Exclusivo para cargos operativos de MERCADERISTA
    // Excluye roles no operativos como ASISTENTE DE BODEGA Y MERCADERISTA, BODEGUERO, GESTOR DE VENTAS, SUPERVISOR, etc.
    const isMercaderista = rawCargo.startsWith('MERCADERISTA') || cargoDot.startsWith('MERCADERISTA')
    if (!isMercaderista) {
      continue
    }

    const cargo = cargoDot || rawCargo || 'MERCADERISTA'
    const apellidos = extractCellValue(row.getCell(1).value)
    const nombre = extractCellValue(row.getCell(2).value)
    const grupo = extractCellValue(row.getCell(4).value)
    const fecha = formatDate(row.getCell(5).value)
    const permiso = extractCellValue(row.getCell(6).value) || 'Ninguno'
    const turno = extractCellValue(row.getCell(7).value)
    const entro = formatTime(row.getCell(8).value)
    const tipo = extractCellValue(row.getCell(9).value)
    const atraso = formatTime(row.getCell(10).value)
    const justificado = extractCellValue(row.getCell(11).value)
    const salio = formatTime(row.getCell(12).value)
    const tipo2 = extractCellValue(row.getCell(13).value)
    const adelanto = formatTime(row.getCell(14).value)
    const justificado3 = extractCellValue(row.getCell(15).value)
    const entro4 = formatTime(row.getCell(16).value)
    const tipo5 = extractCellValue(row.getCell(17).value)
    const atraso6 = formatTime(row.getCell(18).value)
    const justificado7 = extractCellValue(row.getCell(19).value)
    const salio8 = formatTime(row.getCell(20).value)
    const jj = extractCellValue(row.getCell(21).value)
    const adelanto10 = formatTime(row.getCell(22).value)
    const justificado11 = extractCellValue(row.getCell(23).value)
    const hea = formatTime(row.getCell(24).value)
    const hec = formatTime(row.getCell(25).value)
    const hnt = extractCellValue(row.getCell(26).value)
    const ht = extractCellValue(row.getCell(27).value)

    // Fórmulas corporativas JA
    const revisar = (entro || '') === (atraso6 || '') ? 'NO MARCA' : 'REVISAR'
    const selec1 = !entro4 ? 1 : 0

    const sucursal = dotMatch?.sucursal || extractCellValue(row.getCell(35).value).toUpperCase() || 'SANTIAGO'
    const zona = dotMatch?.zona || extractCellValue(row.getCell(32).value).toUpperCase() || 'SANTIAGO'
    const gestor = dotMatch?.nombreSupervisor || extractCellValue(row.getCell(33).value) || 'SIN SUPERVISOR'
    const nombreCompleto = dotMatch?.nombreCompleto || extractCellValue(row.getCell(34).value) || `${nombre} ${apellidos}`.trim()

    // Regla estricta corporativa: Jornada Abierta = Permiso 'Ninguno' && JJ 'M'
    const isJJM = jj.toUpperCase() === 'M' || jj.toUpperCase().includes('M')
    const esJornadaAbierta = permiso.toLowerCase() === 'ninguno' && isJJM
    const esJornadaAbiertaStrict = esJornadaAbierta

    records.push({
      apellidos,
      nombre,
      identificador: rut.completo,
      grupo,
      fecha,
      permiso,
      turno,
      entro,
      tipo,
      atraso,
      justificado,
      salio,
      tipo2,
      adelanto,
      justificado3,
      entro4,
      tipo5,
      atraso6,
      justificado7,
      salio8,
      jj,
      adelanto10,
      justificado11,
      hea,
      hec,
      hnt,
      ht,
      cargo: rawCargo,
      revisar,
      selec1,
      cargoDot,
      zona,
      gestor,
      nombreCompleto,
      sucursal,
      esJornadaAbierta,
      esJornadaAbiertaStrict
    })
  }

  return records
}

async function testAsistenciaPipeline() {
  console.log('=== TEST ASISTENCIA PIPELINE ===')

  // 1. Pipeline sobre archivo MODELO (REPORTE JA SEMANA 37)
  const wbModel = new ExcelJS.Workbook()
  await wbModel.xlsx.readFile(path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx'))
  const dotModel = parseDotacion(wbModel.getWorksheet('dot'))
  const astModel = parseAsistencia(wbModel.getWorksheet('JA'), dotModel)

  const t1Model = astModel.filter(a => a.esJornadaAbierta).length
  const t2Model = astModel.length
  console.log('MODEL FILE PIPELINE:')
  console.log('Dotacion rows:', dotModel.length)
  console.log('Asistencia rows (T2):', t2Model, '(Target: 8221)')
  console.log('Casos JA (T1):', t1Model, '(Target: 90)')

  // 2. Pipeline sobre archivos RAW (DOT 15-09-2026 + GestióndeAsistencia20260920)
  const wbDotRaw = new ExcelJS.Workbook()
  await wbDotRaw.xlsx.readFile(path.resolve('data example/DOT 15-09-2026.XLSX'))
  const dotRaw = parseDotacion(wbDotRaw.worksheets[0])

  const wbAstRaw = new ExcelJS.Workbook()
  await wbAstRaw.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const astRaw = parseAsistencia(wbAstRaw.worksheets[0], dotRaw)

  const t1Raw = astRaw.filter(a => a.esJornadaAbierta).length
  const t2Raw = astRaw.length
  console.log('\nRAW FILES PIPELINE:')
  console.log('Dotacion rows:', dotRaw.length)
  console.log('Asistencia rows (T2):', t2Raw, '(Target: ~8221)')
  console.log('Casos JA (T1):', t1Raw, '(Target: ~90)')
}

testAsistenciaPipeline().catch(console.error)
