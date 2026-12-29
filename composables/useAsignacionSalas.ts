import ExcelJS from 'exceljs'

export interface AsignacionDotacionWorker {
  rut: string
  rutDisplay: string
  nombre: string
  cargo: string
  supervisor: string
  inicioContrato: string
  finEstimado: string
  claseContrato: string
  sindicalizado: boolean
  sindicatoNombre: string
  sucursal: string
  zona: string
  jornada: string
}

export interface GeoDayTurn {
  isoDate: string
  sala: string
  horarioRaw: string
  horarioClean: string
  colacion: string
  permiso: string
  status: 'asignado' | 'libre' | 'no_planificado' | 'permiso' | 'sin_registro' | 'fuera_rango'
  isNight?: boolean
}

export interface AsignacionWeekDay {
  isoDate: string
  label: string // Ej: "Lun 01"
  dayName: string
  inFileRange: boolean
}

export interface GeoWeekBlock {
  index: number // 1..N
  key: string   // Ej: "sem_1"
  name: string  // Ej: "Semana 1"
  weekStart: string
  weekEnd: string
  shortRange: string // Ej: "30/11 - 06/12"
  label: string      // Ej: "Semana 1 (Lun 30/11 - Dom 06/12)"
  days: AsignacionWeekDay[]
  activeShiftCount: number
  assignedWorkersCount: number
}

export interface GeoParsedData {
  fileName: string
  totalRows: number
  minDate: string
  maxDate: string
  existingDates: Set<string>
  weeks: GeoWeekBlock[]
  // key: normalized RUT -> Map<isoDate, GeoDayTurn>
  byRut: Map<string, Map<string, GeoDayTurn>>
}

export interface DotacionParsedData {
  fileName: string
  workers: AsignacionDotacionWorker[]
}

export interface WorkerWeekStats {
  diasAsignados: number
  salas: string[]
  hasNight: boolean
}

export interface AsignacionRow extends AsignacionDotacionWorker {
  days: Record<string, GeoDayTurn>
  byWeek: Record<string, WorkerWeekStats>
  salasUnicas: string[] // Salas únicas asignadas en todo el período
  multiSala: boolean
  diasAsignados: number // Total días planificados del período/mes
  diasLibre: number
  diasNoPlanificado: number
  diasPermiso: number
  diasSinRegistro: number
  tieneAsignacion: boolean
  estadoSemana: 'asignado' | 'permiso' | 'sin_asignar'
  estadoLabel: string
  hasNightShift: boolean
  nightDaysCount: number
}

export interface AsignacionSummary {
  totalDotacion: number
  conAsignacion: number
  sinAsignacion: number
  conPermiso: number
  multiSala: number
  turnoNoche: number
  coberturaPct: number
}

export interface SupervisorSummaryRow {
  supervisor: string
  zona: string
  totalDotacion: number
  conAsignacion: number
  sinAsignacion: number
  conPermiso: number
  multiSala: number
  turnoNoche: number
  coberturaPct: number
  byWeekAssigned: Record<string, number>
}

const DAY_NAMES_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const TIME_RANGE_REGEX = /\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/

/** Normaliza RUT chileno: sin puntos, sin espacios, sin ceros a la izquierda, DV mayúscula */
export function normalizeRut(raw: any): string {
  if (raw === null || raw === undefined) return ''
  let s = String(raw).trim().toUpperCase().replace(/\./g, '').replace(/\s+/g, '')
  if (!s) return ''
  if (!s.includes('-') && s.length >= 2) {
    s = `${s.slice(0, -1)}-${s.slice(-1)}`
  }
  return s.replace(/^0+/, '')
}

/** Normaliza texto para búsqueda instantánea (sin tildes, minúsculas) */
export function normalizeSearchText(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Turno Nocturno estrictamente por HORA DE INICIO en Columna G:
 * 21:00 a 04:59 inclusive (horaInicio >= 21 || horaInicio < 5).
 * Turnos de tarde como 14:00 - 22:00 son Diurnos (false).
 */
export function isNightShift(turnoColumnaG: string): boolean {
  const raw = String(turnoColumnaG || '').trim()
  if (!raw) return false
  const lower = raw.toLowerCase()
  if (
    lower.includes('libre') ||
    lower.includes('descanso') ||
    lower.includes('franco') ||
    lower.includes('vacacion') ||
    lower.includes('no planificado') ||
    lower.includes('sin turno')
  ) {
    return false
  }
  const clean = raw.replace(/\([^)]*\)/g, '').trim()
  const startMatch = clean.match(/(\d{1,2}):(\d{2})/)
  if (!startMatch) return false
  const startHour = Number(startMatch[1])
  if (!Number.isFinite(startHour) || startHour < 0 || startHour > 23) return false
  return startHour >= 21 || startHour < 5
}

