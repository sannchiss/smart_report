import { defineEventHandler } from 'h3'
import ExcelJS from 'exceljs'
import path from 'node:path'
import fs from 'node:fs'

const SUCURSAL_ZONA_MAP: Record<string, string> = {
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

function cleanRut(raw: any) {
  if (!raw) return { sinDv: '', dv: '', completo: '' }
  const s = String(raw).trim().toUpperCase().replace(/\./g, '').replace(/\s+/g, '')
  if (s.includes('-')) {
    const parts = s.split('-')
    return { sinDv: parts[0].trim(), dv: parts[1].trim(), completo: `${parts[0].trim()}-${parts[1].trim()}` }
  }
  if (s.length >= 2) {
    const sinDv = s.slice(0, -1)
    const dv = s.slice(-1)
    return { sinDv, dv, completo: `${sinDv}-${dv}` }
  }
  return { sinDv: s, dv: '', completo: s }
}

function excelSerialToDate(serial: number): Date {
  // Excel base: 1899-12-30 -> serial 25569 = 1970-01-01
  const utcMilliseconds = Math.round((serial - 25569) * 86400 * 1000)
  return new Date(utcMilliseconds)
}

function formatDate(val: any) {
  if (val === null || val === undefined || val === '') return ''
  
  if (typeof val === 'number') {
    if (val > 1000) {
      const d = excelSerialToDate(val)
      const day = String(d.getUTCDate()).padStart(2, '0')
      const mon = String(d.getUTCMonth() + 1).padStart(2, '0')
      const yr = d.getUTCFullYear()
      return `${day}-${mon}-${yr}`
    }
    return String(val)
  }

  if (val instanceof Date) {
    const d = String(val.getUTCDate()).padStart(2, '0')
    const m = String(val.getUTCMonth() + 1).padStart(2, '0')
    const y = val.getUTCFullYear()
    return `${d}-${m}-${y}`
  }

  const str = String(val).trim()
  if (/^\d{5,7}$/.test(str)) {
    const num = Number(str)
    if (!isNaN(num) && num > 1000) {
      const d = excelSerialToDate(num)
      const day = String(d.getUTCDate()).padStart(2, '0')
      const mon = String(d.getUTCMonth() + 1).padStart(2, '0')
      const yr = d.getUTCFullYear()
      return `${day}-${mon}-${yr}`
    }
  }

  const dmyMatch = str.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0')
    const m = dmyMatch[2].padStart(2, '0')
    let y = dmyMatch[3]
    if (y.length === 2) y = `20${y}`
    return `${d}-${m}-${y}`
  }

  const ymdMatch = str.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (ymdMatch) {
    const y = ymdMatch[1]
    const m = ymdMatch[2].padStart(2, '0')
    const d = ymdMatch[3].padStart(2, '0')
    return `${d}-${m}-${y}`
  }

  return str
}

