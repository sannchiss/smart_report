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
  status: 'asignado' | 'libre' | 'permiso' | 'sin_asignar'
  isNight?: boolean
}

export interface GeoParsedData {
  fileName: string
  totalRows: number
  availableWeeks: Array<{ weekStart: string; weekEnd: string; label: string; dayCount: number }>
  // key: normalized RUT -> Map<isoDate, GeoDayTurn>
  byRut: Map<string, Map<string, GeoDayTurn>>
}

export interface DotacionParsedData {
  fileName: string
  workers: AsignacionDotacionWorker[]
}

export interface AsignacionWeekDay {
  isoDate: string
  label: string // Ej: "Lun 22"
  dayName: string
}

export interface AsignacionRow extends AsignacionDotacionWorker {
  days: Record<string, GeoDayTurn>
  salasUnicas: string[]
  multiSala: boolean
  diasAsignados: number
  diasLibre: number
  diasPermiso: number
  diasSinAsignar: number
  tieneAsignacion: boolean
  estadoSemana: 'asignado' | 'parcial' | 'sin_asignar' | 'permiso'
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
  totalDotacion: number
  conAsignacion: number
  sinAsignacion: number
  conPermiso: number
  multiSala: number
  coberturaPct: number
}

const DAY_NAMES_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

/** Normaliza RUT chileno: sin puntos, con guión y DV en mayúscula (ej. 16845328-0) */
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

/** Parsea fechas de GeoVictoria ("Mar 01-12-2026") o Date/ISO a YYYY-MM-DD */
function parseGeoDate(raw: any): string {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10)
  }
  const s = cellToText(raw)
  if (!s) return ''
  // Formato "Mar 01-12-2026" o "01-12-2026" o "01/12/2026"
  const m = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/)
  if (m) {
    const dd = m[1].padStart(2, '0')
    const mm = m[2].padStart(2, '0')
    const yyyy = m[3]
    return `${yyyy}-${mm}-${dd}`
  }
  // Formato ISO "2026-12-01"
  const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/)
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

/** Normaliza texto para búsqueda instantánea (sin tildes, minúsculas, sin puntos/guión para RUT) */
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

function parseHorario(raw: string, permiso: string): {
  horarioClean: string
  colacion: string
  status: GeoDayTurn['status']
  isNight: boolean
} {
  const cleanPermiso = (permiso || '').trim()
  const hasRealPermiso = cleanPermiso !== '' && cleanPermiso.toLowerCase() !== 'ninguno'
  const t = (raw || '').trim()
  const lower = t.toLowerCase()

  if (!t || lower.includes('no planificado') || lower.includes('sin turno')) {
    return {
      horarioClean: hasRealPermiso ? cleanPermiso : '',
      colacion: '',
      status: hasRealPermiso ? 'permiso' : 'sin_asignar',
      isNight: false
    }
  }
  if (lower.includes('descanso') || lower.includes('libre') || lower.includes('franco')) {
    return { horarioClean: 'LIBRE', colacion: '', status: 'libre', isNight: false }
  }

  // Extraer colación entre paréntesis: "08:00 - 15:00(30 mins)"
  const colMatch = t.match(/\(([^)]+)\)/)
  const colacion = colMatch ? colMatch[1].trim() : ''
  const horarioClean = t.replace(/\([^)]*\)/g, '').trim()

  return { horarioClean, colacion, status: 'asignado', isNight: isNightShift(t) }
}

