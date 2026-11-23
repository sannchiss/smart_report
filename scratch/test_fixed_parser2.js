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

function normalizeHeader(str) {
  if (!str) return ''
  return String(str)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

function toYmd(val) {
  if (!val) return ''
  if (val instanceof Date) {
    const y = val.getUTCFullYear()
    const m = String(val.getUTCMonth() + 1).padStart(2, '0')
    const d = String(val.getUTCDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  if (typeof val === 'string') {
    const match = val.match(/(\d{2})-(\d{2})-(\d{4})/)
    if (match) return `${match[3]}-${match[2]}-${match[1]}`
    const matchIso = val.match(/(\d{4})-(\d{2})-(\d{2})/)
    if (matchIso) return matchIso[0]
  }
  return ''
}

export function parseDotacion(ws) {
  const isClean13Format = ws.name === 'dot' || ws.columnCount <= 20

  let headerRowIndex = 1
  for (let r = 1; r <= Math.min(5, ws.rowCount); r++) {
    const row = ws.getRow(r)
    let countKey = 0
    row.eachCell((cell) => {
      const h = normalizeHeader(cell.value)
      if (h.includes('rut') || h.includes('nombre') || h.includes('contrato') || h.includes('cargo') || h.includes('personal')) {
        countKey++
      }
    })
    if (countKey >= 2) {
      headerRowIndex = r
      break
    }
  }

  const headerRow = ws.getRow(headerRowIndex)
  const rawHeaders = {}
  headerRow.eachCell((cell, col) => {
    rawHeaders[col] = normalizeHeader(cell.value)
  })

  const cols = {
    rut: -1,
    rutDv: -1,
    rutCompleto: -1,
    nombreCompleto: -1,
    nombre: -1,
    apPat: -1,
    apMat: -1,
    inicioContrato: -1,
    antiguedad: -1,
    finEstimado: -1,
    finContrato: -1,
    denominacionCargo: -1,
    cargo: -1,
    descripcionCargo: -1,
    supervisor: -1,
    sucursal: -1,
    zona: -1,
    obs: -1
  }

  if (isClean13Format) {
    cols.rut = 1
    cols.rutDv = 2
    cols.rutCompleto = 3
    cols.nombreCompleto = 4
    cols.inicioContrato = 5
    cols.finEstimado = 6
    cols.finContrato = 7
    cols.denominacionCargo = 8
    cols.supervisor = 9
    cols.sucursal = 10
    cols.descripcionCargo = 11
    cols.zona = 12
    cols.obs = 13
  } else {
    for (const [colStr, h] of Object.entries(rawHeaders)) {
      const col = parseInt(colStr, 10)
      if (!h) continue

      if (h.includes('iniciocontrato') || (h.includes('inicio') && (h.includes('ctto') || h.includes('contrato') || h.includes('fecha')))) {
        if (cols.inicioContrato === -1) cols.inicioContrato = col
      } else if (h.includes('antiguedad')) {
        if (cols.antiguedad === -1) cols.antiguedad = col
      } else if (h.includes('finestimado') || (h.includes('fin') && h.includes('estimado'))) {
        if (cols.finEstimado === -1) cols.finEstimado = col
      } else if (h.includes('fincontrato') || ((h.includes('fin') || h.includes('termino')) && (h.includes('ctto') || h.includes('contrato')) && !h.includes('estimado'))) {
        if (cols.finContrato === -1) cols.finContrato = col
      } else if (h === 'rut' && cols.rutCompleto === -1 && col > 1) {
        // En SAP col 2 es Rut con formato 10018918-6
        cols.rutCompleto = col
      } else if (h === 'rut' || h === 'numerodepersonal') {
        if (cols.rut === -1) cols.rut = col
      } else if (h === 'dv' || h === 'digitoverificador') {
        cols.rutDv = col
      } else if (h === 'nombrecompleto' || (h.includes('nombre') && (h.includes('colaborador') || h.includes('trabajador')))) {
        cols.nombreCompleto = col
      } else if (h === 'nombre' || h === 'nombres') {
        cols.nombre = col
      } else if (h.includes('paterno') || h.includes('pat')) {
        cols.apPat = col
      } else if (h.includes('materno') || h.includes('mat') || h.includes('soltera')) {
        cols.apMat = col
      } else if (h.includes('supervisor') && !h.includes('rut')) {
        cols.supervisor = col
      } else if (h === 'sucursal' || h.includes('descsucursal') || h.includes('descripcionsucursal')) {
        if (cols.sucursal === -1 || h.includes('desc')) cols.sucursal = col
      } else if (h.includes('denominaciondelmotivodemedida') || h.includes('denominacionmotivo')) {
        cols.denominacionCargo = col
      } else if (h === 'cargo') {
        cols.cargo = col
      } else if (h === 'zona') {
        if (cols.zona === -1) cols.zona = col
      } else if (h === 'obs' || h.includes('observ')) {
        cols.obs = col
      }
    }

    // Look-aheads en archivo bruto SAP
    if (cols.sucursal !== -1 && cols.sucursal + 1 <= ws.columnCount) {
      const nextH = rawHeaders[cols.sucursal + 1]
      if (nextH === 'descripcion' || nextH === 'desc') {
        cols.sucursal = cols.sucursal + 1
      }
    }

    if (cols.cargo !== -1 && cols.cargo + 1 <= ws.columnCount) {
      const nextH = rawHeaders[cols.cargo + 1]
      if (nextH === 'descripcion' || nextH === 'desc') {
        cols.descripcionCargo = cols.cargo + 1
      }
    }

    // Fallbacks para archivo bruto SAP de 87 columnas
    if (cols.rutCompleto === -1) cols.rutCompleto = 2
    if (cols.rut === -1) cols.rut = 1
    if (cols.nombre === -1) cols.nombre = 5
    if (cols.apPat === -1) cols.apPat = 6
    if (cols.apMat === -1) cols.apMat = 7
    if (cols.inicioContrato === -1) cols.inicioContrato = 29
    if (cols.finEstimado === -1) cols.finEstimado = 31
    if (cols.finContrato === -1) cols.finContrato = 32
    if (cols.denominacionCargo === -1) cols.denominacionCargo = 33
    if (cols.supervisor === -1) cols.supervisor = 39
    if (cols.sucursal === -1) cols.sucursal = 41
    if (cols.descripcionCargo === -1) cols.descripcionCargo = 46
  }

  const records = []
  for (let r = headerRowIndex + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const rawRut = (cols.rutCompleto !== -1 ? row.getCell(cols.rutCompleto).value : null) ||
                   (cols.rut !== -1 ? row.getCell(cols.rut).value : null) ||
                   row.getCell(1).value
    if (!rawRut) continue

    const rut = cleanRut(rawRut)
    if (!rut.completo) continue

    let nombreCompleto = ''
    if (cols.nombreCompleto !== -1) {
      nombreCompleto = extractCellValue(row.getCell(cols.nombreCompleto).value)
    }
    if (!nombreCompleto && cols.nombre !== -1) {
      const n = extractCellValue(row.getCell(cols.nombre).value)
      const ap = cols.apPat !== -1 ? extractCellValue(row.getCell(cols.apPat).value) : ''
      const am = cols.apMat !== -1 ? extractCellValue(row.getCell(cols.apMat).value) : ''
      nombreCompleto = [n, ap, am].filter(Boolean).join(' ')
    }

    const rawSucursal = cols.sucursal !== -1 ? extractCellValue(row.getCell(cols.sucursal).value) : ''
    const sucursal = rawSucursal.toUpperCase()
    let zona = cols.zona !== -1 ? extractCellValue(row.getCell(cols.zona).value).toUpperCase() : ''
    if (!zona || zona.startsWith('=')) {
      zona = SUCURSAL_ZONA_MAP[sucursal] || 'SANTIAGO'
    }

    const descripcionCargo = cols.descripcionCargo !== -1 ? extractCellValue(row.getCell(cols.descripcionCargo).value) : ''
    const denominacionCargo = cols.denominacionCargo !== -1 ? extractCellValue(row.getCell(cols.denominacionCargo).value) : ''
    const supervisor = cols.supervisor !== -1 ? extractCellValue(row.getCell(cols.supervisor).value) : ''

    records.push({
      rutSinDv: rut.sinDv,
      dv: rut.dv,
      rutCompleto: rut.completo,
      nombreCompleto,
      inicioContrato: toYmd(row.getCell(cols.inicioContrato).value),
      finEstimado: toYmd(row.getCell(cols.finEstimado).value),
      finContrato: toYmd(row.getCell(cols.finContrato).value),
      denominacionCargo,
      nombreSupervisor: supervisor,
      sucursal,
      descripcionCargo,
      zona,
      obs: cols.obs !== -1 ? extractCellValue(row.getCell(cols.obs).value) : ''
    })
  }

  return records
}

async function run() {
  const dotWb = new ExcelJS.Workbook()
  await dotWb.xlsx.readFile(path.resolve('data example/DOT 15-09-2026.XLSX'))
  const rawDotList = parseDotacion(dotWb.worksheets[0])
  console.log('Parsed Raw DOT rows:', rawDotList.length)
  console.log('Sample Raw DOT record 0:', rawDotList[0])

  const modelWb = new ExcelJS.Workbook()
  await modelWb.xlsx.readFile(path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx'))
  const modelDotList = parseDotacion(modelWb.getWorksheet('dot'))
  console.log('Parsed Model dot rows:', modelDotList.length)
  console.log('Sample Model dot record 0:', modelDotList[0])
}

run().catch(console.error)
