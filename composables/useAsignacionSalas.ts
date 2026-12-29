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
  status: 'asignado' | 'libre' | 'no_planificado' | 'permiso' | 'sin_asignar'
  isNight?: boolean
}

export interface GeoAvailableWeek {
  weekStart: string
  weekEnd: string
  label: string
  dayCount: number
  activeShiftCount: number
  hasActiveShifts: boolean
}

export interface GeoParsedData {
  fileName: string
  totalRows: number
  availableWeeks: GeoAvailableWeek[]
  defaultWeekStart: string
  // key: normalized RUT -> Map<isoDate, GeoDayTurn>
  byRut: Map<string, Map<string, GeoDayTurn>>
}

export interface DotacionParsedData {
  fileName: string
  workers: AsignacionDotacionWorker[]
}

export interface AsignacionWeekDay {
  isoDate: string
  label: string // Ej: "Lun 14"
  dayName: string
}

export interface AsignacionRow extends AsignacionDotacionWorker {
  days: Record<string, GeoDayTurn>
  salasUnicas: string[]
  salasPeriodo: string[]
  multiSala: boolean
  diasAsignados: number
  diasLibre: number
  diasNoPlanificado: number
  diasPermiso: number
  diasSinAsignar: number
  tieneAsignacion: boolean
  tieneAsignacionPeriodo: boolean
  estadoSemana: 'asignado' | 'asignado_periodo' | 'permiso' | 'sin_asignar'
  estadoLabel: string
  hasNightShift: boolean
  nightDaysCount: number
}

export interface AsignacionSummary {
  totalDotacion: number
  conAsignacion: number
  enPeriodoSinTurno: number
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
  s = s.replace(/^0+/, '')
  return s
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
 * Detecta si un turno de Columna G corresponde a Turno Nocturno.
 * Regla estricta (solo hora de inicio): 21:00–04:59 inclusive (horaInicio >= 21 || horaInicio < 5).
 * Ignora la hora de término, por lo que turnos de tarde como 14:00 - 22:00 son diurnos (false).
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

/**
 * Parser robusto de Fecha GeoVictoria.
 * Extrae estrictamente DD-MM-YYYY (ignorando prefijos Lun/Mar/Dom y sufijos como "(F)" de feriado).
 */
export function parseGeoDate(raw: any): string {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    if (raw.getUTCFullYear() < 1950 || raw.getUTCFullYear() > 2100) return ''
    return raw.toISOString().slice(0, 10)
  }
  const s = cellToText(raw)
  if (!s) return ''
  // Regex estricta DD-MM-YYYY (ignora "Mar ", "Dom ", " (F)", etc.)
  const strict = s.match(/\b(\d{2})-(\d{2})-(\d{4})\b/)
  if (strict) return `${strict[3]}-${strict[2]}-${strict[1]}`
  // Fallback DD/MM/YYYY o D-M-YYYY
  const flex = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/)
  if (flex) return `${flex[3]}-${flex[2].padStart(2, '0')}-${flex[1].padStart(2, '0')}`
  // Fallback ISO YYYY-MM-DD
  const iso = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  return ''
}

function getMondayIso(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  const day = dt.getUTCDay() // 0=Dom, 1=Lun
  const diff = day === 0 ? -6 : 1 - day
  dt.setUTCDate(dt.getUTCDate() + diff)
  return dt.toISOString().slice(0, 10)
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function buildWeekDays(weekStartIso: string): AsignacionWeekDay[] {
  const days: AsignacionWeekDay[] = []
  for (let i = 0; i < 7; i++) {
    const iso = addDaysIso(weekStartIso, i)
    const [y, m, d] = iso.split('-').map(Number)
    const dt = new Date(Date.UTC(y, m - 1, d))
    const dayName = DAY_NAMES_SHORT[dt.getUTCDay()]
    days.push({
      isoDate: iso,
      dayName,
      label: `${dayName} ${String(d).padStart(2, '0')}`
    })
  }
  return days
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

  // 1. Con turno horario válido (ej. "08:00 - 16:00(30 mins)")
  if (TIME_RANGE_REGEX.test(t)) {
    const colMatch = t.match(/\(([^)]+)\)/)
    const colacion = colMatch ? colMatch[1].trim() : ''
    const horarioClean = t.replace(/\([^)]*\)/g, '').trim()
    return {
      horarioClean,
      colacion,
      status: 'asignado',
      isNight: isNightShift(t)
    }
  }

  // 2. Permiso o ausencia especial (distinto de "Ninguno")
  if (hasRealPermiso) {
    return {
      horarioClean: cleanPermiso,
      colacion: '',
      status: 'permiso',
      isNight: false
    }
  }

  // 3. Descanso / Libre explícito
  if (lower.includes('descanso') || lower.includes('libre') || lower.includes('franco')) {
    return { horarioClean: 'LIBRE', colacion: '', status: 'libre', isNight: false }
  }

  // 4. Fila presente en GeoVictoria con "No Planificado" -> neutral (NO error "Sin asignar")
  if (lower.includes('no planificado')) {
    return { horarioClean: 'Libre / No Planif.', colacion: '', status: 'no_planificado', isNight: false }
  }

  // 5. Sin turno / vacío
  return { horarioClean: '', colacion: '', status: 'sin_asignar', isNight: false }
}

