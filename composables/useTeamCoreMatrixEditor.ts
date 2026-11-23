import type { TeamCoreTransformedTable, TeamCoreTransformedRow } from './useTeamCoreProcessor'
import { GESTORES_MASTER_CATALOG } from '~/utils/gestoresMaster'

export interface NormalizedDateResult {
  isoDate: string // YYYY-MM-DD
  formattedDate: string // DD-MM-YYYY
  dayNum: number
  monthNum: number
  yearNum: number
  isValid: boolean
  isCalendarOverflow?: boolean
  standardMaxDays?: number
  overflowNotice?: string
  suggestedAlternative?: string
}

export interface AddColumnOptions {
  date: string // ISO (YYYY-MM-DD), DMY (DD-MM-YYYY) o texto descriptivo
  formattedName?: string // Etiqueta visible en cabecera
  position?: 'chronological' | 'end'
  initialValue?: number
  valuesByCollab?: Record<string, number> // Nombre colaborador -> valor
  valuesByIndex?: number[] // Lista de valores en orden
}

export interface ClipboardParseResult {
  headerDetected?: string
  detectedType: 'single_column' | 'name_value' | 'matrix'
  rowCount: number
  columnCount: number
  valuesByIndex: number[]
  valuesByCollab: Record<string, number>
  matrix2D: number[][]
  matchedCount: number
  unmatchedCollabs: string[]
  unmatchedExcelNames?: string[]
  preview: Array<{
    collabName: string
    sourceName?: string
    value: number
    matched: boolean
    matchType?: 'exact' | 'clean_exact' | 'catalog_alias' | 'token_subset' | 'fuzzy' | 'index' | 'none'
  }>
}

const MONTH_MAX_DAYS: Record<number, number> = {
  1: 31, 2: 29, 3: 31, 4: 30, 5: 31, 6: 30,
  7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31
}

const MONTH_NAMES_ES: Record<number, string> = {
  1: 'Enero', 2: 'Febrero', 3: 'Marzo', 4: 'Abril', 5: 'Mayo', 6: 'Junio',
  7: 'Julio', 8: 'Agosto', 9: 'Septiembre', 10: 'Octubre', 11: 'Noviembre', 12: 'Diciembre'
}

/**
 * Normaliza cualquier formato de fecha a ISO (YYYY-MM-DD) y visual (DD-MM-YYYY).
 * Soporta de manera inteligente formatos con o sin año (ej: 31/9, 31-09), solo día (ej: 31),
 * e identifica fechas no estándar de fin de mes (ej: 31 de septiembre) para dar asistencia al usuario.
 */
