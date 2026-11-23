import ExcelJS from 'exceljs'
import path from 'node:path'
import fs from 'node:fs'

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
  // Detect header row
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

  const isClean13Format = ws.columnCount <= 20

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

  for (const [colStr, h] of Object.entries(rawHeaders)) {
    const col = parseInt(colStr, 10)
    if (!h) continue

    // 1. Fechas
    if (h.includes('iniciocontrato') || (h.includes('inicio') && (h.includes('ctto') || h.includes('contrato') || h.includes('fecha')))) {
      if (cols.inicioContrato === -1) cols.inicioContrato = col
    } else if (h.includes('antiguedad')) {
      if (cols.antiguedad === -1) cols.antiguedad = col
    } else if (h.includes('finestimado') || (h.includes('fin') && h.includes('estimado'))) {
      if (cols.finEstimado === -1) cols.finEstimado = col
    } else if (h.includes('fincontrato') || ((h.includes('fin') || h.includes('termino')) && (h.includes('ctto') || h.includes('contrato')) && !h.includes('estimado'))) {
      if (cols.finContrato === -1) cols.finContrato = col
    }
    // 2. RUT
    else if (h === 'rutcompleto' || h === 'identificador') {
      cols.rutCompleto = col
    } else if (h === 'rut' || h === 'rutsin dv' || h === 'numerodepersonal') {
      if (cols.rut === -1) cols.rut = col
    } else if (h === 'dv' || h === 'digitoverificador') {
      cols.rutDv = col
    }
    // 3. Nombres
    else if (h === 'nombrecompleto' || (h.includes('nombre') && (h.includes('colaborador') || h.includes('trabajador')))) {
      cols.nombreCompleto = col
    } else if (h === 'nombre' || h === 'nombres') {
      cols.nombre = col
    } else if (h.includes('paterno') || h.includes('pat')) {
      cols.apPat = col
    } else if (h.includes('materno') || h.includes('mat') || h.includes('soltera')) {
      cols.apMat = col
    }
    // 4. Supervisor
    else if (h.includes('supervisor') && !h.includes('rut')) {
      cols.supervisor = col
    }
    // 5. Sucursal
    else if (h === 'sucursal' || h.includes('descsucursal') || h.includes('descripcionsucursal')) {
      if (cols.sucursal === -1 || h.includes('desc')) cols.sucursal = col
    }
    // 6. Denominación / Cargo / Descripción
    else if (h.includes('denominaciondelmotivodemedida') || h.includes('denominacionmotivo')) {
      cols.denominacionCargo = col
    } else if (h.includes('denominacioncargo') || (h === 'cargo' && cols.cargo === -1)) {
      cols.cargo = col
    } else if (h.includes('descrip') && (h.includes('cargo') || isClean13Format)) {
      cols.descripcionCargo = col
    }
    // 7. Zona
    else if (h === 'zona') {
      if (cols.zona === -1) cols.zona = col
    }
    // 8. Obs
    else if (h === 'obs' || h.includes('observ')) {
      cols.obs = col
    }
  }

  // Look-ahead para Sucursal (código -> descripción)
  if (cols.sucursal !== -1 && cols.sucursal + 1 <= ws.columnCount) {
    const nextH = rawHeaders[cols.sucursal + 1]
    if (nextH === 'descripcion' || nextH === 'desc') {
      cols.sucursal = cols.sucursal + 1
    }
  }

  // Look-ahead para Cargo (código -> descripción)
  if (cols.cargo !== -1 && cols.cargo + 1 <= ws.columnCount) {
    const nextH = rawHeaders[cols.cargo + 1]
    if (nextH === 'descripcion' || nextH === 'desc') {
      cols.descripcionCargo = cols.cargo + 1
    }
  }

  // Fallbacks si es limpio 13 col vs raw
  if (isClean13Format) {
    if (cols.rut === -1) cols.rut = 1
    if (cols.rutDv === -1) cols.rutDv = 2
    if (cols.rutCompleto === -1) cols.rutCompleto = 3
    if (cols.nombreCompleto === -1) cols.nombreCompleto = 4
    if (cols.inicioContrato === -1) cols.inicioContrato = 5
    if (cols.finEstimado === -1) cols.finEstimado = 6
    if (cols.finContrato === -1) cols.finContrato = 7
    if (cols.denominacionCargo === -1) cols.denominacionCargo = 8
    if (cols.supervisor === -1) cols.supervisor = 9
    if (cols.sucursal === -1) cols.sucursal = 10
    if (cols.descripcionCargo === -1) cols.descripcionCargo = 11
    if (cols.zona === -1) cols.zona = 12
    if (cols.obs === -1) cols.obs = 13
  } else {
    if (cols.rut === -1) cols.rut = 2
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
      nombreCompleto = String(row.getCell(cols.nombreCompleto).value || '').trim()
    }
    if (!nombreCompleto && cols.nombre !== -1) {
      const n = String(row.getCell(cols.nombre).value || '').trim()
      const ap = cols.apPat !== -1 ? String(row.getCell(cols.apPat).value || '').trim() : ''
      const am = cols.apMat !== -1 ? String(row.getCell(cols.apMat).value || '').trim() : ''
      nombreCompleto = [n, ap, am].filter(Boolean).join(' ')
    }

    const rawSucursal = cols.sucursal !== -1 ? String(row.getCell(cols.sucursal).value || '').trim() : ''
    const sucursal = rawSucursal.toUpperCase()
    let zona = cols.zona !== -1 ? String(row.getCell(cols.zona).value || '').trim().toUpperCase() : ''
    if (!zona || zona.startsWith('=')) {
      zona = SUCURSAL_ZONA_MAP[sucursal] || 'SANTIAGO'
    }

    const descripcionCargo = cols.descripcionCargo !== -1 ? String(row.getCell(cols.descripcionCargo).value || '').trim() : ''
    const denominacionCargo = cols.denominacionCargo !== -1 ? String(row.getCell(cols.denominacionCargo).value || '').trim() : ''
    const supervisor = cols.supervisor !== -1 ? String(row.getCell(cols.supervisor).value || '').trim() : ''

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
      obs: cols.obs !== -1 ? String(row.getCell(cols.obs).value || '') : ''
    })
  }

  return records
}

async function testFixedParser() {
  console.log('Testing Fixed Dotacion Parser on Raw DOT...')
  const dotWb = new ExcelJS.Workbook()
  await dotWb.xlsx.readFile(path.resolve('data example/DOT 15-09-2026.XLSX'))
  const dotList = parseDotacion(dotWb.worksheets[0])
  console.log('Dotacion list parsed:', dotList.length)
  console.log('Sample record 0:', dotList[0])
  console.log('Sample record 1:', dotList[1])

  const dotCargos = {}
  dotList.forEach(d => { dotCargos[d.descripcionCargo] = (dotCargos[d.descripcionCargo] || 0) + 1 })
  console.log('Cargos parsed in dotacion:');
  console.table(dotCargos)

  console.log('\nTesting Fixed Dotacion Parser on Model dot sheet...')
  const modelWb = new ExcelJS.Workbook()
  await modelWb.xlsx.readFile(path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx'))
  const modelDotList = parseDotacion(modelWb.getWorksheet('dot'))
  console.log('Model dot parsed:', modelDotList.length)
  console.log('Sample model dot record 0:', modelDotList[0])
}

testFixedParser().catch(console.error)