function formatDateShort(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

/** Prioridad de estados al deduplicar filas para un mismo RUT + Fecha */
const TURN_PRIORITY: Record<GeoDayTurn['status'], number> = {
  asignado: 4,
  permiso: 3,
  libre: 2,
  no_planificado: 1,
  sin_asignar: 0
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
        cellToText(row.getCell(3).value), // C: Nombre
        cellToText(row.getCell(4).value), // D: Ap.Paterno
        cellToText(row.getCell(5).value)  // E: Apellido de soltera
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

  // GeoVictoria: indexación ultrarrápida con Map (soporta 40k+ filas)
  const byRut = new Map<string, Map<string, GeoDayTurn>>()
  const weekDaysMap = new Map<string, { dates: Set<string>; activeShiftCount: number }>()
  let totalRows = 0

  for (let r = headerRowIdx + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const rut = normalizeRut(row.getCell(3).value) // C: Identificador
    if (!rut) continue
    const isoDate = parseGeoDate(row.getCell(5).value) // E: Fecha (soporta "Dom 06-12-2026" y "Vie 25-12-2026 (F)")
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

    const wk = getMondayIso(isoDate)
    let wkEntry = weekDaysMap.get(wk)
    if (!wkEntry) {
      wkEntry = { dates: new Set(), activeShiftCount: 0 }
      weekDaysMap.set(wk, wkEntry)
    }
    wkEntry.dates.add(isoDate)
    if (status === 'asignado') wkEntry.activeShiftCount++
    totalRows++
  }

  const availableWeeks: GeoAvailableWeek[] = Array.from(weekDaysMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([weekStart, info]) => {
      const weekEnd = addDaysIso(weekStart, 6)
      return {
        weekStart,
        weekEnd,
        label: `Semana ${formatDateShort(weekStart).slice(0, 5)} al ${formatDateShort(weekEnd).slice(0, 5)}`,
        dayCount: info.dates.size,
        activeShiftCount: info.activeShiftCount,
        hasActiveShifts: info.activeShiftCount > 0
      }
    })

  // Por defecto: última semana que contenga AL MENOS 1 turno planificado activo
  const defaultWeek = availableWeeks.find((w) => w.hasActiveShifts) || availableWeeks[0]
  const defaultWeekStart = defaultWeek ? defaultWeek.weekStart : ''

  return {
    type: 'geovictoria',
    data: { fileName: file.name, totalRows, availableWeeks, defaultWeekStart, byRut }
  }
}

export function buildAsignacionMatrix(
  dotacion: AsignacionDotacionWorker[],
  geo: GeoParsedData,
  weekStart: string
): {
  weekDates: AsignacionWeekDay[]
  rows: AsignacionRow[]
  summary: AsignacionSummary
  supervisorSummary: SupervisorSummaryRow[]
} {
  const weekDates = buildWeekDays(weekStart)
  const rows: AsignacionRow[] = []

  let conAsignacion = 0
  let enPeriodoSinTurno = 0
  let sinAsignacion = 0
  let conPermiso = 0
  let multiSala = 0
  let turnoNoche = 0
  const supMap = new Map<string, SupervisorSummaryRow>()

  for (const w of dotacion) {
    const rutMap = geo.byRut.get(w.rut)
    const days: Record<string, GeoDayTurn> = {}
    const salasSemanaSet = new Set<string>()
    const salasPeriodoSet = new Set<string>()

    // Detectar salas con turno efectivo en TODO el archivo GeoVictoria (trazabilidad Part-Time)
    let tieneAsignacionPeriodo = false
    if (rutMap) {
      for (const turn of rutMap.values()) {
        if (turn.status === 'asignado') {
          tieneAsignacionPeriodo = true
          if (turn.sala) salasPeriodoSet.add(turn.sala)
        }
      }
    }

    let diasAsignados = 0
    let diasLibre = 0
    let diasNoPlanificado = 0
    let diasPermiso = 0
    let diasSinAsignar = 0
    let nightDaysCount = 0

    for (const wd of weekDates) {
      const found = rutMap?.get(wd.isoDate)
      if (found) {
        const isNight = found.status === 'asignado' && isNightShift(found.horarioRaw || found.horarioClean)
        days[wd.isoDate] = { ...found, isNight }
        if (found.status === 'asignado') {
          diasAsignados++
          if (isNight) nightDaysCount++
          if (found.sala) salasSemanaSet.add(found.sala)
        } else if (found.status === 'libre') {
          diasLibre++
        } else if (found.status === 'no_planificado') {
          diasNoPlanificado++
        } else if (found.status === 'permiso') {
          diasPermiso++
        } else {
          diasSinAsignar++
        }
      } else {
        days[wd.isoDate] = {
          isoDate: wd.isoDate,
          sala: '',
          horarioRaw: '',
          horarioClean: '',
          colacion: '',
          permiso: '',
          status: 'sin_asignar',
          isNight: false
        }
        diasSinAsignar++
      }
    }

    const salasUnicas = Array.from(salasSemanaSet)
    const salasPeriodo = Array.from(salasPeriodoSet)
    const isMulti = salasUnicas.length > 1
    const tieneAsignacion = diasAsignados > 0
    const hasNightShift = nightDaysCount > 0

    let estadoSemana: AsignacionRow['estadoSemana']
    let estadoLabel: string
    if (tieneAsignacion) {
      estadoSemana = 'asignado'
      estadoLabel = isMulti ? 'Asignado (Multi-sala)' : 'Asignado'
      conAsignacion++
    } else if (tieneAsignacionPeriodo) {
      estadoSemana = 'asignado_periodo'
      estadoLabel = 'Asignado en Período (Sin turno esta sem.)'
      enPeriodoSinTurno++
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
        coberturaPct: 0
      }
      supMap.set(groupKey, sup)
    }
    sup.totalDotacion++
    if (tieneAsignacion) sup.conAsignacion++
    else sup.sinAsignacion++
    if (diasPermiso > 0) sup.conPermiso++
    if (isMulti) sup.multiSala++
    if (hasNightShift) sup.turnoNoche++

    rows.push({
      ...w,
      days,
      salasUnicas,
      salasPeriodo,
      multiSala: isMulti,
      diasAsignados,
      diasLibre,
      diasNoPlanificado,
      diasPermiso,
      diasSinAsignar,
      tieneAsignacion,
      tieneAsignacionPeriodo,
      estadoSemana,
      estadoLabel,
      hasNightShift,
      nightDaysCount
    })
  }

  const totalDotacion = rows.length
  const coberturaPct = totalDotacion > 0 ? conAsignacion / totalDotacion : 0

  const supervisorSummary = Array.from(supMap.values())
    .map((s) => ({
      ...s,
      coberturaPct: s.totalDotacion > 0 ? s.conAsignacion / s.totalDotacion : 0
    }))
    .sort((a, b) => a.coberturaPct - b.coberturaPct || b.sinAsignacion - a.sinAsignacion)

  return {
    weekDates,
    rows,
    summary: { totalDotacion, conAsignacion, enPeriodoSinTurno, sinAsignacion, conPermiso, multiSala, turnoNoche, coberturaPct },
    supervisorSummary
  }
}