const cellToText = (val: any): string => {
  if (val === null || val === undefined) return ''
  if (val instanceof Date) {
    if (val.getUTCFullYear() >= 9999) return ''
    return val.toISOString().slice(0, 10)
  }
  if (typeof val === 'object') {
    if (val.result !== undefined) return cellToText(val.result)
    if (val.text !== undefined) return String(val.text).trim()
    if (Array.isArray(val.richText)) return val.richText.map((x: any) => x.text || '').join('').trim()
  }
  return String(val).trim()
}

/** Parser robusto DD-MM-YYYY (ignora prefijos Lun/Mar/Dom y sufijos "(F)" de feriados) */
export function parseGeoDate(raw: any): string {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    if (raw.getUTCFullYear() < 1950 || raw.getUTCFullYear() > 2100) return ''
    return raw.toISOString().slice(0, 10)
  }
  const s = cellToText(raw)
  if (!s) return ''
  const strict = s.match(/\b(\d{2})-(\d{2})-(\d{4})\b/)
  if (strict) return `${strict[3]}-${strict[2]}-${strict[1]}`
  const flex = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/)
  if (flex) return `${flex[3]}-${flex[2].padStart(2, '0')}-${flex[1].padStart(2, '0')}`
  const iso = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  return ''
}

function getMondayIso(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  const day = dt.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  dt.setUTCDate(dt.getUTCDate() + diff)
  return dt.toISOString().slice(0, 10)
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

function formatDateShort(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

function formatDayMonth(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || ''
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

export function buildAllWeekBlocks(minDate: string, maxDate: string, existingDates: Set<string>): GeoWeekBlock[] {
  if (!minDate || !maxDate) return []
  const weeks: GeoWeekBlock[] = []
  let cursorMonday = getMondayIso(minDate)
  let index = 1

  while (cursorMonday <= maxDate && index <= 12) {
    const weekEnd = addDaysIso(cursorMonday, 6)
    const days: AsignacionWeekDay[] = []
    for (let i = 0; i < 7; i++) {
      const iso = addDaysIso(cursorMonday, i)
      const [y, m, d] = iso.split('-').map(Number)
      const dayName = DAY_NAMES_SHORT[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
      days.push({
        isoDate: iso,
        dayName,
        label: `${dayName} ${String(d).padStart(2, '0')}`,
        inFileRange: existingDates.has(iso)
      })
    }
    const shortRange = `${formatDayMonth(cursorMonday)} - ${formatDayMonth(weekEnd)}`
    weeks.push({
      index,
      key: `sem_${index}`,
      name: `Semana ${index}`,
      weekStart: cursorMonday,
      weekEnd,
      shortRange,
      label: `Semana ${index} (Lun ${formatDayMonth(cursorMonday)} - Dom ${formatDayMonth(weekEnd)})`,
      days,
      activeShiftCount: 0,
      assignedWorkersCount: 0
    })
    cursorMonday = addDaysIso(cursorMonday, 7)
    index++
  }
  return weeks
}

export function parseHorario(raw: string, permiso: string): {
  horarioClean: string
  colacion: string
  status: GeoDayTurn['status']
  isNight: boolean
} {
  const cleanPermiso = (permiso || '').trim()
  const hasRealPermiso = cleanPermiso !== '' && cleanPermiso.toLowerCase() !== 'ninguno'
  const t = (raw || '').trim()
  const lower = t.toLowerCase()

  if (TIME_RANGE_REGEX.test(t)) {
    const colMatch = t.match(/\(([^)]+)\)/)
    const colacion = colMatch ? colMatch[1].trim() : ''
    const horarioClean = t.replace(/\([^)]*\)/g, '').trim()
    return { horarioClean, colacion, status: 'asignado', isNight: isNightShift(t) }
  }
  if (hasRealPermiso) {
    return { horarioClean: cleanPermiso, colacion: '', status: 'permiso', isNight: false }
  }
  if (lower.includes('descanso') || lower.includes('libre') || lower.includes('franco')) {
    return { horarioClean: 'LIBRE', colacion: '', status: 'libre', isNight: false }
  }
  if (lower.includes('no planificado')) {
    return { horarioClean: 'Libre / No Planif.', colacion: '', status: 'no_planificado', isNight: false }
  }
  return { horarioClean: '', colacion: '', status: 'sin_registro', isNight: false }
}

const TURN_PRIORITY: Record<GeoDayTurn['status'], number> = {
  asignado: 5,
  permiso: 4,
  libre: 3,
  no_planificado: 2,
  sin_registro: 1,
  fuera_rango: 0
}

/** Detecta el tipo de archivo leyendo únicamente las primeras 5 filas (agnóstico al nombre) */
export async function parseAsignacionFile(file: File): Promise<
  | { type: 'dotacion'; data: DotacionParsedData }
  | { type: 'geovictoria'; data: GeoParsedData }
> {
  const buffer = await file.arrayBuffer()
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer)
  const ws = wb.worksheets[0]
  if (!ws) throw new Error('El archivo Excel no contiene hojas válidas.')

  let headerRowIdx = -1
  let detectedType: 'dotacion' | 'geovictoria' | null = null

  for (let r = 1; r <= Math.min(5, ws.rowCount); r++) {
    const row = ws.getRow(r)
    const vals: string[] = []
    for (let c = 1; c <= Math.min(ws.columnCount, 70); c++) {
      vals.push(cellToText(row.getCell(c).value).toLowerCase())
    }
    const joined = vals.join('|')
    if (joined.includes('identificador') && joined.includes('grupo') && joined.includes('turno')) {
      headerRowIdx = r
      detectedType = 'geovictoria'
      break
    }
    if (joined.includes('rut') && (joined.includes('inicio contrato') || joined.includes('nombre supervisor'))) {
      headerRowIdx = r
      detectedType = 'dotacion'
      break
    }
  }

  if (!detectedType || headerRowIdx === -1) {
    throw new Error(
      'Estructura no reconocida. Sube el archivo de "Dotación Vigente" (Rut, Inicio Contrato, Nombre Supervisor) o "Asistencia GeoVictoria" (Identificador, Grupo, Fecha, Turno).'
    )
  }

  if (detectedType === 'dotacion') {
    const workers: AsignacionDotacionWorker[] = []
    const seen = new Set<string>()
    for (let r = headerRowIdx + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r)
      const rutDisplay = cellToText(row.getCell(1).value) // A: Rut
      const rut = normalizeRut(rutDisplay)
      if (!rut || seen.has(rut)) continue
      seen.add(rut)

      const nombreP = [
        cellToText(row.getCell(3).value),
        cellToText(row.getCell(4).value),
        cellToText(row.getCell(5).value)
      ]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()

      const inicioContrato = cellToText(row.getCell(27).value) // AA
      const finEstimadoRaw = cellToText(row.getCell(29).value) // AC
      const claseContrato = cellToText(row.getCell(33).value)  // AG
      const supervisor = cellToText(row.getCell(37).value) || 'SIN SUPERVISOR' // AK
      const sucursal = cellToText(row.getCell(39).value)       // AM
      const zona = cellToText(row.getCell(41).value)           // AO
      const cargo = cellToText(row.getCell(44).value) || 'SIN CARGO' // AR
      const jornada = cellToText(row.getCell(50).value)        // AX
      const sindicatoNombre = cellToText(row.getCell(62).value) // BJ
      const isNoSind = !sindicatoNombre || sindicatoNombre.toLowerCase().includes('no sindicalizado')

      workers.push({
        rut,
        rutDisplay,
        nombre: nombreP,
        cargo,
        supervisor,
        inicioContrato,
        finEstimado: finEstimadoRaw,
        claseContrato,
        sindicalizado: !isNoSind,
        sindicatoNombre: isNoSind ? 'No sindicalizado' : sindicatoNombre,
        sucursal,
        zona,
        jornada
      })
    }

    workers.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    return { type: 'dotacion', data: { fileName: file.name, workers } }
  }

  // Barrido cronológico integral sobre TODAS las fechas de GeoVictoria
  const byRut = new Map<string, Map<string, GeoDayTurn>>()
  const existingDates = new Set<string>()
  let minDate = ''
  let maxDate = ''
  let totalRows = 0

  for (let r = headerRowIdx + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const rut = normalizeRut(row.getCell(3).value) // C: Identificador
    if (!rut) continue
    const isoDate = parseGeoDate(row.getCell(5).value) // E: Fecha
    if (!isoDate) continue

    const sala = cellToText(row.getCell(4).value)       // D: Grupo
    const permiso = cellToText(row.getCell(6).value)    // F: Permiso
    const horarioRaw = cellToText(row.getCell(7).value) // G: Turno
    const { horarioClean, colacion, status, isNight } = parseHorario(horarioRaw, permiso)

    let rutMap = byRut.get(rut)
    if (!rutMap) {
      rutMap = new Map()
      byRut.set(rut, rutMap)
    }
    const existing = rutMap.get(isoDate)
    if (!existing || TURN_PRIORITY[status] > TURN_PRIORITY[existing.status]) {
      rutMap.set(isoDate, { isoDate, sala, horarioRaw, horarioClean, colacion, permiso, status, isNight })
    }

    existingDates.add(isoDate)
    if (!minDate || isoDate < minDate) minDate = isoDate
    if (!maxDate || isoDate > maxDate) maxDate = isoDate
    totalRows++
  }

  const weeks = buildAllWeekBlocks(minDate, maxDate, existingDates)

  return {
    type: 'geovictoria',
    data: { fileName: file.name, totalRows, minDate, maxDate, existingDates, weeks, byRut }
  }
}

