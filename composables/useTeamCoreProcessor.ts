import ExcelJS from 'exceljs'
import saveAs from 'file-saver'
import { ref } from 'vue'
import {
  GESTORES_MASTER_CATALOG,
  findGestorInMaster,
  calculateBonoTeamCore,
  getDefaultCobSem5,
  type GestorMasterItem,
  type AttendanceStatus,
  type GestorAttendanceMap
} from '~/utils/gestoresMaster'

export interface TeamCoreDayMetric {
  planificadas?: number | null
  realizadas: number
  cumplimiento?: string | null
}

export interface TeamCorePersonRow {
  nombre: string
  metricsByDate: Record<string, TeamCoreDayMetric>
  totalRealizadas: number
  totalPlanificadas: number
}

export interface TeamCoreRawData {
  reportType: 'gestores' | 'mercaderistas'
  fileName: string
  fileSize: number
  availableDates: string[] // List of distinct dates in YYYY-MM-DD sorted
  headerDaysRow: string[]
  headerMetricsRow: string[]
  rows: TeamCorePersonRow[]
  fileTotalsByDate?: Record<string, TeamCoreDayMetric>
}

export interface TeamCoreTransformedRow {
  nombre: string
  values: number[]
  total: number
}

export interface TeamCoreTransformedTable {
  reportType: 'gestores' | 'mercaderistas'
  datesFormatted: string[] // ['01-09-2026', '02-09-2026', ...]
  datesRaw: string[] // ['2026-09-01', '2026-09-02', ...]
  headerRow1: string[] // ['Days', '01-09-2026', ...]
  headerRow2: string[] // ['Nombre Usuario Responsable', 'Realizadas', ...]
  rows: TeamCoreTransformedRow[]
  dailyTotals: number[]
  grandTotal: number
  averageDaily: number
  topPerformer: { nombre: string; total: number } | null
  topDay: { date: string; formattedDate: string; total: number } | null
}

// Detalle de cada día calendario para las columnas con metadatos
export interface GestorDayDetail {
  isoDate: string
  dayNumber: number
  dayName: string // 'Lun', 'Mar'...
  monthShort: string // 'Ago', 'Sep'...
  isWeekend: boolean
  isPrevMonth: boolean
  label: string // 'Lun 31 Ago', 'Mar 01'
  fullDateLabel: string // 'Lunes 31 de Agosto de 2026'
  weekNumber: 1 | 2 | 3 | 4 | 5
}

// Fila completa de la pestaña "Gestores"
export interface GestorAuditRow {
  usuario: string
  zona: string
  subgerente: string
  cargo: string
  nombreTcore: string
  nombreCompleto: string
  rut: string
  usuario2: string
  val31PrevMonth: number // Valor del día 31 de Agosto (o día previo)
  dailyVisits: number[] // Valores diarios de visitas para los días del mes actual
  // Semanas 1 a 5
  sem1: { cob: number; real: number; pct: number }
  sem2: { cob: number; real: number; pct: number }
  sem3: { cob: number; real: number; pct: number }
  sem4: { cob: number; real: number; pct: number }
  sem5: { cob: number; real: number; pct: number }
  totalCob: number
  totalReal: number
  cumplimientoMensual: number
  bonoTeamcore: number
  bonoLabel: string
  bonoColor: string
  attendanceByDate?: Record<string, AttendanceStatus>
  inasistenciasCount?: number
  licenciasCount?: number
  vacacionesCount?: number
}

// Estructura completa de la pestaña "Gestores"
export interface GestoresAuditTable {
  daysMeta: GestorDayDetail[]
  prevMonthDay: GestorDayDetail | null
  monthDays: GestorDayDetail[]
  rows: GestorAuditRow[]
  totalGestores: number
  avgCumplimientoMensual: number
  totalBonos: number
  totalRealizadas: number
  totalMeta: number
  oroCount: number
  plataCount: number
  bronceCount: number
  sinBonoCount: number
  avgSem1Pct: number
  avgSem2Pct: number
  avgSem3Pct: number
  avgSem4Pct: number
  avgSem5Pct: number
  zonasDisponibles: string[]
  cargosDisponibles: string[]
}

// Grupo por Zona en la Tabla Dinámica (TD Gestor)
export interface TdGestorGroup {
  zona: string
  gestores: GestorAuditRow[]
  avgSem1Pct: number
  avgSem2Pct: number
  avgSem3Pct: number
  avgSem4Pct: number
  avgSem5Pct: number
  avgCumplimientoMensual: number
  totalBonos: number
  totalGestores: number
}

// Estructura completa de la Tabla Dinámica (TD Gestor)
export interface TdGestorTable {
  cargoFilter: string
  zonaFilter: string
  nombreFilter?: string
  semaforoFilter?: string
  sortBy?: 'cump_desc' | 'alpha'
  groups: TdGestorGroup[]
  grandTotal: {
    totalGestores: number
    avgSem1Pct: number
    avgSem2Pct: number
    avgSem3Pct: number
    avgSem4Pct: number
    avgSem5Pct: number
    avgCumplimientoMensual: number
    totalBonos: number
  }
}
export interface TrafficLightInfo {
  type: 'green' | 'yellow' | 'red'
  label: string
  icon: string
  bgClass: string
  textClass: string
  borderClass: string
  circleClass: string
}

/**
 * Retorna el estado del semáforo para porcentajes de cumplimiento según la regla XML exacta del Excel oficial ('TD Gestor' C5:H56):
 * - Verde (Óptimo / Check): >= 83.0% (0.83)
 * - Amarillo (En Alerta / !): 73.0% a 82.9% (0.73 - 0.8299)
 * - Rojo (Crítico / ✕): < 73.0% (0.73)
 */
export function getTrafficLightStatus(pct: number): TrafficLightInfo {
  if (pct >= 0.83) {
    return {
      type: 'green',
      label: 'Cumplimiento Óptimo (≥ 83%)',
      icon: '✓',
      bgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      borderClass: 'border-emerald-500/30',
      circleClass: 'bg-emerald-600 text-white'
    }
  } else if (pct >= 0.73) {
    return {
      type: 'yellow',
      label: 'En Alerta / Riesgo (73% - 82.9%)',
      icon: '!',
      bgClass: 'bg-amber-50 dark:bg-amber-950/40',
      textClass: 'text-amber-700 dark:text-amber-400',
      borderClass: 'border-amber-500/30',
      circleClass: 'bg-amber-500 text-white'
    }
  } else {
    return {
      type: 'red',
      label: 'Crítico / Incumplimiento (< 73%)',
      icon: '✕',
      bgClass: 'bg-rose-50 dark:bg-rose-950/40',
      textClass: 'text-rose-700 dark:text-rose-400',
      borderClass: 'border-rose-500/30',
      circleClass: 'bg-rose-600 text-white'
    }
  }
}

function parseCSV(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '').trim()
  if (!clean) return []

  const firstLine = clean.split('\n')[0] || ''
  let delimiter = ','
  const commas = (firstLine.match(/,/g) || []).length
  const semis = (firstLine.match(/;/g) || []).length
  const tabs = (firstLine.match(/\t/g) || []).length
  if (semis > commas && semis > tabs) delimiter = ';'
  else if (tabs > commas && tabs > semis) delimiter = '\t'

  const rows: string[][] = []
  let currentRow: string[] = []
  let currentVal = ''
  let inQuotes = false

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]
    const nextChar = clean[i + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === delimiter && !inQuotes) {
      currentRow.push(currentVal.trim())
      currentVal = ''
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') i++
      currentRow.push(currentVal.trim())
      if (currentRow.some(c => c.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      currentVal = ''
    } else {
      currentVal += char
    }
  }

  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal.trim())
    if (currentRow.some(c => c.length > 0)) {
      rows.push(currentRow)
    }
  }

  return rows
}