export async function exportAsignacionSalasExcel(
  weekLabel: string,
  weekDates: AsignacionWeekDay[],
  rows: AsignacionRow[],
  supervisorSummary: SupervisorSummaryRow[],
  geoData?: GeoParsedData | null
) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'SmartReport'
  const genDate = new Date().toLocaleString('es-CL')
  const fullRange = weekDates.length >= 7
    ? `${formatDateShort(weekDates[0].isoDate)} al ${formatDateShort(weekDates[6].isoDate)}`
    : weekLabel

  // ================= HOJA 1: Matriz Asignaciones =================
  const ws1 = wb.addWorksheet('Matriz Asignaciones')
  const baseHeaders = [
    'RUT',
    'Trabajador',
    'Cargo',
    'Supervisor',
    'Sucursal',
    'Zona',
    'Jornada',
    'Inicio Contrato',
    'Fin Estimado',
    'Clase Contrato',
    'Sindicalizado',
    'Sindicato',
    'Salas Semana',
    'Estado Semana',
    'Días Planificados',
    'Turno Nocturno',
    ...weekDates.map((d) => d.label)
  ]

  // Banner superior informativo (Fila 1)
  const bannerRow = ws1.addRow([`ASIGNACIÓN SALAS — Semana Evaluada: ${fullRange}   |   Generado: ${genDate}`])
  ws1.mergeCells(1, 1, 1, baseHeaders.length)
  bannerRow.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  bannerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }
  bannerRow.alignment = { vertical: 'middle', horizontal: 'left' }
  bannerRow.height = 26

  // Encabezados (Fila 2)
  const hRow = ws1.addRow(baseHeaders)
  hRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  hRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  hRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  hRow.height = 24

  for (const r of rows) {
    const rowIsNight = weekDates.some((d) => {
      const t = r.days[d.isoDate]
      return t?.status === 'asignado' && isNightShift(t.horarioRaw || t.horarioClean)
    })
    const salasText = r.salasUnicas.length > 0
      ? r.salasUnicas.join(' | ')
      : r.salasPeriodo.length > 0
      ? `${r.salasPeriodo.join(' | ')} (En período)`
      : ''

    const dayCells = weekDates.map((d) => {
      const t = r.days[d.isoDate]
      if (!t || t.status === 'sin_asignar') return 'Sin asignar'
      if (t.status === 'libre') return 'LIBRE'
      if (t.status === 'no_planificado') return 'Libre / No Planif.'
      if (t.status === 'permiso') return `PERMISO: ${t.permiso}`
      const cellNight = isNightShift(t.horarioRaw || t.horarioClean)
      const permExtra = t.permiso && t.permiso.toLowerCase() !== 'ninguno' ? `\n[${t.permiso}]` : ''
      return `${cellNight ? '🌙 ' : ''}${t.horarioClean}${t.sala ? `\n${t.sala}` : ''}${permExtra}`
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
      r.claseContrato,
      r.sindicalizado ? 'Sí' : 'No',
      r.sindicatoNombre,
      salasText,
      r.estadoLabel,
      r.diasAsignados,
      rowIsNight ? 'Sí' : 'No',
      ...dayCells
    ])
    exRow.alignment = { vertical: 'middle', wrapText: true }
    exRow.getCell(15).alignment = { vertical: 'middle', horizontal: 'center' }
    if (rowIsNight) {
      const nc = exRow.getCell(16)
      nc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
      nc.font = { color: { argb: 'FF5B21B6' }, bold: true }
      nc.alignment = { vertical: 'middle', horizontal: 'center' }
    } else {
      exRow.getCell(16).alignment = { vertical: 'middle', horizontal: 'center' }
    }

    weekDates.forEach((d, idx) => {
      const cell = exRow.getCell(17 + idx)
      const turn = r.days[d.isoDate]
      const st = turn?.status
      if (st === 'sin_asignar') {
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
      } else if (turn && isNightShift(turn.horarioRaw || turn.horarioClean)) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
        cell.font = { color: { argb: 'FF5B21B6' }, size: 9, bold: true }
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } }
        cell.font = { color: { argb: 'FF166534' }, size: 9 }
      }
    })
  }

  ws1.columns = baseHeaders.map((_, i) => ({
    width: i === 1 || i === 3 ? 30 : i >= 16 ? 22 : i === 12 ? 32 : i === 13 ? 28 : 16
  }))
  ws1.views = [{ state: 'frozen', xSplit: 2, ySplit: 2 }]

  // ================= HOJA 2: Resumen por Supervisor =================
  const ws2 = wb.addWorksheet('Resumen por Supervisor')
  const supHeaders = [
    'Supervisor',
    'Zona',
    'Total Dotación',
    'Con Turno en Semana',
    'Sin Turno en Semana',
    '% Cobertura',
    'Turnos Nocturnos'
  ]
  const sh = ws2.addRow(supHeaders)
  sh.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  sh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  sh.alignment = { vertical: 'middle', horizontal: 'center' }
  sh.height = 24

  for (const s of supervisorSummary) {
    const sr = ws2.addRow([
      s.supervisor,
      s.zona,
      s.totalDotacion,
      s.conAsignacion,
      s.sinAsignacion,
      s.coberturaPct,
      s.turnoNoche
    ])
    sr.getCell(6).numFmt = '0.0%'
    sr.getCell(6).alignment = { horizontal: 'center' }
  }
  ws2.columns = [
    { width: 38 },
    { width: 22 },
    { width: 16 },
    { width: 20 },
    { width: 20 },
    { width: 14 },
    { width: 16 }
  ]
  ws2.views = [{ state: 'frozen', ySplit: 1 }]

  // ================= HOJA 3: Turnos Nocturnos =================
  const ws3 = wb.addWorksheet('Turnos Nocturnos')
  const nightHeaders = [
    'RUT',
    'Trabajador',
    'Cargo',
    'Supervisor',
    'Sucursal',
    'Día',
    'Horario Nocturno',
    'Sala / Local'
  ]
  const nh = ws3.addRow(nightHeaders)
  nh.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  nh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4C1D95' } }
  nh.alignment = { vertical: 'middle', horizontal: 'center' }
  nh.height = 24

  for (const r of rows) {
    for (const wd of weekDates) {
      const turn = r.days[wd.isoDate]
      if (turn?.status === 'asignado' && isNightShift(turn.horarioRaw || turn.horarioClean)) {
        const nr = ws3.addRow([
          r.rutDisplay || r.rut,
          r.nombre,
          r.cargo,
          r.supervisor,
          r.sucursal,
          wd.label,
          turn.horarioClean || turn.horarioRaw,
          turn.sala
        ])
        nr.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
        nr.getCell(7).font = { color: { argb: 'FF5B21B6' }, bold: true }
        nr.getCell(7).alignment = { horizontal: 'center' }
      }
    }
  }
  ws3.columns = [
    { width: 16 },
    { width: 32 },
    { width: 24 },
    { width: 30 },
    { width: 18 },
    { width: 12 },
    { width: 20 },
    { width: 34 }
  ]
  ws3.views = [{ state: 'frozen', ySplit: 1 }]

  // ================= HOJA 4: Detalle Diario GeoVictoria (Auditoría) =================
  const ws4 = wb.addWorksheet('Detalle Diario GeoVictoria')
  const audHeaders = [
    'RUT',
    'Trabajador',
    'Cargo',
    'Supervisor',
    'Fecha',
    'Día',
    'Estado',
    'Horario',
    'Turno Nocturno',
    'Sala / Local',
    'Permiso'
  ]
  const ah = ws4.addRow(audHeaders)
  ah.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ah.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  ah.alignment = { vertical: 'middle', horizontal: 'center' }
  ah.height = 24

  for (const r of rows) {
    const rutMap = geoData?.byRut.get(r.rut)
    if (rutMap) {
      const sortedDates = Array.from(rutMap.keys()).sort()
      for (const iso of sortedDates) {
        const turn = rutMap.get(iso)!
        if (turn.status !== 'asignado' && turn.status !== 'permiso') continue
        const [y, m, d] = iso.split('-').map(Number)
        const dayName = DAY_NAMES_SHORT[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
        const isN = turn.status === 'asignado' && isNightShift(turn.horarioRaw || turn.horarioClean)
        ws4.addRow([
          r.rutDisplay || r.rut,
          r.nombre,
          r.cargo,
          r.supervisor,
          formatDateShort(iso),
          dayName,
          turn.status === 'asignado' ? 'Turno Asignado' : 'Permiso',
          turn.horarioClean || turn.horarioRaw,
          isN ? 'Sí' : 'No',
          turn.sala,
          turn.permiso && turn.permiso.toLowerCase() !== 'ninguno' ? turn.permiso : ''
        ])
      }
    } else {
      for (const wd of weekDates) {
        const turn = r.days[wd.isoDate]
        if (!turn || (turn.status !== 'asignado' && turn.status !== 'permiso')) continue
        const isN = turn.status === 'asignado' && isNightShift(turn.horarioRaw || turn.horarioClean)
        ws4.addRow([
          r.rutDisplay || r.rut,
          r.nombre,
          r.cargo,
          r.supervisor,
          formatDateShort(wd.isoDate),
          wd.dayName,
          turn.status === 'asignado' ? 'Turno Asignado' : 'Permiso',
          turn.horarioClean || turn.horarioRaw,
          isN ? 'Sí' : 'No',
          turn.sala,
          turn.permiso && turn.permiso.toLowerCase() !== 'ninguno' ? turn.permiso : ''
        ])
      }
    }
  }
  ws4.columns = [
    { width: 16 },
    { width: 32 },
    { width: 24 },
    { width: 30 },
    { width: 13 },
    { width: 8 },
    { width: 16 },
    { width: 18 },
    { width: 14 },
    { width: 36 },
    { width: 18 }
  ]
  ws4.views = [{ state: 'frozen', ySplit: 1 }]

  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safeWeek = fullRange.replace(/[^a-zA-Z0-9_-]+/g, '_')
  a.download = `Asignacion_Salas_${safeWeek}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