export function buildAsignacionFullMatrix(
  dotacion: AsignacionDotacionWorker[],
  geo: GeoParsedData
): {
  weeks: GeoWeekBlock[]
  periodLabel: string
  rows: AsignacionRow[]
  summary: AsignacionSummary
  supervisorSummary: SupervisorSummaryRow[]
} {
  const weeks = geo.weeks.map((w) => ({
    ...w,
    activeShiftCount: 0,
    assignedWorkersCount: 0
  }))
  const existingDates = geo.existingDates
  const rows: AsignacionRow[] = []

  let conAsignacion = 0
  let sinAsignacion = 0
  let conPermiso = 0
  let multiSala = 0
  let turnoNoche = 0
  const supMap = new Map<string, SupervisorSummaryRow>()

  for (const w of dotacion) {
    const rutMap = geo.byRut.get(w.rut)
    const days: Record<string, GeoDayTurn> = {}
    const byWeek: Record<string, WorkerWeekStats> = {}
    const salasSet = new Set<string>()
    let diasAsignados = 0
    let diasLibre = 0
    let diasNoPlanificado = 0
    let diasPermiso = 0
    let diasSinRegistro = 0
    let nightDaysCount = 0

    for (const wk of weeks) {
      let wkAssigned = 0
      let wkNight = false
      const wkSalas = new Set<string>()

      for (const wd of wk.days) {
        const found = rutMap?.get(wd.isoDate)
        if (found) {
          const isNight = found.status === 'asignado' && isNightShift(found.horarioRaw || found.horarioClean)
          days[wd.isoDate] = { ...found, isNight }
          if (found.status === 'asignado') {
            diasAsignados++
            wkAssigned++
            wk.activeShiftCount++
            if (isNight) {
              nightDaysCount++
              wkNight = true
            }
            if (found.sala) {
              salasSet.add(found.sala)
              wkSalas.add(found.sala)
            }
          } else if (found.status === 'libre') {
            diasLibre++
          } else if (found.status === 'no_planificado') {
            diasNoPlanificado++
          } else if (found.status === 'permiso') {
            diasPermiso++
          } else {
            diasSinRegistro++
          }
        } else if (existingDates.has(wd.isoDate)) {
          days[wd.isoDate] = {
            isoDate: wd.isoDate,
            sala: '',
            horarioRaw: '',
            horarioClean: '',
            colacion: '',
            permiso: '',
            status: 'sin_registro',
            isNight: false
          }
          diasSinRegistro++
        } else {
          days[wd.isoDate] = {
            isoDate: wd.isoDate,
            sala: '',
            horarioRaw: '',
            horarioClean: '',
            colacion: '',
            permiso: '',
            status: 'fuera_rango',
            isNight: false
          }
        }
      }

      if (wkAssigned > 0) wk.assignedWorkersCount++
      byWeek[wk.key] = {
        diasAsignados: wkAssigned,
        salas: Array.from(wkSalas),
        hasNight: wkNight
      }
    }

    const salasUnicas = Array.from(salasSet)
    const isMulti = salasUnicas.length > 1
    const tieneAsignacion = diasAsignados > 0
    const hasNightShift = nightDaysCount > 0

    let estadoSemana: AsignacionRow['estadoSemana']
    let estadoLabel: string
    if (tieneAsignacion) {
      estadoSemana = 'asignado'
      estadoLabel = isMulti ? 'Asignado (Multi-sala)' : 'Asignado'
      conAsignacion++
    } else if (diasPermiso > 0) {
      estadoSemana = 'permiso'
      estadoLabel = 'Con Permiso'
      sinAsignacion++
    } else {
      estadoSemana = 'sin_asignar'
      estadoLabel = 'Sin asignar'
      sinAsignacion++
    }

    if (diasPermiso > 0) conPermiso++
    if (isMulti) multiSala++
    if (hasNightShift) turnoNoche++

    const supKey = w.supervisor || 'SIN SUPERVISOR'
    const zonaKey = w.zona || 'SIN ZONA'
    const groupKey = `${supKey}__${zonaKey}`
    let sup = supMap.get(groupKey)
    if (!sup) {
      sup = {
        supervisor: supKey,
        zona: zonaKey,
        totalDotacion: 0,
        conAsignacion: 0,
        sinAsignacion: 0,
        conPermiso: 0,
        multiSala: 0,
        turnoNoche: 0,
        coberturaPct: 0,
        byWeekAssigned: {}
      }
      for (const wk of weeks) sup.byWeekAssigned[wk.key] = 0
      supMap.set(groupKey, sup)
    }
    sup.totalDotacion++
    if (tieneAsignacion) sup.conAsignacion++
    else sup.sinAsignacion++
    if (diasPermiso > 0) sup.conPermiso++
    if (isMulti) sup.multiSala++
    if (hasNightShift) sup.turnoNoche++
    for (const wk of weeks) {
      if ((byWeek[wk.key]?.diasAsignados || 0) > 0) {
        sup.byWeekAssigned[wk.key] = (sup.byWeekAssigned[wk.key] || 0) + 1
      }
    }

    rows.push({
      ...w,
      days,
      byWeek,
      salasUnicas,
      multiSala: isMulti,
      diasAsignados,
      diasLibre,
      diasNoPlanificado,
      diasPermiso,
      diasSinRegistro,
      tieneAsignacion,
      estadoSemana,
      estadoLabel,
      hasNightShift,
      nightDaysCount
    })
  }

  const totalDotacion = rows.length
  const coberturaPct = totalDotacion > 0 ? conAsignacion / totalDotacion : 0
  const periodLabel =
    geo.minDate && geo.maxDate
      ? `${formatDateShort(geo.minDate)} al ${formatDateShort(geo.maxDate)}`
      : ''

  const supervisorSummary = Array.from(supMap.values())
    .map((s) => ({
      ...s,
      coberturaPct: s.totalDotacion > 0 ? s.conAsignacion / s.totalDotacion : 0
    }))
    .sort((a, b) => a.coberturaPct - b.coberturaPct || b.sinAsignacion - a.sinAsignacion)

  return {
    weeks,
    periodLabel,
    rows,
    summary: { totalDotacion, conAsignacion, sinAsignacion, conPermiso, multiSala, turnoNoche, coberturaPct },
    supervisorSummary
  }
}