export default defineEventHandler(async () => {
  const modelPath = path.resolve('data example/REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx')
  if (!fs.existsSync(modelPath)) {
    throw createError({ statusCode: 404, statusMessage: 'Archivo de ejemplo no encontrado' })
  }

  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(modelPath)

  // 1. Cargar 'dot'
  const wsDot = wb.getWorksheet('dot')
  const dotacionList: any[] = []

  if (wsDot) {
    for (let r = 2; r <= wsDot.rowCount; r++) {
      const row = wsDot.getRow(r)
      const rawRut = row.getCell(3).value || row.getCell(1).value
      if (!rawRut) continue

      const rut = cleanRut(rawRut)
      const sucursal = String(row.getCell(10).value || '').trim().toUpperCase()
      const zona = SUCURSAL_ZONA_MAP[sucursal] || String((row.getCell(12).value as any)?.result || row.getCell(12).value || 'SANTIAGO').trim().toUpperCase()
      const inicioContrato = formatDate(row.getCell(5).value)

      dotacionList.push({
        rutSinDv: rut.sinDv || String(row.getCell(1).value || ''),
        dv: rut.dv || String(row.getCell(2).value || ''),
        rutCompleto: rut.completo,
        nombreCompleto: String(row.getCell(4).value || '').trim(),
        inicioContrato,
        antiguedad: inicioContrato,
        finEstimado: formatDate(row.getCell(6).value),
        finContrato: formatDate(row.getCell(7).value),
        denominacionCargo: String(row.getCell(8).value || '').trim(),
        nombreSupervisor: String(row.getCell(9).value || '').trim(),
        sucursal,
        descripcionCargo: String(row.getCell(11).value || '').trim(),
        zona,
        obs: String(row.getCell(13).value || '')
      })
    }
  }

  // 2. Cargar 'JA'
  const wsJa = wb.getWorksheet('JA')
  const asistenciaList: any[] = []

  const dotMap = new Map<string, any>()
  dotacionList.forEach(d => {
    if (d.rutSinDv) dotMap.set(d.rutSinDv, d)
    if (d.rutCompleto) dotMap.set(d.rutCompleto, d)
  })

  const safeExtractStr = (cellVal: any): string => {
    if (!cellVal) return ''
    if (cellVal instanceof Date) {
      if (isNaN(cellVal.getTime())) return ''
      if (cellVal.getUTCFullYear() <= 1900) {
        const h = String(cellVal.getUTCHours()).padStart(2, '0')
        const m = String(cellVal.getUTCMinutes()).padStart(2, '0')
        return `${h}:${m}`
      }
      const d = String(cellVal.getUTCDate()).padStart(2, '0')
      const m = String(cellVal.getUTCMonth() + 1).padStart(2, '0')
      const y = cellVal.getUTCFullYear()
      return `${d}-${m}-${y}`
    }
    if (typeof cellVal === 'object') {
      if (cellVal.result !== undefined && cellVal.result !== null) {
        return typeof cellVal.result === 'object' ? '' : String(cellVal.result).trim()
      }
      if (cellVal.text !== undefined && cellVal.text !== null) return String(cellVal.text).trim()
      return ''
    }
    return String(cellVal).trim()
  }

  const formatTime = (val: any): string => {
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
    const str = safeExtractStr(val).trim()
    if (!str || str === '-' || str.toLowerCase() === 'null') return ''
    const isoMatch = str.match(/T(\d{1,2}):(\d{1,2})/)
    if (isoMatch) return `${isoMatch[1].padStart(2, '0')}:${isoMatch[2].padStart(2, '0')}`
    const timeMatch = str.match(/(\d{1,2}):(\d{2})/)
    if (timeMatch) return `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
    return str
  }

  if (wsJa) {
    for (let r = 3; r <= wsJa.rowCount; r++) {
      const row = wsJa.getRow(r)
      const rawRut = row.getCell(3).value
      if (!rawRut) continue

      const rut = cleanRut(rawRut)
      const cargo = String(row.getCell(28).value || '').trim()
      const rawFecha = row.getCell(5).value
      const fecha = formatDate(rawFecha)
      const permiso = String(row.getCell(6).value || '').trim()
      const jj = String(row.getCell(21).value || '').trim()

      const dotMatch = dotMap.get(rut.sinDv) || dotMap.get(rut.completo)

      const zona = safeExtractStr(row.getCell(32).value).toUpperCase() || dotMatch?.zona || 'SANTIAGO'
      const sucursal = safeExtractStr(row.getCell(35).value).toUpperCase() || dotMatch?.sucursal || 'SANTIAGO'
      const gestor = safeExtractStr(row.getCell(33).value) || dotMatch?.nombreSupervisor || 'SIN SUPERVISOR'
      const nombreCompleto = safeExtractStr(row.getCell(34).value) || dotMatch?.nombreCompleto || `${String(row.getCell(2).value || '')} ${String(row.getCell(1).value || '')}`.trim()
      const cargoDot = safeExtractStr(row.getCell(31).value) || dotMatch?.descripcionCargo || cargo

      const esJornadaAbierta = permiso.toLowerCase() === 'ninguno' && jj === 'M'

      const entro = formatTime(row.getCell(8).value)
      const tipo = safeExtractStr(row.getCell(9).value)
      const atraso = formatTime(row.getCell(10).value)
      const justificado = safeExtractStr(row.getCell(11).value)
      const salio = formatTime(row.getCell(12).value)
      const tipo2 = safeExtractStr(row.getCell(13).value)
      const adelanto = formatTime(row.getCell(14).value)
      const justificado3 = safeExtractStr(row.getCell(15).value)
      const entro4 = formatTime(row.getCell(16).value)
      const tipo5 = safeExtractStr(row.getCell(17).value)
      const atraso6 = formatTime(row.getCell(18).value)
      const justificado7 = safeExtractStr(row.getCell(19).value)
      const salio8 = formatTime(row.getCell(20).value)
      const adelanto10 = formatTime(row.getCell(22).value)
      const justificado11 = safeExtractStr(row.getCell(23).value)
      const hea = formatTime(row.getCell(24).value)
      const hec = formatTime(row.getCell(25).value)

      // Detección de Entrada y Salida Efectivas
      const cell8Val = row.getCell(8).value
      const effectiveEntry = entro || entro4 || ''
      const isEntryManual = (!!entro && tipo.toUpperCase().includes('M')) ||
                            (!entro && !!entro4 && tipo5.toUpperCase().includes('M')) ||
                            (typeof cell8Val === 'string' && cell8Val.trim().toUpperCase().endsWith('M'))

      const cell20Val = row.getCell(20).value
      const effectiveExit = salio8 || salio || ''
      const isExitManual = (!!salio8 && jj.toUpperCase().includes('M')) ||
                           (!salio8 && !!salio && tipo2.toUpperCase().includes('M')) ||
                           jj.toUpperCase().includes('M') ||
                           (typeof cell20Val === 'string' && cell20Val.trim().toUpperCase().endsWith('M'))

      const cleanEntryTime = effectiveEntry.replace(/[^\d:]/g, '')
      const cleanExitTime = effectiveExit.replace(/[^\d:]/g, '')

      const entradaEfectiva = cleanEntryTime ? (isEntryManual ? `${cleanEntryTime} M` : cleanEntryTime) : ''
      const salidaEfectiva = cleanExitTime ? (isExitManual ? `${cleanExitTime} M` : cleanExitTime) : ''

      const marcaManualTipo = isEntryManual && isExitManual
        ? 'Entrada y Salida Manual (M)'
        : isExitManual
          ? 'Salida Manual (M)'
          : isEntryManual
            ? 'Entrada Manual (M)'
            : '-'

      let diagnosticoDetallado = 'Jornada Cerrada Conforme'
      let justificacionAuditoria = 'Marcaciones registradas correctamente en reloj control.'

      if (esJornadaAbierta) {
        if (isExitManual && !isEntryManual) {
          diagnosticoDetallado = 'Jornada Abierta (Salida Manual M)'
          justificacionAuditoria = cleanExitTime
            ? `Ingreso a las ${cleanEntryTime || 'horario de turno'}. Salida regularizada manualmente con marca 'M' a las ${cleanExitTime} (Permiso: Ninguno, JJ: M).`
            : `Salida regularizada manualmente con marca 'M' (Permiso: Ninguno, JJ: M).`
        } else if (isEntryManual && !isExitManual) {
          diagnosticoDetallado = 'Jornada Abierta (Entrada Manual M)'
          justificacionAuditoria = `Ingreso registrado manualmente con marca 'M' a las ${cleanEntryTime}.`
        } else if (isEntryManual && isExitManual) {
          diagnosticoDetallado = 'Jornada Abierta (E/S Manual M)'
          justificacionAuditoria = `Tanto la entrada (${cleanEntryTime}) como la salida (${cleanExitTime}) fueron registradas manualmente con marca 'M'.`
        } else if (!cleanExitTime && cleanEntryTime) {
          diagnosticoDetallado = 'Entró sin Salida'
          justificacionAuditoria = `Registró ingreso a las ${cleanEntryTime}, pero no existe marcación de salida ni regularización manual.`
        } else if (!cleanEntryTime && cleanExitTime) {
          diagnosticoDetallado = 'Salió sin Entrada'
          justificacionAuditoria = `Registró salida a las ${cleanExitTime}, sin haber registrado previamente su ingreso.`
        } else if (!cleanEntryTime && !cleanExitTime) {
          diagnosticoDetallado = 'Sin Marcas (JJ=M)'
          justificacionAuditoria = `Turno programado sin ninguna marcación horaria en reloj control (Permiso: Ninguno, JJ: M).`
        } else {
          diagnosticoDetallado = 'Jornada Abierta'
          justificacionAuditoria = `Jornada clasificada como abierta bajo regla corporativa Permiso 'Ninguno' y JJ 'M'.`
        }
      }

      asistenciaList.push({
        apellidos: String(row.getCell(1).value || '').trim(),
        nombre: String(row.getCell(2).value || '').trim(),
        identificador: rut.completo,
        grupo: String(row.getCell(4).value || '').trim(),
        fecha,
        permiso: permiso || 'Ninguno',
        turno: String(row.getCell(7).value || '').trim(),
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
        hnt: row.getCell(26).value,
        ht: row.getCell(27).value,
        cargo,
        revisar: String((row.getCell(29).value as any)?.result || row.getCell(29).value || 'NO MARCA'),
        selec1: Number((row.getCell(30).value as any)?.result || row.getCell(30).value || 1),
        cargoDot,
        zona,
        gestor,
        nombreCompleto,
        sucursal,
        esJornadaAbierta,
        esJornadaAbiertaStrict: esJornadaAbierta,
        entradaEfectiva,
        salidaEfectiva,
        esEntradaManual: isEntryManual,
        esSalidaManual: isExitManual,
        marcaManualTipo,
        diagnosticoDetallado,
        justificacionAuditoria
      })
    }
  }

  return {
    success: true,
    fileName: 'REPORTE JA SEMANA 37 SEPT. DEL 07 AL 13.xlsx',
    dotacionCount: dotacionList.length,
    asistenciaCount: asistenciaList.length,
    dotacionList,
    asistenciaList
  }
})
