import ExcelJS from 'exceljs'
import path from 'node:path'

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
    return { sinDv: sinDv.trim(), dv: dv.trim(), completo: `${sinDv.trim()}-${dv.trim()}` }
  }
  return { sinDv: s, dv: '', completo: s }
}

async function testWithMercaderistaFilter() {
  const dotWb = new ExcelJS.Workbook()
  await dotWb.xlsx.readFile(path.resolve('data example/DOT 15-09-2026.XLSX'))
  const dotWs = dotWb.worksheets[0]

  const dotMap = new Map()

  for (let r = 2; r <= dotWs.rowCount; r++) {
    const row = dotWs.getRow(r)
    const rawRut = row.getCell(2).value || row.getCell(1).value
    if (!rawRut) continue

    const rut = cleanRut(rawRut)
    const sucursal = String(row.getCell(40).value || '').trim().toUpperCase()
    const zona = SUCURSAL_ZONA_MAP[sucursal] || 'SANTIAGO'
    const supervisor = String(row.getCell(39).value || '').trim()
    const nombre = String(row.getCell(5).value || '').trim()
    const apPat = String(row.getCell(6).value || '').trim()
    const apMat = String(row.getCell(7).value || '').trim()
    const nombreCompleto = [nombre, apPat, apMat].filter(Boolean).join(' ')
    const descripcionCargo = String(row.getCell(41).value || '').trim()

    const dotObj = {
      rutSinDv: rut.sinDv,
      dv: rut.dv,
      rutCompleto: rut.completo,
      nombreCompleto,
      supervisor,
      sucursal,
      descripcionCargo,
      zona
    }

    dotMap.set(rut.sinDv, dotObj)
    dotMap.set(rut.completo, dotObj)
  }

  const astWb = new ExcelJS.Workbook()
  await astWb.xlsx.readFile(path.resolve('data example/GestióndeAsistencia20260920.xlsx'))
  const astWs = astWb.worksheets[0]

  let t1 = 0
  let t2 = 0
  const t1Breakdown = {}
  const t2Breakdown = {}

  for (let r = 3; r <= astWs.rowCount; r++) {
    const row = astWs.getRow(r)
    const cargo = String(row.getCell(28).value || '').trim().toUpperCase()
    if (!cargo.startsWith('MERCADERISTA')) continue

    const rawRut = row.getCell(3).value
    if (!rawRut) continue
    const rut = cleanRut(rawRut)

    const dotMatch = dotMap.get(rut.sinDv) || dotMap.get(rut.completo)
    if (!dotMatch) continue

    const permiso = String(row.getCell(6).value || '').trim()
    const jj = String(row.getCell(21).value || '').trim()

    const fechaRaw = row.getCell(5).value
    let fechaStr = ''
    if (fechaRaw instanceof Date) {
      fechaStr = fechaRaw.toISOString().slice(0, 10)
    } else if (typeof fechaRaw === 'string') {
      const match = fechaRaw.match(/(\d{2})-(\d{2})-(\d{4})/)
      if (match) fechaStr = `${match[3]}-${match[2]}-${match[1]}`
    }

    const key = `${dotMatch.zona} | ${fechaStr}`
    t2++
    t2Breakdown[key] = (t2Breakdown[key] || 0) + 1

    if (permiso.toLowerCase() === 'ninguno' && jj === 'M') {
      t1++
      t1Breakdown[key] = (t1Breakdown[key] || 0) + 1
    }
  }

  console.log(`With cargo.startsWith('MERCADERISTA') and dotMatch:`)
  console.log(`Table 1 Total: ${t1} (Target: 90)`)
  console.log(`Table 2 Total: ${t2} (Target: 8221)`)
  console.log('\nTable 1 Comparison:')
  console.table(t1Breakdown)
}

testWithMercaderistaFilter().catch(console.error)