const WEEK_HEADER_COLORS = ['FF1D4ED8', 'FF0F766E', 'FF6D28D9', 'FFB45309', 'FFBE123C', 'FF0369A1']

function styleDayCell(cell: ExcelJS.Cell, turn: GeoDayTurn | undefined) {
  const st = turn?.status
  if (st === 'fuera_rango') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
    cell.font = { color: { argb: 'FF94A3B8' }, size: 9 }
    cell.alignment = { vertical: 'middle', horizontal: 'center' }
  } else if (st === 'sin_registro' || !st) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
    cell.font = { color: { argb: 'FFB91C1C' }, size: 9 }
  } else if (st === 'no_planificado') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
    cell.font = { color: { argb: 'FF475569' }, size: 9 }
  } else if (st === 'libre') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
    cell.font = { color: { argb: 'FF334155' }, size: 9, bold: true }
  } else if (st === 'permiso') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } }
    cell.font = { color: { argb: 'FF0369A1' }, size: 9 }
  } else if (isNightShift(turn!.horarioRaw || turn!.horarioClean)) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
    cell.font = { color: { argb: 'FF5B21B6' }, size: 9, bold: true }
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } }
    cell.font = { color: { argb: 'FF166534' }, size: 9 }
  }
}

function formatDayCellText(turn: GeoDayTurn | undefined): string {
  if (!turn || turn.status === 'sin_registro') return 'Sin registro'
  if (turn.status === 'fuera_rango') return '—'
  if (turn.status === 'libre') return 'LIBRE'
  if (turn.status === 'no_planificado') return 'Libre / No Planif.'
  if (turn.status === 'permiso') return `PERMISO: ${turn.permiso}`
  const isN = isNightShift(turn.horarioRaw || turn.horarioClean)
  const permExtra = turn.permiso && turn.permiso.toLowerCase() !== 'ninguno' ? `\n[${turn.permiso}]` : ''
  return `${isN ? '🌙 ' : ''}${turn.horarioClean}${turn.sala ? `\n${turn.sala}` : ''}${permExtra}`
}