function formatDateShort(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

/** Detecta el tipo de archivo leyendo únicamente las primeras 4 filas (agnóstico al nombre) */
export async function parseAsignacionFile(file: File): Promise<
  | { type: 'dotacion'; data: DotacionParsedData }
  | { type: 'geovictoria'; data: GeoParsedData }
> {
  const buffer = await file.arrayBuffer()
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer)
  const ws = wb.worksheets[0]
  if (!ws) throw new Error('El archivo Excel no contiene hojas válidas.')

  // Detectar fila de encabezados (Dotación = Fila 1, GeoVictoria = Fila 2)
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
      const finEstimadoRaw = cellToText(row.getCell(29).value) // AC (Fin Estimado real)
      const claseContrato = cellToText(row.getCell(33).value)  // AG (Clase Ctto. real)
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

  // GeoVictoria: indexación ultrarrápida con Map (soporta 40k+ filas sin reactividad Vue)
  const byRut = new Map<string, Map<string, GeoDayTurn>>()
  const weekDaysMap = new Map<string, Set<string>>()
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
    // Priorizar turno asignado sobre no planificado si hay duplicado en el mismo día
    if (!existing || (existing.status === 'sin_asignar' && status !== 'sin_asignar')) {
      rutMap.set(isoDate, { isoDate, sala, horarioRaw, horarioClean, colacion, permiso, status, isNight })
    }

    const wk = getMondayIso(isoDate)
    let wkSet = weekDaysMap.get(wk)
    if (!wkSet) {
      wkSet = new Set()
      weekDaysMap.set(wk, wkSet)
    }
    wkSet.add(isoDate)
    totalRows++
  }

  const availableWeeks = Array.from(weekDaysMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([weekStart, dates]) => {
      const weekEnd = addDaysIso(weekStart, 6)
      return {
        weekStart,
        weekEnd,
        label: `${formatDateShort(weekStart)} al ${formatDateShort(weekEnd)}`,
        dayCount: dates.size
      }
    })

  return {
    type: 'geovictoria',
    data: { fileName: file.name, totalRows, availableWeeks, byRut }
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
  let sinAsignacion = 0
  let conPermiso = 0
  let multiSala = 0
  let turnoNoche = 0
  const supMap = new Map<string, SupervisorSummaryRow>()

  for (const w of dotacion) {
    const rutMap = geo.byRut.get(w.rut)
    const days: Record<string, GeoDayTurn> = {}
    const salasSet = new Set<string>()
    let diasAsignados = 0
    let diasLibre = 0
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
          if (found.sala) salasSet.add(found.sala)
        } else if (found.status === 'libre') {
          diasLibre++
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

    const salasUnicas = Array.from(salasSet)
    const isMulti = salasUnicas.length > 1
    const tieneAsignacion = diasAsignados > 0
    const hasNightShift = nightDaysCount > 0
    const estadoSemana: AsignacionRow['estadoSemana'] =
      diasAsignados > 0
        ? diasSinAsignar === 0
          ? 'asignado'
          : 'parcial'
        : diasPermiso > 0
        ? 'permiso'
        : 'sin_asignar'

    if (tieneAsignacion) conAsignacion++
    else sinAsignacion++
    if (diasPermiso > 0) conPermiso++
    if (isMulti) multiSala++
    if (hasNightShift) turnoNoche++

    const supKey = w.supervisor || 'SIN SUPERVISOR'
    let sup = supMap.get(supKey)
    if (!sup) {
      sup = {
        supervisor: supKey,
        totalDotacion: 0,
        conAsignacion: 0,
        sinAsignacion: 0,
        conPermiso: 0,
        multiSala: 0,
        coberturaPct: 0
      }
      supMap.set(supKey, sup)
    }
    sup.totalDotacion++
    if (tieneAsignacion) sup.conAsignacion++
    else sup.sinAsignacion++
    if (diasPermiso > 0) sup.conPermiso++
    if (isMulti) sup.multiSala++

    rows.push({
      ...w,
      days,
      salasUnicas,
      multiSala: isMulti,
      diasAsignados,
      diasLibre,
      diasPermiso,
      diasSinAsignar,
      tieneAsignacion,
      estadoSemana,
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
    summary: { totalDotacion, conAsignacion, sinAsignacion, conPermiso, multiSala, turnoNoche, coberturaPct },
    supervisorSummary
  }
}

export async function exportAsignacionSalasExcel(
  weekLabel: string,
  weekDates: AsignacionWeekDay[],
  rows: AsignacionRow[],
  supervisorSummary: SupervisorSummaryRow[]
) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'SmartReport'

  // Hoja 1: Matriz Asignaciones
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
    'Turno Nocturno',
    ...weekDates.map((d) => d.label)
  ]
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
    const dayCells = weekDates.map((d) => {
      const t = r.days[d.isoDate]
      if (!t || t.status === 'sin_asignar') return 'Sin asignar'
      if (t.status === 'libre') return 'LIBRE'
      if (t.status === 'permiso') return `PERMISO: ${t.permiso}`
      const cellNight = isNightShift(t.horarioRaw || t.horarioClean)
      return `${cellNight ? '🌙 ' : ''}${t.horarioClean}${t.sala ? `\n${t.sala}` : ''}`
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
      r.salasUnicas.join(' | '),
      r.tieneAsignacion ? (r.multiSala ? 'Asignado (Multi-sala)' : 'Asignado') : r.estadoSemana === 'permiso' ? 'Con Permiso' : 'Sin asignar',
      rowIsNight ? 'Sí' : 'No',
      ...dayCells
    ])
    exRow.alignment = { vertical: 'middle', wrapText: true }
    if (rowIsNight) {
      const nc = exRow.getCell(15)
      nc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } }
      nc.font = { color: { argb: 'FF5B21B6' }, bold: true }
      nc.alignment = { vertical: 'middle', horizontal: 'center' }
    }
    // Color suave para celdas Sin asignar / LIBRE / Nocturno
    weekDates.forEach((d, idx) => {
      const cell = exRow.getCell(16 + idx)
      const turn = r.days[d.isoDate]
      const st = turn?.status
      if (st === 'sin_asignar') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
        cell.font = { color: { argb: 'FFB91C1C' }, size: 9 }
      } else if (st === 'libre') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
        cell.font = { color: { argb: 'FF475569' }, size: 9, bold: true }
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

  ws1.columns = baseHeaders.map((h, i) => ({ width: i === 1 || i === 3 ? 30 : i >= 15 ? 22 : i === 12 ? 32 : 16 }))
  ws1.views = [{ state: 'frozen', xSplit: 2, ySplit: 1 }]

  // Hoja 2: Resumen por Supervisor
  const ws2 = wb.addWorksheet('Resumen por Supervisor')
  const supHeaders = [
    'Supervisor',
    'Total Dotación',
    'Con Asignación',
    'Sin Asignación',
    'Con Permiso',
    'Multi-sala',
    '% Cobertura'
  ]
  const sh = ws2.addRow(supHeaders)
  sh.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  sh.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }
  sh.alignment = { vertical: 'middle', horizontal: 'center' }
  sh.height = 24

  for (const s of supervisorSummary) {
    const sr = ws2.addRow([
      s.supervisor,
      s.totalDotacion,
      s.conAsignacion,
      s.sinAsignacion,
      s.conPermiso,
      s.multiSala,
      s.coberturaPct
    ])
    sr.getCell(7).numFmt = '0.0%'
    sr.getCell(7).alignment = { horizontal: 'center' }
  }
  ws2.columns = [
    { width: 38 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 14 },
    { width: 12 },
    { width: 14 }
  ]

  // Hoja 3: Turnos Nocturnos (≥ 21:00 hrs)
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

  const buf = await wb.xlsx.writeBuffer()
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safeWeek = weekLabel.replace(/[^a-zA-Z0-9_-]+/g, '_')
  a.download = `Asignacion_Salas_${safeWeek}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