export function normalizeDateInput(
  input: string,
  fallbackDay = 1,
  referenceDates?: string[]
): NormalizedDateResult {
  const str = (input || '').trim()
  const today = new Date()

  // Deducir año y mes de referencia a partir de fechas existentes en la tabla
  let refYear = today.getFullYear()
  let refMonth = today.getMonth() + 1

  if (referenceDates && referenceDates.length > 0) {
    const sortedRefs = [...referenceDates].sort()
    const lastRef = sortedRefs[sortedRefs.length - 1]
    const parts = lastRef.split('-').map(Number)
    if (parts.length === 3 && parts[0] > 1900) {
      refYear = parts[0]
      refMonth = parts[1]
    } else if (parts.length === 3 && parts[2] > 1900) {
      refYear = parts[2]
      refMonth = parts[1]
    }
  }

  let y: number = refYear
  let m: number = refMonth
  let d: number = fallbackDay
  let matched = false

  // 1. Caso ISO: YYYY-MM-DD o YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)
  if (isoMatch) {
    y = Number(isoMatch[1])
    m = Number(isoMatch[2])
    d = Number(isoMatch[3])
    matched = true
  }

  // 2. Caso DMY: DD-MM-YYYY o DD/MM/YYYY o DD-MM-YY o DD/MM/YY
  if (!matched) {
    const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/)
    if (dmyMatch) {
      d = Number(dmyMatch[1])
      m = Number(dmyMatch[2])
      const rawYear = Number(dmyMatch[3])
      y = rawYear < 100 ? (rawYear > 50 ? 1900 + rawYear : 2000 + rawYear) : rawYear
      matched = true
    }
  }

  // 3. Caso DM (Día y Mes sin año): ej. 31/9, 31/09, 31-9, 31-09
  if (!matched) {
    const dmMatch = str.match(/^(\d{1,2})[-/](\d{1,2})$/)
    if (dmMatch) {
      d = Number(dmMatch[1])
      m = Number(dmMatch[2])
      y = refYear
      matched = true
    }
  }

  // 4. Caso Solo Día (ej: "31", "30", "1")
  if (!matched) {
    const dayOnlyMatch = str.match(/^(\d{1,2})$/)
    if (dayOnlyMatch) {
      const parsedDay = Number(dayOnlyMatch[1])
      if (parsedDay >= 1 && parsedDay <= 31) {
        d = parsedDay
        m = refMonth
        y = refYear
        matched = true
      }
    }
  }

  // 5. Caso texto que contenga fecha embebida (ej. "Cierre 31/09" o "31-09-2026 Cierre")
  if (!matched) {
    const embeddedDmy = str.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/)
    if (embeddedDmy) {
      d = Number(embeddedDmy[1])
      m = Number(embeddedDmy[2])
      const rawYear = Number(embeddedDmy[3])
      y = rawYear < 100 ? (rawYear > 50 ? 1900 + rawYear : 2000 + rawYear) : rawYear
      matched = true
    } else {
      const embeddedDm = str.match(/(\d{1,2})[-/](\d{1,2})/)
      if (embeddedDm) {
        d = Number(embeddedDm[1])
        m = Number(embeddedDm[2])
        y = refYear
        matched = true
      }
    }
  }

  // Fallback si no hubo coincidencia válida
  if (!matched) {
    const safeDay = Math.min(Math.max(fallbackDay, 1), 31)
    return {
      isoDate: `${refYear}-${String(refMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`,
      formattedDate: str || `${String(safeDay).padStart(2, '0')}-${String(refMonth).padStart(2, '0')}-${refYear}`,
      dayNum: safeDay,
      monthNum: refMonth,
      yearNum: refYear,
      isValid: false
    }
  }

  // Validación de rango básico
  const isValid = d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900

  // Comprobar días estándar del mes en calendario Gregoriano
  const standardMaxDays = MONTH_MAX_DAYS[m] || 31
  const isCalendarOverflow = d > standardMaxDays
  let overflowNotice: string | undefined = undefined
  let suggestedAlternative: string | undefined = undefined

  if (isCalendarOverflow) {
    const monthName = MONTH_NAMES_ES[m] || `Mes ${m}`
    overflowNotice = `${monthName} tiene habitualmente ${standardMaxDays} días en el calendario regular. Se registrará '${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}' como columna especial de cierre/ajuste en orden cronológico.`
    suggestedAlternative = `${String(standardMaxDays).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`
  }

  return {
    isoDate: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    formattedDate: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`,
    dayNum: d,
    monthNum: m,
    yearNum: y,
    isValid,
    isCalendarOverflow,
    standardMaxDays,
    overflowNotice,
    suggestedAlternative
  }
}

/**
 * Recalcula todos los agregados, sumatorias y KPIs de la matriz transformada.
 */
export function recalculateMatrix(table: TeamCoreTransformedTable): void {
  // 1. Recalcular total de cada fila
  table.rows.forEach(row => {
    row.total = row.values.reduce((sum, v) => sum + (Number(v) || 0), 0)
  })

  // 2. Recalcular totales diarios por columna
  const colCount = table.datesFormatted.length
  table.dailyTotals = new Array(colCount).fill(0)
  for (let c = 0; c < colCount; c++) {
    table.dailyTotals[c] = table.rows.reduce((sum, r) => sum + (Number(r.values[c]) || 0), 0)
  }

  // 3. Gran total y promedio diario
  table.grandTotal = table.dailyTotals.reduce((sum, v) => sum + v, 0)
  table.averageDaily = colCount > 0 ? Math.round((table.grandTotal / colCount) * 10) / 10 : 0

  // 4. Gestor Líder
  if (table.rows.length > 0) {
    const sorted = [...table.rows].sort((a, b) => b.total - a.total)
    table.topPerformer = sorted[0] && sorted[0].total > 0
      ? { nombre: sorted[0].nombre, total: sorted[0].total }
      : null
  } else {
    table.topPerformer = null
  }

  // 5. Día Récord
  if (table.dailyTotals.length > 0) {
    let maxVal = -1
    let maxIdx = -1
    table.dailyTotals.forEach((val, idx) => {
      if (val > maxVal) {
        maxVal = val
        maxIdx = idx
      }
    })
    if (maxIdx !== -1) {
      table.topDay = {
        date: table.datesRaw[maxIdx] || table.datesFormatted[maxIdx],
        formattedDate: table.datesFormatted[maxIdx],
        total: maxVal
      }
    }
  } else {
    table.topDay = null
  }

  // 6. Sincronizar encabezados
  table.headerRow1 = ['Days', ...table.datesFormatted]
  const firstColName = table.reportType === 'mercaderistas' ? 'User Responsable' : 'Nombre Usuario Responsable'
  table.headerRow2 = [firstColName, ...table.datesFormatted.map(() => 'Realizadas')]
}

/**
 * Agrega una columna de día a la matriz y recalcula todos los informes.
 */
export function addColumnToMatrix(
  table: TeamCoreTransformedTable,
  options: AddColumnOptions
): { newColIndex: number; isoDate: string; formattedDate: string } {
  const norm = normalizeDateInput(options.date, table.datesFormatted.length + 1, table.datesRaw)
  const isoDate = norm.isoDate
  const formattedDate = options.formattedName?.trim() || norm.formattedDate

  // Determinar posición de inserción
  let insertIdx = table.datesFormatted.length // Por defecto al final

  if (options.position === 'chronological') {
    // Buscar índice cronológico comparando fechas ISO
    const foundIdx = table.datesRaw.findIndex(existingIso => existingIso > isoDate)
    if (foundIdx !== -1) {
      insertIdx = foundIdx
    }
  }

  // Insertar en fechas
  table.datesRaw.splice(insertIdx, 0, isoDate)
  table.datesFormatted.splice(insertIdx, 0, formattedDate)

  // Insertar valores en cada fila de colaboradores
  const initVal = options.initialValue ?? 0

  table.rows.forEach((row, rIdx) => {
    let valToAssign = initVal

    if (options.valuesByCollab && Object.keys(options.valuesByCollab).length > 0) {
      const match = findCollabMatch(row.nombre, options.valuesByCollab)
      valToAssign = match !== undefined ? match : initVal
    } else if (options.valuesByIndex && options.valuesByIndex[rIdx] !== undefined) {
      valToAssign = options.valuesByIndex[rIdx]
    }

    row.values.splice(insertIdx, 0, Number(valToAssign) || 0)
  })

  // Recalcular completamente la matriz
  recalculateMatrix(table)

  return {
    newColIndex: insertIdx,
    isoDate,
    formattedDate
  }
}

/**
 * Elimina una columna por índice y recalcula la matriz.
 */
export function removeColumnFromMatrix(
  table: TeamCoreTransformedTable,
  colIndex: number
): boolean {
  if (colIndex < 0 || colIndex >= table.datesFormatted.length) return false
  if (table.datesFormatted.length <= 1) return false // Mantener al menos 1 columna

  table.datesRaw.splice(colIndex, 1)
  table.datesFormatted.splice(colIndex, 1)

  table.rows.forEach(row => {
    row.values.splice(colIndex, 1)
  })

  recalculateMatrix(table)
  return true
}

/**
 * Renombra una columna de fecha en la matriz.
 */
export function renameColumnInMatrix(
  table: TeamCoreTransformedTable,
  colIndex: number,
  newName: string,
  newIsoDate?: string
): boolean {
  if (colIndex < 0 || colIndex >= table.datesFormatted.length) return false

  table.datesFormatted[colIndex] = newName.trim()
  if (newIsoDate) {
    table.datesRaw[colIndex] = newIsoDate.trim()
  }

  recalculateMatrix(table)
  return true
}

/**
 * Actualiza el valor de una celda individual y recalcula.
 */
export function updateCellValue(
  table: TeamCoreTransformedTable,
  rowIndex: number,
  colIndex: number,
  newValue: number
): boolean {
  if (rowIndex < 0 || rowIndex >= table.rows.length) return false
  if (colIndex < 0 || colIndex >= table.datesFormatted.length) return false

  table.rows[rowIndex].values[colIndex] = Math.max(0, Math.round(Number(newValue) || 0))
  recalculateMatrix(table)
  return true
}

/**
 * Corrige mojibake común en archivos exportados desde Excel o Windows-1252 a UTF-8.
 * Por ejemplo: "NuÃ±ez" -> "Núñez", "Ã¡" -> "á", etc.
 */
export function fixMojibake(str: string): string {
  if (!str) return ''
  return str
    .replace(/Ã¡/g, 'á')
    .replace(/Ã©/g, 'é')
    .replace(/Ã­/g, 'í')
    .replace(/Ã³/g, 'ó')
    .replace(/Ãº/g, 'ú')
    .replace(/Ã±/g, 'ñ')
    .replace(/Ã/g, 'Á')
    .replace(/Ã/g, 'É')
    .replace(/Ã/g, 'Í')
    .replace(/Ã/g, 'Ó')
    .replace(/Ã/g, 'Ú')
    .replace(/Ã/g, 'Ñ')
    .replace(/Â/g, '')
}

/**
 * Normaliza nombres para comparación insensible a mayúsculas, tildes, mojibake y espacios dobles.
 */
export function cleanName(name: string): string {
  if (!name) return ''
  const fixed = fixMojibake(name)
  return fixed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Elimina marcas diacríticas (tildes)
    .replace(/[^a-z0-9\s]/g, ' ')   // Elimina puntuaciones o caracteres extraños
    .replace(/\s+/g, ' ')          // Colapsa espacios dobles o múltiples
    .trim()
}

/**
 * Calcula la distancia de Levenshtein entre dos cadenas de texto.
 */
function levenshteinDistance(s1: string, s2: string): number {
  if (s1 === s2) return 0
  if (s1.length === 0) return s2.length
  if (s2.length === 0) return s1.length

  const d: number[][] = []
  for (let i = 0; i <= s1.length; i++) {
    d[i] = [i]
  }
  for (let j = 0; j <= s2.length; j++) {
    d[0][j] = j
  }

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost
      )
    }
  }

  return d[s1.length][s2.length]
}

export interface CollabMatchDetails {
  value: number
  sourceKey: string
  matchType: 'exact' | 'clean_exact' | 'catalog_alias' | 'token_subset' | 'fuzzy'
  score: number
}

/**
 * Busca inteligentemente la coincidencia de un colaborador contra el diccionario pegado de Excel.
 * Soporta coincidencia exacta, limpieza de acentos/mojibake, catálogo maestro, subconjunto de tokens y fuzzy Levenshtein.
 */
export function findCollabMatchDetails(
  collabName: string,
  dict: Record<string, number>
): CollabMatchDetails | null {
  const target = cleanName(collabName)
  if (!target) return null

  // 1. Coincidencia exacta sin procesar
  if (collabName in dict) {
    return { value: dict[collabName], sourceKey: collabName, matchType: 'exact', score: 1.0 }
  }

  // 2. Coincidencia limpia exacta (ignora mayúsculas, tildes, mojibake y dobles espacios)
  for (const [key, val] of Object.entries(dict)) {
    if (cleanName(key) === target) {
      return { value: val, sourceKey: key, matchType: 'clean_exact', score: 1.0 }
    }
  }

  // 3. Catálogo Maestro de Gestores (nombreTcore <-> nombreCompleto)
  for (const master of GESTORES_MASTER_CATALOG) {
    const tCoreClean = cleanName(master.nombreTcore)
    const compClean = cleanName(master.nombreCompleto)

    if (target === tCoreClean || target === compClean) {
      for (const [key, val] of Object.entries(dict)) {
        const kClean = cleanName(key)
        if (kClean === tCoreClean || kClean === compClean) {
          return { value: val, sourceKey: key, matchType: 'catalog_alias', score: 0.98 }
        }
      }
    }
  }

  // 4. Subconjunto de tokens de palabras (ej: "Maicol Letelier" vs "Maicol Antonio Letelier Yañez")
  const targetWords = target.split(' ').filter(w => w.length > 1)
  let bestTokenMatch: CollabMatchDetails | null = null
  let maxTokenScore = 0

  for (const [key, val] of Object.entries(dict)) {
    const kClean = cleanName(key)
    const keyWords = kClean.split(' ').filter(w => w.length > 1)
    if (keyWords.length === 0 || targetWords.length === 0) continue

    const matchingWords = targetWords.filter(tw => keyWords.includes(tw))
    const minWords = Math.min(targetWords.length, keyWords.length)
    const maxWords = Math.max(targetWords.length, keyWords.length)

    if (matchingWords.length >= minWords && minWords >= 2) {
      const score = (matchingWords.length / maxWords) * 0.95
      if (score > maxTokenScore) {
        maxTokenScore = score
        bestTokenMatch = { value: val, sourceKey: key, matchType: 'token_subset', score }
      }
    }
  }

  if (bestTokenMatch && maxTokenScore >= 0.6) {
    return bestTokenMatch
  }

  // 5. Coincidencia difusa (Fuzzy Levenshtein) para pequeñas diferencias (ej: "Aquevedo" vs "Quevedo")
  let bestFuzzyMatch: CollabMatchDetails | null = null
  let minDistanceRel = 0.25 // Máximo 25% de diferencia relativa

  for (const [key, val] of Object.entries(dict)) {
    const kClean = cleanName(key)
    const maxLen = Math.max(target.length, kClean.length)
    if (maxLen < 5) continue

    const dist = levenshteinDistance(target, kClean)
    const relDist = dist / maxLen

    if (relDist < minDistanceRel) {
      minDistanceRel = relDist
      bestFuzzyMatch = {
        value: val,
        sourceKey: key,
        matchType: 'fuzzy',
        score: 1.0 - relDist
      }
    }
  }

  if (bestFuzzyMatch) {
    return bestFuzzyMatch
  }

  return null
}

/**
 * Encuentra coincidencia de nombre en un diccionario y retorna su valor numérico.
 */
export function findCollabMatch(collabName: string, dict: Record<string, number>): number | undefined {
  const match = findCollabMatchDetails(collabName, dict)
  return match ? match.value : undefined
}

/**
 * Parsea texto copiado directamente desde Excel (TSV / CSV / Lista vertical).
 * Identifica con precisión si se copiaron 2 columnas (Nombre + Valor) o 1 columna (Solo valores),
 * evitando falsos encabezados y garantizando la correspondencia exacta por colaborador.
 */
export function parseExcelClipboardText(
  clipboardText: string,
  currentRows: TeamCoreTransformedRow[]
): ClipboardParseResult {
  const raw = clipboardText.trim()
  if (!raw) {
    return {
      detectedType: 'single_column',
      rowCount: 0,
      columnCount: 0,
      valuesByIndex: [],
      valuesByCollab: {},
      matrix2D: [],
      matchedCount: 0,
      unmatchedCollabs: [],
      unmatchedExcelNames: [],
      preview: []
    }
  }

  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0)
  if (lines.length === 0) {
    return {
      detectedType: 'single_column',
      rowCount: 0,
      columnCount: 0,
      valuesByIndex: [],
      valuesByCollab: {},
      matrix2D: [],
      matchedCount: 0,
      unmatchedCollabs: [],
      unmatchedExcelNames: [],
      preview: []
    }
  }

  // Dividir líneas en celdas admitiendo TSV (tab), punto y coma, coma, pipe (|) o 2+ espacios
  const parsedRows = lines.map(line => {
    if (line.includes('\t')) {
      return line.split('\t').map(c => c.trim()).filter(c => c.length > 0)
    }
    if (line.includes(';') && !line.includes('\t')) {
      return line.split(';').map(c => c.trim()).filter(c => c.length > 0)
    }
    if (line.includes('|')) {
      return line.split('|').map(c => c.trim()).filter(c => c.length > 0)
    }
    const spaceMatch = line.match(/^(.*?)\s{2,}(\d+(?:[.,]\d+)?)$/)
    if (spaceMatch) {
      return [spaceMatch[1].trim(), spaceMatch[2].trim()]
    }
    return [line]
  })

  let headerDetected: string | undefined = undefined
  let startIdx = 0

  // Detección estricta e inteligente de cabecera:
  // Una fila es cabecera SOLO SI:
  // - En 1 columna: es texto no numérico o fecha explícita
  // - En 2 columnas: la columna de valor (columna 1) NO es un número (ej: dice "Visitas", "Realizadas" o fecha)
  //   o la columna 0 contiene palabras clave explícitas como "Nombre", "Colaborador", "Gestor"
  const firstRow = parsedRows[0]
  if (firstRow && firstRow.length > 0) {
    if (firstRow.length === 1) {
      const cell = firstRow[0]
      const isDate = /^\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?$/.test(cell)
      const isKeyword = /^(visitas|realizadas|fecha|total|cant|columna)/i.test(cell)
      const isCleanNum = /^-?\d+(?:[.,]\d+)?$/.test(cell.trim())
      if (isDate || isKeyword || (!isCleanNum && cell.length > 1)) {
        headerDetected = cell
        startIdx = 1
      }
    } else if (firstRow.length >= 2) {
      const col0 = firstRow[0]
      const col1 = firstRow[1]
      const col0IsKeyword = /^(nombre|gestor|colaborador|usuario|user|personal)/i.test(col0)
      const col1IsKeyword = /^(visitas|realizadas|cant|total|fecha|valor)/i.test(col1)
      const col1IsDate = /^\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?$/.test(col1)
      const col1IsNumeric = /^-?\d+(?:[.,]\d+)?$/.test(col1.trim())

      if (!col1IsNumeric || col0IsKeyword || col1IsKeyword || col1IsDate) {
        headerDetected = col1IsDate ? col1 : (col1IsKeyword ? col1 : col0)
        startIdx = 1
      }
    }
  }

  const dataRows = parsedRows.slice(startIdx)
  const maxCols = Math.max(...dataRows.map(r => r.length), 1)

  let detectedType: 'single_column' | 'name_value' | 'matrix' = 'single_column'
  const valuesByIndex: number[] = []
  const valuesByCollab: Record<string, number> = {}
  const matrix2D: number[][] = []

  if (maxCols === 1) {
    detectedType = 'single_column'
    dataRows.forEach(r => {
      const num = parseNumeric(r[0])
      valuesByIndex.push(num)
      matrix2D.push([num])
    })
  } else if (maxCols === 2) {
    detectedType = 'name_value'
    dataRows.forEach(r => {
      if (r.length < 2) return
      const col0CleanNum = r[0].replace(/,/g, '.')
      const col1CleanNum = r[1].replace(/,/g, '.')

      const col0IsPureNum = /^-?\d+(?:\.\d+)?$/.test(col0CleanNum)
      const col1IsPureNum = /^-?\d+(?:\.\d+)?$/.test(col1CleanNum)

      let name = ''
      let val = 0

      if (!col0IsPureNum && col1IsPureNum) {
        name = r[0]
        val = parseNumeric(r[1])
      } else if (col0IsPureNum && !col1IsPureNum) {
        name = r[1]
        val = parseNumeric(r[0])
      } else {
        name = r[0]
        val = parseNumeric(r[1])
      }

      if (name) {
        valuesByCollab[name] = val
      }
      valuesByIndex.push(val)
      matrix2D.push([parseNumeric(r[0]), parseNumeric(r[1])])
    })
  } else {
    detectedType = 'matrix'
    dataRows.forEach(r => {
      const rowNums = r.map(c => parseNumeric(c))
      matrix2D.push(rowNums)
      valuesByIndex.push(rowNums[0] || 0)
    })
  }

  // Generar preview cruzando con los colaboradores de la matriz actual
  let matchedCount = 0
  const unmatchedCollabs: string[] = []
  const preview: Array<{
    collabName: string
    sourceName?: string
    value: number
    matched: boolean
    matchType?: 'exact' | 'clean_exact' | 'catalog_alias' | 'token_subset' | 'fuzzy' | 'index' | 'none'
  }> = []

  const matchedExcelKeys = new Set<string>()

  currentRows.forEach((row, idx) => {
    let finalVal = 0
    let matched = false
    let sourceName: string | undefined = undefined
    let matchType: 'exact' | 'clean_exact' | 'catalog_alias' | 'token_subset' | 'fuzzy' | 'index' | 'none' = 'none'

    if (detectedType === 'name_value' && Object.keys(valuesByCollab).length > 0) {
      const matchDetails = findCollabMatchDetails(row.nombre, valuesByCollab)
      if (matchDetails !== null) {
        finalVal = matchDetails.value
        sourceName = matchDetails.sourceKey
        matchType = matchDetails.matchType
        matched = true
        matchedCount++
        matchedExcelKeys.add(matchDetails.sourceKey)
      } else {
        // En modo nombre, si no se encuentra en el Excel, se asigna 0 explícitamente (NUNCA por índice desplazado)
        finalVal = 0
        matched = false
        matchType = 'none'
        unmatchedCollabs.push(row.nombre)
      }
    } else {
      // Modo una sola columna: se toma por índice pero matched = false para advertir al usuario
      finalVal = valuesByIndex[idx] !== undefined ? valuesByIndex[idx] : 0
      matched = false
      matchType = 'index'
    }

    preview.push({
      collabName: row.nombre,
      sourceName,
      value: finalVal,
      matched,
      matchType
    })
  })

  // Identificar qué nombres del Excel no se pudieron cruzar con ningún colaborador de la matriz
  const unmatchedExcelNames = Object.keys(valuesByCollab).filter(k => !matchedExcelKeys.has(k))

  return {
    headerDetected,
    detectedType,
    rowCount: dataRows.length,
    columnCount: maxCols,
    valuesByIndex,
    valuesByCollab,
    matrix2D,
    matchedCount,
    unmatchedCollabs,
    unmatchedExcelNames,
    preview
  }
}

/**
 * Parsea un valor numérico tolerando formato chileno (comas/puntos decimales).
 */
function parseNumeric(valStr: string): number {
  if (!valStr) return 0
  const cleaned = valStr.trim().replace(/[$%]/g, '').replace(/\./g, '').replace(/,/g, '.')
  const num = Number(cleaned)
  return isNaN(num) ? 0 : Math.max(0, Math.round(num))
}

/**
 * Pega un bloque rectangular 2D a partir de una celda seleccionada (comportamiento Ctrl+V nativo de Excel).
 */
export function pasteBlockIntoMatrix(
  table: TeamCoreTransformedTable,
  startRow: number,
  startCol: number,
  matrix2D: number[][]
): { cellsUpdated: number; rowsAffected: number; colsAffected: number } {
  let cellsUpdated = 0
  let rowsAffected = 0
  let colsAffected = 0

  matrix2D.forEach((rowValues, rOffset) => {
    const targetRowIdx = startRow + rOffset
    if (targetRowIdx >= table.rows.length) return

    let rowModified = false
    rowValues.forEach((val, cOffset) => {
      const targetColIdx = startCol + cOffset
      if (targetColIdx >= table.datesFormatted.length) return

      table.rows[targetRowIdx].values[targetColIdx] = Math.max(0, Math.round(Number(val) || 0))
      cellsUpdated++
      rowModified = true
      if (cOffset + 1 > colsAffected) colsAffected = cOffset + 1
    })

    if (rowModified) rowsAffected++
  })

  if (cellsUpdated > 0) {
    recalculateMatrix(table)
  }

  return { cellsUpdated, rowsAffected, colsAffected }
}
