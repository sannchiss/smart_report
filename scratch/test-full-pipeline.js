import ExcelJS from 'exceljs'
import path from 'node:path'

// Diccionario exacto de Sucursal a Zona del archivo modelo
const SUCURSAL_ZONA_MAP = {
  'ANTOFAGASTA': 'NORTE',
  'ARICA': 'NORTE',
  'CALAMA': 'NORTE',
  'COPIAPO': 'NORTE',
  'IQUIQUE': 'NORTE',
  'LA SERENA': 'NORTE',
  'VIÑA DEL MAR': 'NORTE',
  'SANTIAGO': 'SANTIAGO',
  'CURICO': 'CENTRO SUR',
  'TALCA': 'CENTRO SUR',
  'CHILLAN': 'CENTRO SUR',
  'COYHAIQUE': 'SUR',
  'OSORNO': 'SUR',
  'PUERTO MONTT': 'SUR',
  'CASTRO': 'SUR',
  'TEMUCO': 'SUR',
  'VALDIVIA': 'SUR',
  'LOS ÁNGELES': 'SUR',
  'LOS ANGELES': 'SUR'
}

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

async function testFullPipeline() {
  console.log('=== TEST FULL PIPELINE: RAW DOT + RAW ASISTENCIA ===')

  // 1. Process Raw DOT
  const dotWb = new ExcelJS.Workbook()
  await dotWb.xlsx.readFile(path.resolve('data example/DOT 15-09-2026.XLSX'))
  const dotWs = dotWb.worksheets[0]

  const dotMap = new Map()
  const cleanDotRows = []

  for (let r = 2; r <= dotWs.rowCount; r++) {
    const row = dotWs.getRow(r)
    const rawRut = row.getCell(2).value || row.getCell(1).value
    if (!rawRut) continue

    const rut = cleanRut(rawRut)
    const nombre = String(row.getCell(5).value || '').trim()
    const apPat = String(row.getCell(6).value || '').trim()
    const apMat = String(row.getCell(7).value || '').trim()
    const nombreCompleto = [nombre, apPat, apMat].filter(Boolean).join(' ')
    const inicioContrato = row.getCell(29).value
    const finEstimado = row.getCell(31).value
    const finContrato = row.getCell(32).value
    const denominacionCargo = String(row.getCell(33).value || '').trim()
    const supervisor = String(row.getCell(39).value || '').trim()
    const sucursal = String(row.getCell(40).value || '').trim().toUpperCase()
    const descripcionCargo = String(row.getCell(41).value || '').trim()
    const zona = SUCURSAL_ZONA_MAP[sucursal] || 'SANTIAGO'

    const dotObj = {
      rutSinDv: rut.sinDv,
      dv: rut.dv,
      rutCompleto: rut.completo,
      nombreCompleto,
      inicioContrato,
      finEstimado,
      finContrato,
      denominacionCargo,
      nombreSupervisor: supervisor,
      sucursal,
      descripcionCargo,
      zona
    }

    dotMap.set(rut.sinDv, dotObj)
    dotMap.set(rut.completo, dotObj)
    cleanDotRows.push(dotObj)
  }

  console.log(`Clean DOT processed: ${cleanDotRows.length} rows.`)

  // 2. Process Raw Asistencia
  const astWb = new ExcelJS.Workbook()
  await astWb.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const astWs = astWb.worksheets[0]

  // Detect header row in raw Asistencia (row 2)
  const headerRow = astWs.getRow(2)
  let t1Matches = 0
  let t2Matches = 0

  const countsT1 = {}
  const countsT2 = {}

  // Fechas semana 37: 07 al 13 de Septiembre 2026
  const targetDates = [
    '2026-09-07',
    '2026-09-08',
    '2026-09-09',
    '2026-09-10',
    '2026-09-11',
    '2026-09-12',
    '2026-09-13'
  ]

  for (let r = 3; r <= astWs.rowCount; r++) {
    const row = astWs.getRow(r)
    const rawRut = row.getCell(3).value // Identificador
    if (!rawRut) continue

    const rut = cleanRut(rawRut)
    const fechaRaw = row.getCell(5).value // Fecha
    let fechaStr = ''
    if (fechaRaw instanceof Date) {
      fechaStr = fechaRaw.toISOString().slice(0, 10)
    } else if (typeof fechaRaw === 'string') {
      // E.g. "Lun 07-09-2026"
      const match = fechaRaw.match(/(\d{2})-(\d{2})-(\d{4})/)
      if (match) {
        fechaStr = `${match[3]}-${match[2]}-${match[1]}`
      }
    }

    if (!targetDates.includes(fechaStr)) continue

    const permiso = String(row.getCell(6).value || '').trim()
    const jj = String(row.getCell(21).value || '').trim() // Col 21 = Tipo (JJ)

    const dotMatch = dotMap.get(rut.sinDv) || dotMap.get(rut.completo)
    const zona = dotMatch?.zona || 'SANTIAGO'
    const sucursal = dotMatch?.sucursal || 'SANTIAGO'

    // Table 2 condition (total records in week)
    t2Matches++
    const keyT2 = `${zona} | ${fechaStr}`
    countsT2[keyT2] = (countsT2[keyT2] || 0) + 1

    // Table 1 condition: Permiso === 'Ninguno' && JJ === 'M'
    if (permiso.toLowerCase() === 'ninguno' && jj === 'M') {
      t1Matches++
      const keyT1 = `${zona} | ${fechaStr}`
      countsT1[keyT1] = (countsT1[keyT1] || 0) + 1
    }
  }

  console.log(`Table 1 Total Matches: ${t1Matches} (Expected in model file: 90)`)
  console.log(`Table 2 Total Matches: ${t2Matches} (Expected in model file: 8221)`)
  console.log('Match rate Table 1:', (t1Matches / 90 * 100).toFixed(1) + '%')
  console.log('Match rate Table 2:', (t2Matches / 8221 * 100).toFixed(1) + '%')
}

testFullPipeline().catch(console.error)