// Normalize date string to YYYY-MM-DD
export function normalizeDateToISO(raw: any): string {
  if (!raw) return ''

  if (raw instanceof Date) {
    const y = raw.getFullYear()
    const m = String(raw.getMonth() + 1).padStart(2, '0')
    const d = String(raw.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const s = String(raw).trim()
  const ymdMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (ymdMatch) {
    const y = ymdMatch[1]
    const m = ymdMatch[2].padStart(2, '0')
    const d = ymdMatch[3].padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const dmyMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/)
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0')
    const m = dmyMatch[2].padStart(2, '0')
    const y = dmyMatch[3]
    return `${y}-${m}-${d}`
  }

  return s
}

// Format ISO date (YYYY-MM-DD) to Chilean DD-MM-YYYY
export function formatISOToDMY(isoDate: string): string {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`
  }
  return isoDate
}

// Day of week short label (e.g. 'Lun', 'Mar'...)
export function getDayOfWeekName(isoDate: string): string {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length === 3) {
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10))
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
    return days[d.getDay()] || ''
  }
  return ''
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]
const MONTH_SHORT = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
]
const DAY_FULL_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export function normalizePersonKey(raw: string): string {
  if (!raw) return ''
  let s = String(raw)
  // Reparar mojibake común UTF-8 leído como Latin-1 (ej. "NuÃ±ez" -> "Nuñez")
  const mojibake: Record<string, string> = {
    'Ã±': 'n', 'Ã‘': 'n',
    'Ã¡': 'a', 'Ã': 'a',
    'Ã©': 'e', 'Ã‰': 'e',
    'Ã­': 'i', 'Ã': 'i',
    'Ã³': 'o', 'Ã“': 'o',
    'Ãº': 'u', 'Ãš': 'u',
    'Ã¼': 'u', 'Ãœ': 'u',
    'Ã‚': ''
  }
  for (const [bad, good] of Object.entries(mojibake)) {
    if (s.includes(bad)) s = s.split(bad).join(good)
  }
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function useTeamCoreProcessor() {
  const isProcessing = ref(false)
  const processingStep = ref('')

  // Procesa matriz de celdas bidimensional (proveniente de CSV o Excel)
  const processRawMatrix = (
    grid: (string | number | null | undefined)[][],
    fileName: string,
    fileSize: number,
    forcedReportType?: 'gestores' | 'mercaderistas'
  ): TeamCoreRawData => {
    if (grid.length < 3) {
      throw new Error('El archivo no contiene suficientes filas para procesar el reporte de visitas.')
    }

    let headerRowIdx = -1
    for (let r = 0; r < Math.min(10, grid.length); r++) {
      const firstCell = String(grid[r][0] || '').trim().toLowerCase()
      if (firstCell === 'days' || firstCell.includes('day') || firstCell === 'fecha' || firstCell.includes('dias')) {
        headerRowIdx = r
        break
      }
    }

    if (headerRowIdx === -1) {
      for (let r = 0; r < Math.min(10, grid.length); r++) {
        const dateMatches = grid[r].filter(c => c && /\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4}/.test(String(c)))
        if (dateMatches.length >= 3) {
          headerRowIdx = r
          break
        }
      }
    }

    if (headerRowIdx === -1) {
      throw new Error('No se detectó la fila de encabezados "Days" con fechas en el archivo.')
    }

    const rowDays = grid[headerRowIdx]
    const rowMetrics = grid[headerRowIdx + 1] || []

    const firstMetricCell = String(rowMetrics[0] || '').toLowerCase()
    const detectedType: 'gestores' | 'mercaderistas' = forcedReportType || (
      firstMetricCell.includes('user') ? 'mercaderistas' : 'gestores'
    )

    interface DateColMap {
      planIdx: number
      realIdx: number
      cumpIdx: number
    }
    const dateMapping = new Map<string, DateColMap>()
    const availableDatesSet = new Set<string>()

    for (let col = 1; col < rowDays.length; col++) {
      const rawDate = rowDays[col]
      if (!rawDate) continue
      const isoDate = normalizeDateToISO(rawDate)
      if (!isoDate || isoDate.length < 8) continue

      availableDatesSet.add(isoDate)

      const metricName = String(rowMetrics[col] || '').trim().toLowerCase()
      if (!dateMapping.has(isoDate)) {
        dateMapping.set(isoDate, { planIdx: -1, realIdx: -1, cumpIdx: -1 })
      }

      const map = dateMapping.get(isoDate)!
      if (metricName.includes('plan')) {
        map.planIdx = col
      } else if (metricName.includes('real')) {
        map.realIdx = col
      } else if (metricName.includes('cump') || metricName.includes('%')) {
        map.cumpIdx = col
      } else {
        if (map.planIdx === -1) map.planIdx = col
        else if (map.realIdx === -1) map.realIdx = col
        else if (map.cumpIdx === -1) map.cumpIdx = col
      }
    }

    const availableDates = Array.from(availableDatesSet).sort()
    const persons: TeamCorePersonRow[] = []
    let fileTotals: Record<string, TeamCoreDayMetric> | undefined = undefined

    for (let r = headerRowIdx + 2; r < grid.length; r++) {
      const row = grid[r]
      if (!row || row.length === 0) continue

      const rawName = String(row[0] || '').trim().replace(/\s+/g, ' ')
      const isLastRow = (r === grid.length - 1)
      const isTotalRow = !rawName || rawName.toLowerCase().includes('total')

      const metricsMap: Record<string, TeamCoreDayMetric> = {}
      let personTotalReal = 0
      let personTotalPlan = 0

      for (const d of availableDates) {
        const colMap = dateMapping.get(d)
        let realVal = 0
        let planVal: number | null = null
        let cumpVal: string | null = null

        if (colMap) {
          if (colMap.realIdx !== -1 && colMap.realIdx < row.length) {
            const raw = String(row[colMap.realIdx] || '').replace(/,/g, '').trim()
            const parsed = parseInt(raw, 10)
            realVal = isNaN(parsed) ? 0 : parsed
          }
          if (colMap.planIdx !== -1 && colMap.planIdx < row.length) {
            const raw = String(row[colMap.planIdx] || '').replace(/,/g, '').trim()
            const parsed = parseInt(raw, 10)
            planVal = isNaN(parsed) ? null : parsed
          }
          if (colMap.cumpIdx !== -1 && colMap.cumpIdx < row.length) {
            cumpVal = String(row[colMap.cumpIdx] || '').trim() || null
          }
        }

        metricsMap[d] = {
          realizadas: realVal,
          planificadas: planVal,
          cumplimiento: cumpVal
        }

        personTotalReal += realVal
        if (planVal !== null) personTotalPlan += planVal
      }

      if (isTotalRow && isLastRow) {
        fileTotals = metricsMap
      } else if (rawName) {
        persons.push({
          nombre: rawName,
          metricsByDate: metricsMap,
          totalRealizadas: personTotalReal,
          totalPlanificadas: personTotalPlan
        })
      }
    }

    return {
      reportType: detectedType,
      fileName,
      fileSize,
      availableDates,
      headerDaysRow: rowDays.map(c => String(c ?? '')),
      headerMetricsRow: rowMetrics.map(c => String(c ?? '')),
      rows: persons,
      fileTotalsByDate: fileTotals
    }
  }

  // Parseador de archivos CSV
  const parseTeamCoreCsvText = (
    text: string,
    fileName: string,
    fileSize: number,
    forcedReportType?: 'gestores' | 'mercaderistas'
  ): TeamCoreRawData => {
    const grid = parseCSV(text)
    return processRawMatrix(grid, fileName, fileSize, forcedReportType)
  }

  // Parseador de archivos cargados (.csv, .xlsx, .xls)
  const parseTeamCoreFile = async (
    file: File,
    forcedReportType?: 'gestores' | 'mercaderistas'
  ): Promise<TeamCoreRawData> => {
    isProcessing.value = true
    processingStep.value = 'Leyendo archivo...'

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || ''

      if (ext === 'csv') {
        processingStep.value = 'Decodificando archivo CSV...'
        let text = ''
        try {
          const buffer = await file.arrayBuffer()
          const decoder = new TextDecoder('utf-8', { fatal: true })
          text = decoder.decode(buffer)
        } catch {
          const buffer = await file.arrayBuffer()
          const decoder = new TextDecoder('windows-1252')
          text = decoder.decode(buffer)
        }

        processingStep.value = 'Estructurando columnas y métricas...'
        return parseTeamCoreCsvText(text, file.name, file.size, forcedReportType)
      }

      processingStep.value = 'Procesando libro de Excel...'
      const buffer = await file.arrayBuffer()
      const wb = new ExcelJS.Workbook()
      await wb.xlsx.load(buffer)

      const ws = wb.getWorksheet('detalle_cumplimiento_de_visitas') || wb.worksheets[0]
      if (!ws) {
        throw new Error('El archivo Excel no contiene hojas de cálculo legibles.')
      }

      processingStep.value = 'Extrayendo celdas y filas...'
      const grid: (string | number | null | undefined)[][] = []

      ws.eachRow({ includeEmpty: false }, (row) => {
        const rowVals: any[] = []
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          let val = cell.value
          if (val && typeof val === 'object') {
            if ('result' in val) val = (val as any).result
            else if ('text' in val) val = (val as any).text
          }
          rowVals[colNumber - 1] = val
        })
        grid.push(rowVals)
      })

      processingStep.value = 'Limpiando y mapeando fechas...'
      return processRawMatrix(grid, file.name, file.size, forcedReportType)
    } finally {
      isProcessing.value = false
      processingStep.value = ''
    }
  }

  // Filtra los datos al rango de fechas seleccionado y genera la tabla limpia oficial (Data Gestores)
  const filterTeamCoreByDates = (
    rawData: TeamCoreRawData,
    selectedDates: string[]
  ): TeamCoreTransformedTable => {
    const sortedDates = [...selectedDates].sort()
    const formattedDates = sortedDates.map(d => formatISOToDMY(d))

    const headerRow1 = ['Days', ...formattedDates]
    const firstColName = rawData.reportType === 'mercaderistas' ? 'User Responsable' : 'Nombre Usuario Responsable'
    const headerRow2 = [firstColName, ...sortedDates.map(() => 'Realizadas')]

    const rows: TeamCoreTransformedRow[] = rawData.rows.map(person => {
      const values: number[] = []
      let total = 0

      for (const d of sortedDates) {
        const metric = person.metricsByDate[d]
        const val = metric ? metric.realizadas : 0
        values.push(val)
        total += val
      }

      return {
        nombre: person.nombre,
        values,
        total
      }
    })

    rows.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

    const dailyTotals: number[] = sortedDates.map((_, colIdx) => {
      return rows.reduce((acc, r) => acc + (r.values[colIdx] || 0), 0)
    })

    const grandTotal = dailyTotals.reduce((acc, curr) => acc + curr, 0)
    const averageDaily = sortedDates.length > 0 ? Math.round((grandTotal / sortedDates.length) * 10) / 10 : 0

    let topPerformer: { nombre: string; total: number } | null = null
    if (rows.length > 0) {
      const top = [...rows].sort((a, b) => b.total - a.total)[0]
      if (top && top.total > 0) {
        topPerformer = { nombre: top.nombre, total: top.total }
      }
    }

    let topDay: { date: string; formattedDate: string; total: number } | null = null
    if (dailyTotals.length > 0) {
      let maxVal = -1
      let maxIdx = -1
      dailyTotals.forEach((val, idx) => {
        if (val > maxVal) {
          maxVal = val
          maxIdx = idx
        }
      })
      if (maxIdx !== -1) {
        topDay = {
          date: sortedDates[maxIdx],
          formattedDate: formattedDates[maxIdx],
          total: maxVal
        }
      }
    }

    return {
      reportType: rawData.reportType,
      datesFormatted: formattedDates,
      datesRaw: sortedDates,
      headerRow1,
      headerRow2,
      rows,
      dailyTotals,
      grandTotal,
      averageDaily,
      topPerformer,
      topDay
    }
  }

  // =========================================================================
  // MOTOR DE CÁLCULO AVANZADO: PESTAÑA "GESTORES" (Semanas, Metas y Bonos)
  // =========================================================================
  const calculateGestoresAudit = (
    transformedTable: TeamCoreTransformedTable,
    custom31Values?: Record<string, number>, // Permite editar inline el día previo (30 Nov / 31 Ago)
    customCobValues?: Record<string, number>, // Permite editar inline la cobertura Sem 1-4
    masterCatalog?: GestorMasterItem[], // Catálogo dinámico editable y persistente
    attendanceMap?: GestorAttendanceMap // Asistencias e inasistencias por usuario/fecha
  ): GestoresAuditTable => {
    // 1. Analizar rango de fechas y estructurar el calendario
    const datesRaw = transformedTable.datesRaw
    if (datesRaw.length === 0) {
      throw new Error('No hay fechas seleccionadas para generar el reporte de Gestores.')
    }

    // Identificar el año y mes del primer día
    const firstDateParts = datesRaw[0].split('-').map(Number)
    const year = firstDateParts[0]
    const month = firstDateParts[1] // 1-12
    const firstDateObj = new Date(year, month - 1, firstDateParts[2])

    // Determinar día de la semana de inicio (0: Domingo, 1: Lunes, 2: Martes...)
    const dayOfWeekStart = firstDateObj.getDay()

    // En la lógica corporativa (como Septiembre 2026):
    // Si el mes comienza en Martes (2), la Semana 1 inició el Lunes 31 del mes anterior (Agosto).
    let prevMonthDay: GestorDayDetail | null = null
    if (dayOfWeekStart === 2) { // Martes -> El Lunes previo fue el día 31 del mes anterior
      const prevDate = new Date(year, month - 1, 0) // Último día del mes anterior
      const prevMonthIdx = prevDate.getMonth()
      prevMonthDay = {
        isoDate: `${prevDate.getFullYear()}-${String(prevMonthIdx + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`,
        dayNumber: prevDate.getDate(),
        dayName: 'Lun',
        monthShort: MONTH_SHORT[prevMonthIdx],
        isWeekend: false,
        isPrevMonth: true,
        label: `Lun ${prevDate.getDate()} ${MONTH_SHORT[prevMonthIdx]}`,
        fullDateLabel: `Lunes ${prevDate.getDate()} de ${MONTH_NAMES[prevMonthIdx]} de ${prevDate.getFullYear()}`,
        weekNumber: 1
      }
    }

    // Detallar los días del mes actual presentes en datesRaw
    const monthDays: GestorDayDetail[] = datesRaw.map((isoStr, dIdx) => {
      let parts = isoStr.split('-').map(Number)
      let year = parts[0]
      let month = parts[1]
      let dayNum = parts[2]

      // Si la fecha viene en formato DD-MM-YYYY
      if (parts[0] <= 31 && parts[2] > 1000) {
        dayNum = parts[0]
        month = parts[1]
        year = parts[2]
      }

      // Fallback seguro si no es fecha estándar
      if (isNaN(year) || isNaN(month) || isNaN(dayNum)) {
        const now = new Date()
        year = now.getFullYear()
        month = now.getMonth() + 1
        dayNum = Math.min(dIdx + 1, 31)
      }

      const d = new Date(year, month - 1, dayNum)
      const dayOfWeek = isNaN(d.getDay()) ? 1 : d.getDay()
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
      const dayName = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][dayOfWeek]

      // Asignar semana operacional según el día del mes
      // Semana 1: Días 1..6 (+ 31 de Agosto)
      // Semana 2: Días 7..13
      // Semana 3: Días 14..20
      // Semana 4: Días 21..27
      // Semana 5: Días 28..31
      let weekNumber: 1 | 2 | 3 | 4 | 5 = 1
      if (dayNum >= 1 && dayNum <= 6) weekNumber = 1
      else if (dayNum >= 7 && dayNum <= 13) weekNumber = 2
      else if (dayNum >= 14 && dayNum <= 20) weekNumber = 3
      else if (dayNum >= 21 && dayNum <= 27) weekNumber = 4
      else weekNumber = 5

      const monthIdx = Math.min(Math.max((month || 1) - 1, 0), 11)

      return {
        isoDate: `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`,
        dayNumber: dayNum,
        dayName,
        monthShort: MONTH_SHORT[monthIdx] || 'Sep',
        isWeekend,
        isPrevMonth: false,
        label: `${dayName} ${String(dayNum).padStart(2, '0')}`,
        fullDateLabel: `${DAY_FULL_NAMES[dayOfWeek]} ${dayNum} de ${MONTH_NAMES[monthIdx]} de ${year}`,
        weekNumber
      }
    })

    const allDaysMeta: GestorDayDetail[] = prevMonthDay ? [prevMonthDay, ...monthDays] : [...monthDays]

    // 2. Mapear datos de visitas por nombre normalizado (colapsa espacios dobles, quita tildes y repara mojibake)
    const dataMap = new Map<string, number[]>()
    transformedTable.rows.forEach(r => {
      const key = normalizePersonKey(r.nombre)
      if (key) dataMap.set(key, r.values)
    })

    // 3. Procesar catálogo maestro activo (dinámico si fue editado/persistido, sino el catálogo por defecto)
    const activeCatalog = ((masterCatalog && masterCatalog.length > 0) ? masterCatalog : GESTORES_MASTER_CATALOG)
      .filter(m => m.active !== false)
    const processedAuditRows: GestorAuditRow[] = []
    const zonesSet = new Set<string>()
    const cargosSet = new Set<string>()

    for (const master of activeCatalog) {
      zonesSet.add(master.zona)
      cargosSet.add(master.cargo.trim())

      const lookupKey = normalizePersonKey(master.nombreTcore || '')
      const altKey = normalizePersonKey(master.nombreCompleto || '')
      const userKey = normalizePersonKey(master.usuario || '')
      const visits = dataMap.get(lookupKey) || dataMap.get(altKey) || dataMap.get(userKey) || new Array(monthDays.length).fill(0)

      // Obtener valor día previo (editable o del catálogo)
      const val31 = custom31Values && (master.usuario in custom31Values)
        ? custom31Values[master.usuario]
        : (master.val31Aug ?? 0)

      // Obtener cobertura semanal Sem 1..4 (editable o del catálogo)
      const cobSem = customCobValues && (master.usuario in customCobValues)
        ? customCobValues[master.usuario]
        : (master.coberturaSemanal || 20)

      // Cob Sem 5 según regla exacta del Excel: 5 para SUPERVISOR PT, =AZ para el resto (o valor explícito del maestro)
      const cobSem5 = (customCobValues && (master.usuario in customCobValues) && (master.cargo || '').trim().toUpperCase() !== 'SUPERVISOR PT')
        ? customCobValues[master.usuario]
        : getDefaultCobSem5(master)

      // Asistencias e inasistencias del trabajador en el rango activo
      const workerAttendance = attendanceMap?.[master.usuario] || {}
      let inasistenciasCount = 0
      let licenciasCount = 0
      let vacacionesCount = 0
      monthDays.forEach(d => {
        const st = workerAttendance[d.isoDate]
        if (st === 'I') inasistenciasCount++
        else if (st === 'L') licenciasCount++
        else if (st === 'V') vacacionesCount++
      })

      // Separar visitas por semanas operacionales:
      // Semana 1: val31 + días con weekNumber === 1 (1..6)
      let realSem1 = val31
      let realSem2 = 0
      let realSem3 = 0
      let realSem4 = 0
      let realSem5 = 0

      monthDays.forEach((d, idx) => {
        const v = visits[idx] || 0
        if (d.weekNumber === 1) realSem1 += v
        else if (d.weekNumber === 2) realSem2 += v
        else if (d.weekNumber === 3) realSem3 += v
        else if (d.weekNumber === 4) realSem4 += v
        else if (d.weekNumber === 5) realSem5 += v
      })

      const sem1 = {
        cob: cobSem,
        real: realSem1,
        pct: cobSem > 0 ? realSem1 / cobSem : 0
      }
      const sem2 = {
        cob: cobSem,
        real: realSem2,
        pct: cobSem > 0 ? realSem2 / cobSem : 0
      }
      const sem3 = {
        cob: cobSem,
        real: realSem3,
        pct: cobSem > 0 ? realSem3 / cobSem : 0
      }
      const sem4 = {
        cob: cobSem,
        real: realSem4,
        pct: cobSem > 0 ? realSem4 / cobSem : 0
      }
      const sem5 = {
        cob: cobSem5,
        real: realSem5,
        pct: cobSem5 > 0 ? realSem5 / cobSem5 : 0
      }

      // Fórmula exacta Excel BF: =SUM((AR+AU+AX+BA+BD)/(AQ+AT+AW+AZ+BC))
      const totalReal = realSem1 + realSem2 + realSem3 + realSem4 + realSem5
      const totalCob = sem1.cob + sem2.cob + sem3.cob + sem4.cob + sem5.cob
      const cumplimientoMensual = totalCob > 0 ? totalReal / totalCob : 0

      const bonoInfo = calculateBonoTeamCore(cumplimientoMensual)

      processedAuditRows.push({
        usuario: master.usuario,
        zona: master.zona,
        subgerente: master.subgerente,
        cargo: master.cargo.trim(),
        nombreTcore: master.nombreTcore,
        nombreCompleto: master.nombreCompleto,
        rut: master.rut,
        usuario2: master.usuario2 || `${master.usuario}@ccu_cl`,
        val31PrevMonth: val31,
        dailyVisits: visits,
        sem1,
        sem2,
        sem3,
        sem4,
        sem5,
        totalCob,
        totalReal,
        cumplimientoMensual,
        bonoTeamcore: bonoInfo.amount,
        bonoLabel: bonoInfo.label,
        bonoColor: bonoInfo.color,
        attendanceByDate: workerAttendance,
        inasistenciasCount,
        licenciasCount,
        vacacionesCount
      })
    }

    // 4. Calcular KPIs consolidados
    const totalGestores = processedAuditRows.length
    const totalRealizadas = processedAuditRows.reduce((acc, r) => acc + r.totalReal, 0)
    const totalMeta = processedAuditRows.reduce((acc, r) => acc + r.totalCob, 0)
    const avgCumplimientoMensual = totalGestores > 0
      ? processedAuditRows.reduce((acc, r) => acc + r.cumplimientoMensual, 0) / totalGestores
      : 0
    const totalBonos = processedAuditRows.reduce((acc, r) => acc + r.bonoTeamcore, 0)

    const oroCount = processedAuditRows.filter(r => r.bonoTeamcore === 100000).length
    const plataCount = processedAuditRows.filter(r => r.bonoTeamcore === 70000).length
    const bronceCount = processedAuditRows.filter(r => r.bonoTeamcore === 45000).length
    const sinBonoCount = processedAuditRows.filter(r => r.bonoTeamcore === 0).length

    const avgSem1Pct = totalGestores > 0 ? processedAuditRows.reduce((acc, r) => acc + r.sem1.pct, 0) / totalGestores : 0
    const avgSem2Pct = totalGestores > 0 ? processedAuditRows.reduce((acc, r) => acc + r.sem2.pct, 0) / totalGestores : 0
    const avgSem3Pct = totalGestores > 0 ? processedAuditRows.reduce((acc, r) => acc + r.sem3.pct, 0) / totalGestores : 0
    const avgSem4Pct = totalGestores > 0 ? processedAuditRows.reduce((acc, r) => acc + r.sem4.pct, 0) / totalGestores : 0
    const avgSem5Pct = totalGestores > 0 ? processedAuditRows.reduce((acc, r) => acc + r.sem5.pct, 0) / totalGestores : 0

    return {
      daysMeta: allDaysMeta,
      prevMonthDay,
      monthDays,
      rows: processedAuditRows,
      totalGestores,
      avgCumplimientoMensual,
      totalBonos,
      totalRealizadas,
      totalMeta,
      oroCount,
      plataCount,
      bronceCount,
      sinBonoCount,
      avgSem1Pct,
      avgSem2Pct,
      avgSem3Pct,
      avgSem4Pct,
      avgSem5Pct,
      zonasDisponibles: Array.from(zonesSet).sort(),
      cargosDisponibles: Array.from(cargosSet).sort()
    }
  }

  // =========================================================================
  // MOTOR DE CÁLCULO: PESTAÑA "TD GESTOR" (Tabla Dinámica por Zona)
  // =========================================================================
  const calculateTdGestor = (
    auditRows: GestorAuditRow[],
    cargoFilter = 'Todos',
    zonaFilter = 'Todas',
    nombreFilter = '',
    semaforoFilter = 'todos',
    sortBy: 'cump_desc' | 'alpha' = 'cump_desc'
  ): TdGestorTable => {
    // 1. Filtrar filas
    let filtered = [...auditRows]
    if (cargoFilter !== 'Todos') {
      filtered = filtered.filter(r => r.cargo.toLowerCase() === cargoFilter.toLowerCase())
    }
    if (zonaFilter !== 'Todas') {
      filtered = filtered.filter(r => r.zona.toLowerCase() === zonaFilter.toLowerCase())
    }
    if (nombreFilter && nombreFilter.trim()) {
      const q = nombreFilter.toLowerCase().trim()
      filtered = filtered.filter(r =>
        r.nombreCompleto.toLowerCase().includes(q) ||
        r.nombreTcore.toLowerCase().includes(q) ||
        r.usuario.toLowerCase().includes(q)
      )
    }
    if (semaforoFilter && semaforoFilter !== 'todos') {
      filtered = filtered.filter(r => {
        const pct = r.cumplimientoMensual
        if (semaforoFilter === 'optimo') return pct >= 0.83
        if (semaforoFilter === 'alerta') return pct >= 0.73 && pct < 0.83
        if (semaforoFilter === 'critico') return pct < 0.73
        return true
      })
    }

    // 2. Agrupar por Zona (orden estándar idéntico al Excel: Centro Sur, Norte, Santiago, Sur)
    const ZONA_ORDER = ['Centro Sur', 'Norte', 'Santiago', 'Sur']
    const zoneMap = new Map<string, GestorAuditRow[]>()

    // Inicializar zonas conocidas si existen en datos
    filtered.forEach(r => {
      if (!zoneMap.has(r.zona)) {
        zoneMap.set(r.zona, [])
      }
      zoneMap.get(r.zona)!.push(r)
    })

    // Ordenar zonas
    const sortedZones = Array.from(zoneMap.keys()).sort((a, b) => {
      const idxA = ZONA_ORDER.indexOf(a)
      const idxB = ZONA_ORDER.indexOf(b)
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return a.localeCompare(b, 'es')
    })

    // Construir grupos con promedios de subtotal
    const groups: TdGestorGroup[] = sortedZones.map(zona => {
      const gestores = [...(zoneMap.get(zona) || [])]
      // Ordenar gestores: por cumplimiento mensual descendente (como en el Excel oficial) o alfabético
      if (sortBy === 'cump_desc') {
        gestores.sort((a, b) => b.cumplimientoMensual - a.cumplimientoMensual)
      } else {
        gestores.sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'))
      }

      const count = gestores.length
      const avgSem1Pct = count > 0 ? gestores.reduce((acc, g) => acc + g.sem1.pct, 0) / count : 0
      const avgSem2Pct = count > 0 ? gestores.reduce((acc, g) => acc + g.sem2.pct, 0) / count : 0
      const avgSem3Pct = count > 0 ? gestores.reduce((acc, g) => acc + g.sem3.pct, 0) / count : 0
      const avgSem4Pct = count > 0 ? gestores.reduce((acc, g) => acc + g.sem4.pct, 0) / count : 0
      const avgSem5Pct = count > 0 ? gestores.reduce((acc, g) => acc + g.sem5.pct, 0) / count : 0
      const avgCumplimientoMensual = count > 0 ? gestores.reduce((acc, g) => acc + g.cumplimientoMensual, 0) / count : 0
      const totalBonos = gestores.reduce((acc, g) => acc + g.bonoTeamcore, 0)

      return {
        zona,
        gestores,
        avgSem1Pct,
        avgSem2Pct,
        avgSem3Pct,
        avgSem4Pct,
        avgSem5Pct,
        avgCumplimientoMensual,
        totalBonos,
        totalGestores: count
      }
    })

    // 3. Totales Generales
    const grandCount = filtered.length
    const grandTotal = {
      totalGestores: grandCount,
      avgSem1Pct: grandCount > 0 ? filtered.reduce((acc, g) => acc + g.sem1.pct, 0) / grandCount : 0,
      avgSem2Pct: grandCount > 0 ? filtered.reduce((acc, g) => acc + g.sem2.pct, 0) / grandCount : 0,
      avgSem3Pct: grandCount > 0 ? filtered.reduce((acc, g) => acc + g.sem3.pct, 0) / grandCount : 0,
      avgSem4Pct: grandCount > 0 ? filtered.reduce((acc, g) => acc + g.sem4.pct, 0) / grandCount : 0,
      avgSem5Pct: grandCount > 0 ? filtered.reduce((acc, g) => acc + g.sem5.pct, 0) / grandCount : 0,
      avgCumplimientoMensual: grandCount > 0 ? filtered.reduce((acc, g) => acc + g.cumplimientoMensual, 0) / grandCount : 0,
      totalBonos: filtered.reduce((acc, g) => acc + g.bonoTeamcore, 0)
    }

    return {
      cargoFilter,
      zonaFilter,
      nombreFilter,
      semaforoFilter,
      sortBy,
      groups,
      grandTotal
    }
  }

  // =========================================================================
  // EXPORTADORES A EXCEL (Libro Completo con 3 Hojas e Individuales)
  // =========================================================================

  // Exportar el Libro Completo con 3 pestañas: Data Gestores, Gestores, TD Gestor
  const exportFullTeamCoreWorkbook = async (
    transformedTable: TeamCoreTransformedTable,
    auditTable: GestoresAuditTable,
    tdTable: TdGestorTable,
    customFilename?: string
  ) => {
    isProcessing.value = true
    try {
      const wb = new ExcelJS.Workbook()
      wb.creator = 'SmartReport AI'
      wb.created = new Date()

      const navyDark = '1E293B'
      const borderThin = {
        top: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        bottom: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        left: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        right: { style: 'thin' as const, color: { argb: 'CBD5E1' } }
      }

      // -------------------------------------------------------------
      // HOJA 1: Data Gestores (Matriz limpia idéntica al original)
      // -------------------------------------------------------------
      const wsData = wb.addWorksheet('Data Gestores', {
        views: [{ state: 'frozen', xSplit: 1, ySplit: 2 }]
      })

      const r1Data = wsData.addRow(transformedTable.headerRow1)
      r1Data.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFF' } }
      r1Data.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyDark } }
      r1Data.alignment = { vertical: 'middle', horizontal: 'center' }
      r1Data.height = 22

      const r2Data = wsData.addRow(transformedTable.headerRow2)
      r2Data.font = { name: 'Calibri', size: 9, bold: true, color: { argb: '334155' } }
      r2Data.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } }
      r2Data.alignment = { vertical: 'middle', horizontal: 'center' }
      r2Data.height = 20

      r1Data.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' }
      r2Data.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' }

      transformedTable.rows.forEach((row, idx) => {
        const rowData = [row.nombre, ...row.values]
        const exRow = wsData.addRow(rowData)
        exRow.height = 19
        exRow.font = { name: 'Calibri', size: 10 }
        if (idx % 2 === 1) {
          exRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } }
        }
        exRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = borderThin
          if (colNumber === 1) {
            cell.alignment = { vertical: 'middle', horizontal: 'left' }
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
            cell.numFmt = '#,##0'
          }
        })
      })

      const totalsRowData = ['TOTAL VISITAS', ...transformedTable.dailyTotals]
      const totalDataRow = wsData.addRow(totalsRowData)
      totalDataRow.height = 22
      totalDataRow.font = { name: 'Calibri', size: 10, bold: true, color: { argb: '0F172A' } }
      totalDataRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E2E8F0' } }
      totalDataRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = {
          top: { style: 'medium' as const, color: { argb: '475569' } },
          bottom: { style: 'double' as const, color: { argb: '475569' } },
          left: borderThin.left,
          right: borderThin.right
        }
        if (colNumber === 1) cell.alignment = { vertical: 'middle', horizontal: 'left' }
        else {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          cell.numFmt = '#,##0'
        }
      })

      wsData.getColumn(1).width = 38
      for (let c = 2; c <= transformedTable.headerRow1.length; c++) {
        wsData.getColumn(c).width = 12
      }

      // -------------------------------------------------------------
      // HOJA 2: Gestores (Auditoría Semanal, Metas, Cumplimiento y Bonos)
      // -------------------------------------------------------------
      const wsG = wb.addWorksheet('Gestores', {
        views: [{ state: 'frozen', xSplit: 7, ySplit: 1 }]
      })

      // Encabezados oficiales de 59 columnas
      const headersG = [
        'Usuario', 'Zona', 'Subgerente', 'Cargo', 'NOMBRE TCORE', 'NOMBRE', 'RUT',
        'Usuario', 'Usuario_2', 'Contraseña',
        '31', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
        '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
        '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31',
        'Cob Sem 1', 'Enc Real Sem 1', '% Cump sem 1',
        'Cob Sem 2', 'Enc Real Sem 2', '% Cump sem 2',
        'Cob Sem 3', 'Enc Real Sem 3', '% Cump sem 3',
        'Cob Sem 4', 'Enc Real Sem 4', '% Cump sem 4',
        'Cob Sem 5', 'Enc Real Sem 5', '% Cump sem 5',
        'CUMPLIMIENTO MENSUAL', 'bono Teamcore'
      ]

      const r1G = wsG.addRow(headersG)
      r1G.height = 24
      r1G.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFF' } }
      r1G.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } }
      r1G.alignment = { vertical: 'middle', horizontal: 'center' }

      // Filas de gestores con fórmulas integradas
      auditTable.rows.forEach((row, i) => {
        const rIdx = i + 2
        // Preparar array de 31 días (índices 1 a 31) mapeados por número de día de calendario
        const daysValues: number[] = new Array(31).fill(0)
        auditTable.monthDays.forEach((d, dIdx) => {
          const v = row.dailyVisits[dIdx] || 0
          if (d.dayNumber >= 1 && d.dayNumber <= 31) {
            daysValues[d.dayNumber - 1] = v
          } else if (dIdx < 31) {
            daysValues[dIdx] = v
          }
        })

        const rowValues = [
          row.usuario,
          row.zona,
          row.subgerente,
          row.cargo,
          row.nombreTcore,
          row.nombreCompleto,
          row.rut,
          row.usuario,
          row.usuario2,
          '2020ccu',
          row.val31PrevMonth,
          ...daysValues
        ]

        const exRow = wsG.addRow(rowValues)
        exRow.height = 19
        exRow.font = { name: 'Calibri', size: 10 }

        if (i % 2 === 1) {
          exRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } }
        }

        // Semana 1: Cob, Real (K:Q), %
        exRow.getCell(43).value = row.sem1.cob
        exRow.getCell(44).value = { formula: `SUM(K${rIdx}:Q${rIdx})`, result: row.sem1.real }
        exRow.getCell(45).value = { formula: `AR${rIdx}/AQ${rIdx}`, result: row.sem1.pct }
        exRow.getCell(45).numFmt = '0.0%'

        // Semana 2: Cob, Real (R:X), %
        exRow.getCell(46).value = { formula: `AQ${rIdx}`, result: row.sem2.cob }
        exRow.getCell(47).value = { formula: `SUM(R${rIdx}:X${rIdx})`, result: row.sem2.real }
        exRow.getCell(48).value = { formula: `AU${rIdx}/AT${rIdx}`, result: row.sem2.pct }
        exRow.getCell(48).numFmt = '0.0%'

        // Semana 3: Cob, Real (Y:AE), %
        exRow.getCell(49).value = { formula: `AT${rIdx}`, result: row.sem3.cob }
        exRow.getCell(50).value = { formula: `SUM(Y${rIdx}:AE${rIdx})`, result: row.sem3.real }
        exRow.getCell(51).value = { formula: `AX${rIdx}/AW${rIdx}`, result: row.sem3.pct }
        exRow.getCell(51).numFmt = '0.0%'

        // Semana 4: Cob, Real (AF:AL), %
        exRow.getCell(52).value = { formula: `AW${rIdx}`, result: row.sem4.cob }
        exRow.getCell(53).value = { formula: `SUM(AF${rIdx}:AL${rIdx})`, result: row.sem4.real }
        exRow.getCell(54).value = { formula: `BA${rIdx}/AZ${rIdx}`, result: row.sem4.pct }
        exRow.getCell(54).numFmt = '0.0%'

        // Semana 5: Cob (fórmula =AZ si es igual a Sem 4, o valor fijo ej. 5 para SUPERVISOR PT), Real (AM:AP), %
        exRow.getCell(55).value = row.sem5.cob === row.sem4.cob
          ? { formula: `AZ${rIdx}`, result: row.sem5.cob }
          : row.sem5.cob
        exRow.getCell(56).value = { formula: `SUM(AM${rIdx}:AP${rIdx})`, result: row.sem5.real }
        exRow.getCell(57).value = { formula: `IFERROR(BD${rIdx}/BC${rIdx},0)`, result: row.sem5.pct }
        exRow.getCell(57).numFmt = '0.0%'

        // Cumplimiento Mensual
        exRow.getCell(58).value = {
          formula: `SUM((AR${rIdx}+AU${rIdx}+AX${rIdx}+BA${rIdx}+BD${rIdx})/(AQ${rIdx}+AT${rIdx}+AW${rIdx}+AZ${rIdx}+BC${rIdx}))`,
          result: row.cumplimientoMensual
        }
        exRow.getCell(58).numFmt = '0.0%'

        // Bono Teamcore
        exRow.getCell(59).value = {
          formula: `IFERROR(VLOOKUP(BF${rIdx},$BH$59:$BJ$62,3),0)`,
          result: row.bonoTeamcore
        }
        exRow.getCell(59).numFmt = '$#,##0'

        // Bordes y alineación
        exRow.eachCell({ includeEmpty: true }, (cell, c) => {
          cell.border = borderThin
          if (c <= 7) {
            cell.alignment = { vertical: 'middle', horizontal: 'left' }
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
          }
        })
      })

      // Tabla de referencia de Bonos en BH59:BJ62
      wsG.getCell('BH59').value = 0
      wsG.getCell('BI59').value = 0.84
      wsG.getCell('BJ59').value = 0
      wsG.getCell('BH60').value = 0.85
      wsG.getCell('BI60').value = 0.89
      wsG.getCell('BJ60').value = 45000
      wsG.getCell('BH61').value = 0.90
      wsG.getCell('BI61').value = 0.94
      wsG.getCell('BJ61').value = 70000
      wsG.getCell('BH62').value = 0.95
      wsG.getCell('BI62').value = 1.00
      wsG.getCell('BJ62').value = 100000

      // Ajuste de anchos en Gestores
      wsG.getColumn(1).width = 16
      wsG.getColumn(2).width = 14
      wsG.getColumn(3).width = 20
      wsG.getColumn(4).width = 18
      wsG.getColumn(5).width = 30
      wsG.getColumn(6).width = 35
      wsG.getColumn(7).width = 14
      wsG.getColumn(8).width = 16
      wsG.getColumn(9).width = 22
      wsG.getColumn(10).width = 12
      for (let c = 11; c <= 42; c++) wsG.getColumn(c).width = 6
      for (let c = 43; c <= 57; c++) wsG.getColumn(c).width = 11
      wsG.getColumn(58).width = 16
      wsG.getColumn(59).width = 16

      // -------------------------------------------------------------
      // HOJA 3: TD Gestor (Tabla Dinámica agrupada por Zona)
      // -------------------------------------------------------------
      const wsTD = wb.addWorksheet('TD Gestor', {
        views: [{ state: 'frozen', xSplit: 2, ySplit: 4 }]
      })

      // Filtro visible
      wsTD.getCell('A2').value = 'Cargo'
      wsTD.getCell('A2').font = { bold: true, size: 10 }
      wsTD.getCell('B2').value = tdTable.cargoFilter === 'Todos' ? '(Varios elementos)' : tdTable.cargoFilter
      wsTD.getCell('B2').font = { size: 10, italic: true }

      // Encabezados de la Tabla Dinámica
      const r4TD = wsTD.getRow(4)
      const tdHeaders = [
        'Zona',
        'NOMBRE',
        '% Cump sem 1',
        '% Cump sem 2',
        '% Cump sem 3',
        '% Cump sem 4',
        '% Cump sem 5',
        'CUMPLIMIENTO MENSUAL',
        'Bono TeamCore'
      ]
      tdHeaders.forEach((h, idx) => {
        const c = r4TD.getCell(idx + 1)
        c.value = h
        c.font = { bold: true, color: { argb: 'FFFFFF' }, size: 10 }
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E3A8A' } }
        c.alignment = { vertical: 'middle', horizontal: idx < 2 ? 'left' : 'center' }
      })
      r4TD.height = 24

      // Llenar por Zona con Subtotales
      tdTable.groups.forEach(group => {
        // Fila 1 de la zona: muestra el nombre de la Zona
        group.gestores.forEach((g, gIdx) => {
          const rowData = [
            gIdx === 0 ? group.zona : '',
            g.nombreCompleto,
            g.sem1.pct,
            g.sem2.pct,
            g.sem3.pct,
            g.sem4.pct,
            g.sem5.pct,
            g.cumplimientoMensual,
            g.bonoTeamcore
          ]
          const exRow = wsTD.addRow(rowData)
          exRow.height = 19
          exRow.font = { name: 'Calibri', size: 10 }

          exRow.eachCell({ includeEmpty: true }, (cell, c) => {
            cell.border = borderThin
            if (c <= 2) cell.alignment = { vertical: 'middle', horizontal: 'left' }
            else if (c >= 3 && c <= 8) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
              cell.numFmt = '0.0%'
            } else if (c === 9) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
              cell.numFmt = '$#,##0'
            }
          })
        })

        // Subtotal de la Zona
        const subtotalRow = wsTD.addRow([
          `Total ${group.zona}`,
          '',
          group.avgSem1Pct,
          group.avgSem2Pct,
          group.avgSem3Pct,
          group.avgSem4Pct,
          group.avgSem5Pct,
          group.avgCumplimientoMensual,
          group.totalBonos
        ])
        subtotalRow.height = 21
        subtotalRow.font = { name: 'Calibri', size: 10, bold: true, color: { argb: '1E3A8A' } }
        subtotalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DBEAFE' } }
        subtotalRow.eachCell({ includeEmpty: true }, (cell, c) => {
          cell.border = {
            top: { style: 'thin' as const, color: { argb: '93C5FD' } },
            bottom: { style: 'medium' as const, color: { argb: '93C5FD' } },
            left: borderThin.left,
            right: borderThin.right
          }
          if (c <= 2) cell.alignment = { vertical: 'middle', horizontal: 'left' }
          else if (c >= 3 && c <= 8) {
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
            cell.numFmt = '0.0%'
          } else if (c === 9) {
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
            cell.numFmt = '$#,##0'
          }
        })
      })

      // Fila de Total General
      const grandRow = wsTD.addRow([
        'Total general',
        '',
        tdTable.grandTotal.avgSem1Pct,
        tdTable.grandTotal.avgSem2Pct,
        tdTable.grandTotal.avgSem3Pct,
        tdTable.grandTotal.avgSem4Pct,
        tdTable.grandTotal.avgSem5Pct,
        tdTable.grandTotal.avgCumplimientoMensual,
        tdTable.grandTotal.totalBonos
      ])
      grandRow.height = 24
      grandRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFF' } }
      grandRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } }
      grandRow.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.border = {
          top: { style: 'medium' as const, color: { argb: '0F172A' } },
          bottom: { style: 'double' as const, color: { argb: '0F172A' } },
          left: borderThin.left,
          right: borderThin.right
        }
        if (c <= 2) cell.alignment = { vertical: 'middle', horizontal: 'left' }
        else if (c >= 3 && c <= 8) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          cell.numFmt = '0.0%'
        } else if (c === 9) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          cell.numFmt = '$#,##0'
        }
      })

      // Anchos de columna en TD Gestor
      wsTD.getColumn(1).width = 16
      wsTD.getColumn(2).width = 38
      for (let c = 3; c <= 8; c++) wsTD.getColumn(c).width = 15
      wsTD.getColumn(9).width = 16

      // -------------------------------------------------------------
      // HOJA 4: Criticos y Dotacion (Ranking ejecutivo para correo)
      // -------------------------------------------------------------
      const wsCrit = wb.addWorksheet('Criticos y Dotacion', {
        views: [{ state: 'frozen', ySplit: 2 }]
      })
      const cTitle = wsCrit.addRow(['Ranking Top Críticos — Gestores / Supervisores (Menor Cumplimiento Mensual)'])
      cTitle.font = { name: 'Calibri', bold: true, size: 12, color: { argb: '9F1239' } }
      wsCrit.mergeCells('A1:J1')

      const cHdr = wsCrit.addRow([
        'Prioridad', 'Zona', 'Subgerente', 'Cargo', 'Nombre Completo',
        'Usuario', 'RUT', 'Real / Meta', '% Mensual', 'Bono TeamCore'
      ])
      cHdr.height = 24
      cHdr.eachCell(cell => {
        cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '881337' } }
        cell.alignment = { vertical: 'middle', horizontal: 'center' }
        cell.border = borderThin
      })

      const criticos = [...auditTable.rows].sort((a, b) => a.cumplimientoMensual - b.cumplimientoMensual)
      criticos.forEach((r, idx) => {
        const row = wsCrit.addRow([
          idx + 1, r.zona, r.subgerente, r.cargo, r.nombreCompleto,
          r.usuario, r.rut || '—', `${r.totalReal} / ${r.totalCob}`, r.cumplimientoMensual, r.bonoTeamcore
        ])
        row.eachCell({ includeEmpty: true }, (cell, c) => {
          cell.border = borderThin
          cell.alignment = { vertical: 'middle', horizontal: c === 1 || c >= 8 ? 'center' : 'left' }
          if (c === 9) {
            const v = Number(cell.value || 0)
            cell.numFmt = v >= 0.83 ? '"✓ "0.0%' : v >= 0.73 ? '"! "0.0%' : '"✕ "0.0%'
            cell.font = { bold: true, color: { argb: v >= 0.83 ? '047857' : v >= 0.73 ? 'B45309' : 'BE123C' } }
          } else if (c === 10) {
            cell.numFmt = '$#,##0'
          }
        })
      })
      wsCrit.getColumn(1).width = 10
      wsCrit.getColumn(2).width = 14
      wsCrit.getColumn(3).width = 20
      wsCrit.getColumn(4).width = 18
      wsCrit.getColumn(5).width = 36
      wsCrit.getColumn(6).width = 18
      wsCrit.getColumn(7).width = 14
      wsCrit.getColumn(8).width = 14
      wsCrit.getColumn(9).width = 14
      wsCrit.getColumn(10).width = 16

      // Guardar archivo
      const startD = transformedTable.datesFormatted[0] || 'inicio'
      const endD = transformedTable.datesFormatted[transformedTable.datesFormatted.length - 1] || 'fin'
      const defaultName = `TeamCore_Consolidado_Gestores_${startD}_al_${endD}.xlsx`
      const outName = customFilename || defaultName

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, outName)
    } finally {
      isProcessing.value = false
    }
  }

  // Exportar pestaña "Gestores" individualmente (con formato oficial, subgerente, fórmulas y estilos)
  const exportGestoresAuditToExcel = async (
    auditTable: GestoresAuditTable,
    customFilename?: string
  ) => {
    isProcessing.value = true
    try {
      const wb = new ExcelJS.Workbook()
      wb.creator = 'SmartReport AI'
      wb.created = new Date()

      const wsG = wb.addWorksheet('Gestores', {
        views: [{ state: 'frozen', xSplit: 6, ySplit: 1 }]
      })

      const borderThin = {
        top: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        bottom: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        left: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        right: { style: 'thin' as const, color: { argb: 'CBD5E1' } }
      }

      const prevLabel = auditTable.prevMonthDay ? String(auditTable.prevMonthDay.dayNumber) : 'Prev'
      const headers = [
        'Usuario', 'Zona', 'Subgerente', 'Cargo', 'NOMBRE TCORE', 'NOMBRE', 'RUT',
        prevLabel, ...auditTable.monthDays.map(d => `${d.dayNumber}`),
        'Cob Sem 1', 'Enc Real Sem 1', '% Cump sem 1',
        'Cob Sem 2', 'Enc Real Sem 2', '% Cump sem 2',
        'Cob Sem 3', 'Enc Real Sem 3', '% Cump sem 3',
        'Cob Sem 4', 'Enc Real Sem 4', '% Cump sem 4',
        'Cob Sem 5', 'Enc Real Sem 5', '% Cump sem 5',
        'CUMPLIMIENTO MENSUAL', 'bono Teamcore', 'Inasistencias'
      ]

      const r1 = wsG.addRow(headers)
      r1.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 }
      r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } }
      r1.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      r1.height = 24

      const numDays = auditTable.monthDays.length
      const pctCols = [
        8 + numDays + 3,
        8 + numDays + 6,
        8 + numDays + 9,
        8 + numDays + 12,
        8 + numDays + 15,
        8 + numDays + 16
      ]
      const bonoCol = 8 + numDays + 17

      auditTable.rows.forEach((r, idx) => {
        const rowVals = [
          r.usuario, r.zona, r.subgerente, r.cargo, r.nombreTcore, r.nombreCompleto, r.rut,
          r.val31PrevMonth, ...r.dailyVisits,
          r.sem1.cob, r.sem1.real, r.sem1.pct,
          r.sem2.cob, r.sem2.real, r.sem2.pct,
          r.sem3.cob, r.sem3.real, r.sem3.pct,
          r.sem4.cob, r.sem4.real, r.sem4.pct,
          r.sem5.cob, r.sem5.real, r.sem5.pct,
          r.cumplimientoMensual, r.bonoTeamcore, r.inasistenciasCount || 0
        ]
        const exRow = wsG.addRow(rowVals)
        exRow.height = 19
        exRow.font = { name: 'Calibri', size: 10 }
        if (idx % 2 === 1) {
          exRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } }
        }
        exRow.eachCell({ includeEmpty: true }, (cell, c) => {
          cell.border = borderThin
          cell.alignment = { vertical: 'middle', horizontal: c <= 7 ? 'left' : 'center' }
          if (pctCols.includes(c)) {
            cell.numFmt = '0.0%'
            const v = Number(cell.value || 0)
            if (v >= 0.83) {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: '047857' } }
            } else if (v >= 0.73) {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'B45309' } }
            } else {
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'BE123C' } }
            }
          } else if (c === bonoCol) {
            cell.numFmt = '$#,##0'
          }
        })
      })

      wsG.getColumn(1).width = 16
      wsG.getColumn(2).width = 13
      wsG.getColumn(3).width = 18
      wsG.getColumn(4).width = 16
      wsG.getColumn(5).width = 28
      wsG.getColumn(6).width = 34
      wsG.getColumn(7).width = 14
      for (let c = 8; c <= 8 + numDays; c++) wsG.getColumn(c).width = 5.5
      for (let c = 8 + numDays + 1; c <= bonoCol + 1; c++) wsG.getColumn(c).width = 12

      const outName = customFilename || 'Reporte_Semanal_Gestores.xlsx'
      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, outName)
    } finally {
      isProcessing.value = false
    }
  }

  // Exportar pestaña "TD Gestor" individualmente (con formato idéntico a la Tabla Dinámica oficial y semáforos)
  const exportTdGestorToExcel = async (
    tdTable: TdGestorTable,
    customFilename?: string
  ) => {
    isProcessing.value = true
    try {
      const wb = new ExcelJS.Workbook()
      wb.creator = 'SmartReport AI'
      wb.created = new Date()

      const ws = wb.addWorksheet('TD Gestor', {
        views: [{ state: 'frozen', xSplit: 2, ySplit: 4 }]
      })

      const borderThin = {
        top: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        bottom: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        left: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        right: { style: 'thin' as const, color: { argb: 'CBD5E1' } }
      }

      const colorForPct = (val: number) => {
        if (val >= 0.83) return '047857'
        if (val >= 0.73) return 'B45309'
        return 'BE123C'
      }

      const symbolForPct = (val: number) => {
        if (val >= 0.83) return '✓ '
        if (val >= 0.73) return '! '
        return '✕ '
      }

      ws.getCell('A2').value = 'Cargo'
      ws.getCell('A2').font = { bold: true, size: 10 }
      ws.getCell('B2').value = tdTable.cargoFilter === 'Todos' ? '(Todas)' : tdTable.cargoFilter
      ws.getCell('B2').font = { size: 10, italic: true }

      const headerRow = ws.getRow(4)
      const headers = [
        'Zona', 'NOMBRE',
        'cumpl de % Cump sem 1', 'Cumpl de % Cump sem 2',
        'Cumpl de % Cump sem 3', 'Cumpl de % Cump sem 4',
        'Cumplo de % Cump sem 5', 'Cumpl de CUMPLIMIENTO MENSUAL',
        'Bono TeamCore'
      ]
      headers.forEach((h, i) => {
        const cell = headerRow.getCell(i + 1)
        cell.value = h
        cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '548235' } }
        cell.alignment = { vertical: 'middle', horizontal: i < 2 ? 'left' : 'center', wrapText: true }
        cell.border = borderThin
      })
      headerRow.height = 30

      tdTable.groups.forEach(g => {
        g.gestores.forEach((colab, gIdx) => {
          const vals = [
            gIdx === 0 ? g.zona : '',
            colab.nombreCompleto,
            colab.sem1.pct,
            colab.sem2.pct,
            colab.sem3.pct,
            colab.sem4.pct,
            colab.sem5.pct,
            colab.cumplimientoMensual,
            colab.bonoTeamcore
          ]
          const exRow = ws.addRow(vals)
          exRow.height = 19
          exRow.eachCell({ includeEmpty: true }, (cell, c) => {
            cell.border = borderThin
            if (c === 1) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'A9D08E' } }
              cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFF' } }
              cell.alignment = { vertical: 'middle', horizontal: 'left' }
            } else if (c === 2) {
              cell.font = { name: 'Calibri', size: 10 }
              cell.alignment = { vertical: 'middle', horizontal: 'left' }
            } else if (c >= 3 && c <= 8) {
              const v = Number(cell.value || 0)
              cell.numFmt = `"${symbolForPct(v)}"0.0%`
              cell.font = { name: 'Calibri', size: 10, bold: c === 8, color: { argb: colorForPct(v) } }
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
            } else if (c === 9) {
              cell.numFmt = '$#,##0'
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
            }
          })
        })

        const subRow = ws.addRow([
          `Total ${g.zona}`,
          '',
          g.avgSem1Pct,
          g.avgSem2Pct,
          g.avgSem3Pct,
          g.avgSem4Pct,
          g.avgSem5Pct,
          g.avgCumplimientoMensual,
          g.totalBonos
        ])
        subRow.height = 21
        subRow.eachCell({ includeEmpty: true }, (cell, c) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'A9D08E' } }
          cell.border = {
            top: { style: 'thin' as const, color: { argb: '548235' } },
            bottom: { style: 'medium' as const, color: { argb: '548235' } },
            left: borderThin.left,
            right: borderThin.right
          }
          if (c <= 2) {
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFF' } }
            cell.alignment = { vertical: 'middle', horizontal: 'left' }
          } else if (c >= 3 && c <= 8) {
            const v = Number(cell.value || 0)
            cell.numFmt = `"${symbolForPct(v)}"0.0%`
            cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: colorForPct(v) } }
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
          } else if (c === 9) {
            cell.numFmt = '$#,##0'
            cell.font = { name: 'Calibri', size: 10, bold: true }
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
          }
        })
      })

      const grandRow = ws.addRow([
        'Total general',
        '',
        tdTable.grandTotal.avgSem1Pct,
        tdTable.grandTotal.avgSem2Pct,
        tdTable.grandTotal.avgSem3Pct,
        tdTable.grandTotal.avgSem4Pct,
        tdTable.grandTotal.avgSem5Pct,
        tdTable.grandTotal.avgCumplimientoMensual,
        tdTable.grandTotal.totalBonos
      ])
      grandRow.height = 23
      grandRow.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E2EFDA' } }
        cell.border = {
          top: { style: 'medium' as const, color: { argb: '375623' } },
          bottom: { style: 'double' as const, color: { argb: '375623' } },
          left: borderThin.left,
          right: borderThin.right
        }
        if (c <= 2) {
          cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: '1F2937' } }
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        } else if (c >= 3 && c <= 8) {
          const v = Number(cell.value || 0)
          cell.numFmt = `"${symbolForPct(v)}"0.0%`
          cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: colorForPct(v) } }
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else if (c === 9) {
          cell.numFmt = '$#,##0'
          cell.font = { name: 'Calibri', size: 11, bold: true }
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        }
      })

      ws.getColumn(1).width = 18
      ws.getColumn(2).width = 38
      for (let c = 3; c <= 8; c++) ws.getColumn(c).width = 16
      ws.getColumn(9).width = 16

      const outName = customFilename || 'Tabla_Dinamica_TD_Gestor.xlsx'
      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, outName)
    } finally {
      isProcessing.value = false
    }
  }

  // Exportador oficial a Excel (Data Gestores / Data Mercaderistas)
  const exportTeamCoreToExcel = async (
    table: TeamCoreTransformedTable,
    customFilename?: string
  ) => {
    isProcessing.value = true
    try {
      const wb = new ExcelJS.Workbook()
      wb.creator = 'SmartReport AI'
      wb.created = new Date()

      const sheetName = table.reportType === 'mercaderistas' ? 'Data Mercaderistas' : 'Data Gestores'
      const ws = wb.addWorksheet(sheetName, {
        views: [{ state: 'frozen', xSplit: 1, ySplit: 2 }]
      })

      const navyDark = '1E293B'
      const borderThin = {
        top: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        bottom: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        left: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
        right: { style: 'thin' as const, color: { argb: 'CBD5E1' } }
      }

      const r1 = ws.addRow(table.headerRow1)
      r1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFF' } }
      r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyDark } }
      r1.alignment = { vertical: 'middle', horizontal: 'center' }
      r1.height = 22

      const r2 = ws.addRow(table.headerRow2)
      r2.font = { name: 'Calibri', size: 9, bold: true, color: { argb: '334155' } }
      r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } }
      r2.alignment = { vertical: 'middle', horizontal: 'center' }
      r2.height = 20

      r1.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' }
      r2.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' }

      table.rows.forEach((row, idx) => {
        const rowData = [row.nombre, ...row.values]
        const excelRow = ws.addRow(rowData)
        excelRow.height = 19
        excelRow.font = { name: 'Calibri', size: 10 }

        if (idx % 2 === 1) {
          excelRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } }
        }

        excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = borderThin
          if (colNumber === 1) {
            cell.alignment = { vertical: 'middle', horizontal: 'left' }
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
            cell.numFmt = '#,##0'
          }
        })
      })

      const totalsRowData = ['TOTAL VISITAS', ...table.dailyTotals]
      const totalRow = ws.addRow(totalsRowData)
      totalRow.height = 22
      totalRow.font = { name: 'Calibri', size: 10, bold: true, color: { argb: '0F172A' } }
      totalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E2E8F0' } }

      totalRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = {
          top: { style: 'medium' as const, color: { argb: '475569' } },
          bottom: { style: 'double' as const, color: { argb: '475569' } },
          left: borderThin.left,
          right: borderThin.right
        }
        if (colNumber === 1) {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          cell.numFmt = '#,##0'
        }
      })

      ws.getColumn(1).width = 38
      for (let c = 2; c <= table.headerRow1.length; c++) {
        ws.getColumn(c).width = 12
      }

      const startD = table.datesFormatted[0] || 'inicio'
      const endD = table.datesFormatted[table.datesFormatted.length - 1] || 'fin'
      const defaultName = `TeamCore_${table.reportType.toUpperCase()}_${startD}_al_${endD}.xlsx`
      const outName = customFilename || defaultName

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      saveAs(blob, outName)
    } finally {
      isProcessing.value = false
    }
  }

  // Copia el resultado en formato TSV listo para pegar directo en Excel
  const copyTeamCoreToClipboard = async (table: TeamCoreTransformedTable): Promise<boolean> => {
    try {
      const lines: string[] = []
      lines.push(table.headerRow1.join('\t'))
      lines.push(table.headerRow2.join('\t'))
      table.rows.forEach(r => {
        lines.push([r.nombre, ...r.values].join('\t'))
      })
      lines.push(['TOTAL VISITAS', ...table.dailyTotals].join('\t'))

      const tsv = lines.join('\n')
      await navigator.clipboard.writeText(tsv)
      return true
    } catch (err) {
      console.error('Error al copiar al portapapeles:', err)
      return false
    }
  }

  // Copia la tabla Gestores al portapapeles
  const copyGestoresAuditToClipboard = async (auditTable: GestoresAuditTable): Promise<boolean> => {
    try {
      const lines: string[] = []
      const headers = [
        'Usuario', 'Zona', 'Subgerente', 'Cargo', 'NOMBRE TCORE', 'NOMBRE', 'RUT',
        'Dia 31', ...auditTable.monthDays.map(d => `${d.dayName} ${d.dayNumber}`),
        'Cob Sem 1', 'Real Sem 1', '% Cump 1',
        'Cob Sem 2', 'Real Sem 2', '% Cump 2',
        'Cob Sem 3', 'Real Sem 3', '% Cump 3',
        'Cob Sem 4', 'Real Sem 4', '% Cump 4',
        'Cob Sem 5', 'Real Sem 5', '% Cump 5',
        'CUMPLIMIENTO MENSUAL', 'Bono TeamCore'
      ]
      lines.push(headers.join('\t'))

      auditTable.rows.forEach(r => {
        const rowVals = [
          r.usuario, r.zona, r.subgerente, r.cargo, r.nombreTcore, r.nombreCompleto, r.rut,
          r.val31PrevMonth, ...r.dailyVisits,
          r.sem1.cob, r.sem1.real, (r.sem1.pct * 100).toFixed(1) + '%',
          r.sem2.cob, r.sem2.real, (r.sem2.pct * 100).toFixed(1) + '%',
          r.sem3.cob, r.sem3.real, (r.sem3.pct * 100).toFixed(1) + '%',
          r.sem4.cob, r.sem4.real, (r.sem4.pct * 100).toFixed(1) + '%',
          r.sem5.cob, r.sem5.real, (r.sem5.pct * 100).toFixed(1) + '%',
          (r.cumplimientoMensual * 100).toFixed(1) + '%',
          r.bonoTeamcore
        ]
        lines.push(rowVals.join('\t'))
      })

      const tsv = lines.join('\n')
      await navigator.clipboard.writeText(tsv)
      return true
    } catch (err) {
      console.error('Error al copiar Gestores al portapapeles:', err)
      return false
    }
  }

  // Copia TD Gestor al portapapeles
  const copyTdGestorToClipboard = async (tdTable: TdGestorTable): Promise<boolean> => {
    try {
      const lines: string[] = []
      lines.push(['Zona', 'NOMBRE', '% Cump sem 1', '% Cump sem 2', '% Cump sem 3', '% Cump sem 4', '% Cump sem 5', 'CUMPLIMIENTO MENSUAL', 'Bono TeamCore'].join('\t'))

      tdTable.groups.forEach(g => {
        g.gestores.forEach(colab => {
          lines.push([
            colab.zona,
            colab.nombreCompleto,
            (colab.sem1.pct * 100).toFixed(1) + '%',
            (colab.sem2.pct * 100).toFixed(1) + '%',
            (colab.sem3.pct * 100).toFixed(1) + '%',
            (colab.sem4.pct * 100).toFixed(1) + '%',
            (colab.sem5.pct * 100).toFixed(1) + '%',
            (colab.cumplimientoMensual * 100).toFixed(1) + '%',
            colab.bonoTeamcore
          ].join('\t'))
        })
        lines.push([
          `Total ${g.zona}`,
          '',
          (g.avgSem1Pct * 100).toFixed(1) + '%',
          (g.avgSem2Pct * 100).toFixed(1) + '%',
          (g.avgSem3Pct * 100).toFixed(1) + '%',
          (g.avgSem4Pct * 100).toFixed(1) + '%',
          (g.avgSem5Pct * 100).toFixed(1) + '%',
          (g.avgCumplimientoMensual * 100).toFixed(1) + '%',
          g.totalBonos
        ].join('\t'))
      })

      lines.push([
        'Total general',
        '',
        (tdTable.grandTotal.avgSem1Pct * 100).toFixed(1) + '%',
        (tdTable.grandTotal.avgSem2Pct * 100).toFixed(1) + '%',
        (tdTable.grandTotal.avgSem3Pct * 100).toFixed(1) + '%',
        (tdTable.grandTotal.avgSem4Pct * 100).toFixed(1) + '%',
        (tdTable.grandTotal.avgSem5Pct * 100).toFixed(1) + '%',
        (tdTable.grandTotal.avgCumplimientoMensual * 100).toFixed(1) + '%',
        tdTable.grandTotal.totalBonos
      ].join('\t'))

      const tsv = lines.join('\n')
      await navigator.clipboard.writeText(tsv)
      return true
    } catch (err) {
      console.error('Error al copiar TD Gestor al portapapeles:', err)
      return false
    }
  }

  return {
    isProcessing,
    processingStep,
    parseTeamCoreCsvText,
    parseTeamCoreFile,
    filterTeamCoreByDates,
    calculateGestoresAudit,
    calculateTdGestor,
    exportTeamCoreToExcel,
    exportFullTeamCoreWorkbook,
    exportGestoresAuditToExcel,
    exportTdGestorToExcel,
    copyTeamCoreToClipboard,
    copyGestoresAuditToClipboard,
    copyTdGestorToClipboard
  }
}