export async function exportAsignacionSalasExcel(
  periodLabel: string,
  weeks: GeoWeekBlock[],
  rows: AsignacionRow[],
  supervisorSummary: SupervisorSummaryRow[]
) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'SmartReport'
  const genDate = new Date().toLocaleString('es-CL')
  const allDays = weeks.flatMap((w) => w.days)

  // ================= HOJA 1: Consolidado Mes (Semanas) =================
  const ws1 = wb.addWorksheet('Consolidado Mes (Semanas)')
  const workerHeaders = [
    'RUT',
    'Trabajador',
    'Cargo',
    'Supervisor',
    'Sucursal',
    'Zona',
    'Jornada',
    'Inicio Contrato',
    'Fin Estimado',
    'Sindicalizado'
  ]
  const summaryHeaders = [
    'Salas Asignadas (Mes)',
    'Total Días Plan. (Mes)',
    'Turno Nocturno (>=21h)'
  ]
  const totalCols = workerHeaders.length + summaryHeaders.length + allDays.length

  // Fila 1: Título y período exacto
  const titleRow = ws1.addRow([`ASIGNACIÓN SALAS — Período: ${periodLabel}   |   Generado: ${genDate}`])
  ws1.mergeCells(1, 1, 1, totalCols)
  titleRow.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  titleRow.alignment = { vertical: 'middle', horizontal: 'left' }
  titleRow.height = 26

  // Fila 2: Encabezados agrupados por bloque semanal
  const groupRowValues = new Array(totalCols).fill('')
  const r2 = ws1.addRow(groupRowValues)
  r2.height = 22

  ws1.mergeCells(2, 1, 2, workerHeaders.length)
  const gDatos = ws1.getCell(2, 1)
  gDatos.value = 'DATOS TRABAJADOR'
  gDatos.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }
  gDatos.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
  gDatos.alignment = { vertical: 'middle', horizontal: 'center' }

  const sumStartCol = workerHeaders.length + 1
  ws1.mergeCells(2, sumStartCol, 2, sumStartCol + summaryHeaders.length - 1)
  const gSum = ws1.getCell(2, sumStartCol)
  gSum.value = 'RESUMEN MES'
  gSum.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } }
  gSum.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
  gSum.alignment = { vertical: 'middle', horizontal: 'center' }

  let colCursor = sumStartCol + summaryHeaders.length
  weeks.forEach((wk, wi) => {
    ws1.mergeCells(2, colCursor, 2, colCursor + 6)
    const gWk = ws1.getCell(2, colCursor)
    gWk.value = `${wk.name.toUpperCase()} (${formatDayMonth(wk.weekStart)} al ${formatDayMonth(wk.weekEnd)})`
    gWk.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WEEK_HEADER_COLORS[wi % WEEK_HEADER_COLORS.length] } }
    gWk.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    gWk.alignment = { vertical: 'middle', horizontal: 'center' }
    colCursor += 7
  })

  // Fila 3: Sub-encabezados con autofiltro
  const subHeaders = [...workerHeaders, ...summaryHeaders, ...allDays.map((d) => d.label)]
  const hRow = ws1.addRow(subHeaders)
  hRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
  hRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  hRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  hRow.height = 24
  ws1.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: totalCols } }

  for (const r of rows) {
    const rowIsNight = allDays.some((d) => {
      const t = r.days[d.isoDate]
      return t?.status === 'asignado' && isNightShift(t.horarioRaw || t.horarioClean)
    })
    const exRow = ws1.addRow([
      r.rutDisplay || r.rut,
      r.nombre,
      r.cargo,
      r.supervisor,
      r.sucursal,
      r.zona,
      r.jornada,
      r.inicioContrato,
      r.finEstimado || r.claseContrato || '',
      r.sindicalizado ? 'Sí' : 'No',
      r.salasUnicas.join(' | '),
      r.diasAsignados,
      rowIsNight ? 'Sí' : 'No',
      ...allDays.map((d) => formatDayCellText(r.days[d.isoDate]))
    ])
    exRow.alignment = { vertical: 'middle', wrapText: true }
    exRow.getCell(12).alignment = { vertical: 'middle', horizontal: 'center' }
    exRow.getCell(13).alignment = { vertical: 'middle', horizontal: 'center' }
    if (rowIsNight) {
      exRow.getCell(13).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
      exRow.getCell(13).font = { color: { argb: 'FF5B21B6' }, bold: true }
    }
    allDays.forEach((d, idx) => {
      styleDayCell(exRow.getCell(14 + idx), r.days[d.isoDate])
    })
  }

  ws1.columns = subHeaders.map((_, i) => ({
    width: i === 1 || i === 3 ? 30 : i === 10 ? 34 : i >= 13 ? 21 : 16
  }))
  ws1.views = [{ state: 'frozen', xSplit: 2, ySplit: 3 }]

  // ================= HOJAS 2..N: Semana 1, Semana 2, ... =================
  weeks.forEach((wk, wi) => {
    const wsW = wb.addWorksheet(wk.name)
    const wkHeaders = [
      'RUT',
      'Trabajador',
      'Cargo',
      'Supervisor',
      'Zona',
      'Salas Semana',
      'Días Plan. Semana',
      ...wk.days.map((d) => d.label)
    ]
    const bRow = wsW.addRow([`${wk.label}   |   Período archivo: ${periodLabel}`])
    wsW.mergeCells(1, 1, 1, wkHeaders.length)
    bRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    bRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WEEK_HEADER_COLORS[wi % WEEK_HEADER_COLORS.length] } }
    bRow.height = 24
    bRow.alignment = { vertical: 'middle', horizontal: 'left' }

    const wh = wsW.addRow(wkHeaders)
    wh.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    wh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
    wh.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    wh.height = 24
    wsW.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: wkHeaders.length } }

    for (const r of rows) {
      const wsStats = r.byWeek[wk.key] || { diasAsignados: 0, salas: [] }
      const wr = wsW.addRow([
        r.rutDisplay || r.rut,
        r.nombre,
        r.cargo,
        r.supervisor,
        r.zona,
        wsStats.salas.join(' | '),
        wsStats.diasAsignados,
        ...wk.days.map((d) => formatDayCellText(r.days[d.isoDate]))
      ])
      wr.alignment = { vertical: 'middle', wrapText: true }
      wr.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' }
      wk.days.forEach((d, idx) => {
        styleDayCell(wr.getCell(8 + idx), r.days[d.isoDate])
      })
    }
    wsW.columns = wkHeaders.map((_, i) => ({
      width: i === 1 || i === 3 ? 30 : i === 5 ? 32 : i >= 7 ? 22 : 16
    }))
    wsW.views = [{ state: 'frozen', xSplit: 2, ySplit: 2 }]
  })

  // ================= HOJA: Resumen Supervisores =================
  const wsSup = wb.addWorksheet('Resumen Supervisores')
  const supHeaders = [
    'Supervisor',
    'Zona',
    'Total Dotación',
    'Con Turno (Mes)',
    'Sin Turno (Mes)',
    '% Cobertura Mes',
    'Turnos Nocturnos',
    ...weeks.map((w) => `% Cob. ${w.name}`)
  ]
  const sh = wsSup.addRow(supHeaders)
  sh.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  sh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  sh.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  sh.height = 24

  for (const s of supervisorSummary) {
    const sr = wsSup.addRow([
      s.supervisor,
      s.zona,
      s.totalDotacion,
      s.conAsignacion,
      s.sinAsignacion,
      s.coberturaPct,
      s.turnoNoche,
      ...weeks.map((w) => (s.totalDotacion > 0 ? (s.byWeekAssigned[w.key] || 0) / s.totalDotacion : 0))
    ])
    sr.getCell(6).numFmt = '0.0%'
    sr.getCell(6).alignment = { horizontal: 'center' }
    weeks.forEach((_, idx) => {
      const c = sr.getCell(8 + idx)
      c.numFmt = '0.0%'
      c.alignment = { horizontal: 'center' }
    })
  }
  wsSup.columns = supHeaders.map((_, i) => ({ width: i === 0 ? 36 : i === 1 ? 22 : 16 }))
  wsSup.views = [{ state: 'frozen', ySplit: 1 }]

  // ================= HOJA: Turnos Nocturnos =================
  const wsNight = wb.addWorksheet('Turnos Nocturnos')
  const nightHeaders = ['RUT', 'Trabajador', 'Cargo', 'Supervisor', 'Semana', 'Fecha', 'Día', 'Horario Nocturno', 'Sala / Local']
  const nh = wsNight.addRow(nightHeaders)
  nh.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  nh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4C1D95' } }
  nh.alignment = { vertical: 'middle', horizontal: 'center' }
  nh.height = 24

  for (const r of rows) {
    for (const wk of weeks) {
      for (const d of wk.days) {
        const turn = r.days[d.isoDate]
        if (turn?.status === 'asignado' && isNightShift(turn.horarioRaw || turn.horarioClean)) {
          const nr = wsNight.addRow([
            r.rutDisplay || r.rut,
            r.nombre,
            r.cargo,
            r.supervisor,
            wk.name,
            formatDateShort(d.isoDate),
            d.dayName,
            turn.horarioClean || turn.horarioRaw,
            turn.sala
          ])
          nr.getCell(8).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
          nr.getCell(8).font = { color: { argb: 'FF5B21B6' }, bold: true }
          nr.getCell(8).alignment = { horizontal: 'center' }
        }
      }
    }
  }
  wsNight.columns = [
    { width: 15 }, { width: 32 }, { width: 24 }, { width: 30 }, { width: 12 }, { width: 12 }, { width: 8 }, { width: 19 }, { width: 34 }
  ]
  wsNight.views = [{ state: 'frozen', ySplit: 1 }]

  // ================= HOJA: Sábana Auditoría =================
  const wsAud = wb.addWorksheet('Sábana Auditoría')
  const audHeaders = ['RUT', 'Trabajador', 'Cargo', 'Supervisor', 'Semana', 'Fecha', 'Día', 'Estado', 'Horario', 'Turno Nocturno', 'Sala / Local', 'Permiso']
  const ah = wsAud.addRow(audHeaders)
  ah.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ah.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  ah.alignment = { vertical: 'middle', horizontal: 'center' }
  ah.height = 24

  for (const r of rows) {
    for (const wk of weeks) {
      for (const d of wk.days) {
        const turn = r.days[d.isoDate]
        if (!turn || turn.status === 'fuera_rango') continue
        if (turn.status !== 'asignado' && turn.status !== 'permiso') continue
        const isN = turn.status === 'asignado' && isNightShift(turn.horarioRaw || turn.horarioClean)
        wsAud.addRow([
          r.rutDisplay || r.rut,
          r.nombre,
          r.cargo,
          r.supervisor,
          wk.name,
          formatDateShort(d.isoDate),
          d.dayName,
          turn.status === 'asignado' ? 'Asignado' : 'Permiso / Ausencia',
          turn.horarioClean || turn.horarioRaw,
          isN ? 'Sí' : 'No',
          turn.sala,
          turn.permiso && turn.permiso.toLowerCase() !== 'ninguno' ? turn.permiso : ''
        ])
      }
    }
  }
  wsAud.columns = [
    { width: 15 }, { width: 32 }, { width: 24 }, { width: 30 }, { width: 12 }, { width: 12 }, { width: 8 }, { width: 18 }, { width: 18 }, { width: 14 }, { width: 36 }, { width: 18 }
  ]
  wsAud.views = [{ state: 'frozen', ySplit: 1 }]

  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safePeriod = periodLabel.replace(/[^a-zA-Z0-9_-]+/g, '_')
  a.download = `Asignacion_Salas_${safePeriod}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
