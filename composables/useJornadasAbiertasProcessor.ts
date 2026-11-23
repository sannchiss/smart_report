import ExcelJS from 'exceljs'
import saveAs from 'file-saver'
import { ref } from 'vue'

// Tabla maestra de Sucursales a Zona oficial de la empresa
export const SUCURSAL_ZONA_MAP: Record<string, string> = {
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

// 1. Estructura exacta de 13 columnas de la hoja 'dot'
export interface DotacionCleanRecord {
  rutSinDv: string
  dv: string
  rutCompleto: string
  nombreCompleto: string
  inicioContrato: string
  antiguedad?: string
  finEstimado: string
  finContrato: string
  denominacionCargo: string
  nombreSupervisor: string
  sucursal: string
  descripcionCargo: string
  zona: string
  obs?: string
}

// 2. Estructura exacta de 35 columnas de la hoja 'JA'
export interface AsistenciaRecord {
  apellidos: string
  nombre: string
  identificador: string // RUT sin puntos, ej. "17823831-0"
  grupo: string
  fecha: string // YYYY-MM-DD
  esFeriado?: boolean // true si la GA marca la fecha con "(F)"
  permiso: string
  turno: string
  entro: string
  tipo: string
  atraso: string
  justificado: string
  salio: string
  tipo2: string
  adelanto: string
  justificado3: string
  entro4: string
  tipo5: string
  atraso6: string
  justificado7: string
  salio8: string
  jj: string // Col 21 ("M" cuando es marca manual / jornada abierta)
  adelanto10: string
  justificado11: string
  hea: any
  hec: any
  hnt: any
  ht: any
  cargo: string
  // Columnas calculadas y cruzadas con dot:
  revisar: string
  selec1: number
  cargoDot: string
  zona: string
  gestor: string
  nombreCompleto: string
  sucursal: string
  sinDotacion?: boolean // true si el RUT no existe en la dotación (zona/sucursal inferidas o por defecto)
  esJornadaAbierta: boolean
  esJornadaAbiertaStrict?: boolean
  // Campos analíticos y de auditoría operacional:
  entradaEfectiva?: string
  salidaEfectiva?: string
  esEntradaManual?: boolean
  esSalidaManual?: boolean
  marcaManualTipo?: string
  diagnosticoDetallado?: string
  justificacionAuditoria?: string
}

// 3. Estructuras analíticas avanzadas para auditoría operacional
export interface SupervisorAnalytics {
  supervisor: string
  zona: string
  dotacion: number
  marcas: number
  casosJA: number
  tasaIncidencia: number
  semaforo: 'green' | 'yellow' | 'red'
}

export interface LocalSupervisorInfo {
  supervisor: string
  casosJA: number
  marcas: number
  dotacion: number
}

export interface LocalCriticoAnalytics {
  ranking: number
  sucursal: string
  zona: string
  supervisorPrincipal: string
  supervisoresDetalle: LocalSupervisorInfo[]
  supervisoresResumen: string
  dotacion: number
  marcas: number
  casosJA: number
  tasaIncidencia: number
  pctAporte: number
  pctAcumulado: number
}

export interface ReincidenteFallaDetalle {
  fecha: string
  turno: string
  entro: string
  salio: string
  atraso: string
  justificado: string
  estadoAmonestacion?: 'SÍ AMONESTAR' | 'NO AMONESTAR' | 'OTRA JUSTIFICACIÓN' | 'SIN OBSERVACIÓN'
  adelanto: string
  diagnostico: string
  explicacion: string
  sucursal: string
  gestor: string
  zona: string
}

export interface ReincidenteAnalytics {
  identificador: string
  nombreCompleto: string
  cargo: string
  sucursal: string
  gestor: string
  zona: string
  omisionesCount: number
  fechas: string[]
  diagnosticos: string[]
  diagnosticoPrincipal: string
  nivelReincidencia: 'CRÍTICO' | 'REINCIDENTE' | 'OMISIÓN AISLADA'
  estadoAmonestacion: 'SÍ AMONESTAR' | 'NO AMONESTAR' | 'OTRA JUSTIFICACIÓN' | 'SIN OBSERVACIÓN'
  justificacionResumen: string
  justificacionesDetalle: string[]
  tieneSiAmonestar: boolean
  tieneNoAmonestar: boolean
  casosSiAmonestarCount?: number
  esReincidenteSinAmonestar?: boolean
  fallasDetalle?: ReincidenteFallaDetalle[]
}

export interface ExecutiveInsights {
  diaCritico: { dia: string; casos: number; pct: number }
  sucursalCritica: { sucursal: string; zona: string; casos: number; pct: number }
  supervisorCritico: { supervisor: string; zona: string; casos: number; tasa: number }
  tasaReincidencia: { colaboradoresReincidentes: number; casosReincidentes: number; pctCasos: number }
  diagnosticoPredominante: { tipo: string; cantidad: number; pct: number }
}

// Clasificador analítico y disciplinario de la Columna K (Justificado)
export function classifyJustificacionColK(raw: string | undefined | null) {
  if (!raw) {
    return {
      estado: 'SIN OBSERVACIÓN' as const,
      textoLimpio: '',
      esSiAmonestar: false,
      esNoAmonestar: false
    }
  }

  const textoLimpio = String(raw).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!textoLimpio || textoLimpio === '-' || textoLimpio.toLowerCase() === 'null' || textoLimpio.toLowerCase() === 'undefined') {
    return {
      estado: 'SIN OBSERVACIÓN' as const,
      textoLimpio: '',
      esSiAmonestar: false,
      esNoAmonestar: false
    }
  }

  const norm = textoLimpio
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  // 1. Detección estricta de NO AMONESTAR (Prioritaria para evitar falsos positivos)
  // Detecta variaciones con/sin espacios, erratas (AMONETSAR, AMONESTARZ, NOAMONESTAR, NOSEAMONESTA, etc.)
  const noAmonestarRegex = /(NO|SIN)\s*(SE\s*)?AMONE[ST]/i
  const noAmonestarPegadoRegex = /(NO|SIN)(SE)?AMONE[ST]/i
  const isNoAmonestar = noAmonestarRegex.test(norm) ||
                        noAmonestarPegadoRegex.test(norm) ||
                        norm.includes('NO AMONEST') ||
                        norm.includes('NO SE AMONEST') ||
                        norm.includes('SIN AMONEST') ||
                        norm.includes('NOAMONEST') ||
                        norm.includes('NOSEAMONEST') ||
                        norm.includes('SINAMONEST') ||
                        norm.includes('NO AMONET') ||
                        norm.includes('NO SE AMONET') ||
                        norm.includes('NO AMONES')

  if (isNoAmonestar) {
    return {
      estado: 'NO AMONESTAR' as const,
      textoLimpio,
      esSiAmonestar: false,
      esNoAmonestar: true
    }
  }

  // 2. Detección inteligente de SÍ AMONESTAR
  // Contempla palabras pegadas (descontarSI, descontarsiamonestar, siamonestar, siseamonesta),
  // erratas (desconatr, decontar, amonetsar), y presencia afirmativa de 'SI' con la raíz de amonestar.
  const siAmonestarDirecto = /SI\s*(SE\s*)?AMONE[ST]/i
  const siAmonestarPegado = /SI(SE)?AMONE[ST]/i
  const descontarSiAmonestar = /(DESCONTAR|DESCUENTO|DESCONATR|DECONTAR)SI/i
  const hasWordSi = /\bSI\b/i.test(norm) || norm.includes(' SI ') || norm.startsWith('SI ') || norm.endsWith(' SI') || norm === 'SI'
  const hasAmonestRoot = norm.includes('AMONEST') || norm.includes('AMONET') || norm.includes('AMONES') || norm.includes('AMONST')

  const isSiAmonestar = siAmonestarDirecto.test(norm) ||
                        siAmonestarPegado.test(norm) ||
                        (descontarSiAmonestar.test(norm) && hasAmonestRoot) ||
                        (hasWordSi && hasAmonestRoot) ||
                        (norm.includes('SI') && hasAmonestRoot) ||
                        (hasAmonestRoot && !isNoAmonestar && (norm.includes('DESCONTAR') || norm.includes('DESCUENTO') || norm.includes('F-')))

  if (isSiAmonestar) {
    return {
      estado: 'SÍ AMONESTAR' as const,
      textoLimpio,
      esSiAmonestar: true,
      esNoAmonestar: false
    }
  }

  return {
    estado: 'OTRA JUSTIFICACIÓN' as const,
    textoLimpio,
    esSiAmonestar: false,
    esNoAmonestar: false
  }
}

export function useJornadasAbiertasProcessor() {
  const isProcessing = ref(false)
  const isExporting = ref(false)

  // Extrae de forma segura el valor en texto de cualquier celda de Excel (incluso fórmulas con .result)
  const extractCellValue = (val: any): string => {
    if (val === null || val === undefined) return ''
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return ''
      // Si el año es 1899 o 1900, representa una marca horaria
      if (val.getUTCFullYear() <= 1900) {
        const h = String(val.getUTCHours()).padStart(2, '0')
        const m = String(val.getUTCMinutes()).padStart(2, '0')
        return `${h}:${m}`
      }
      const d = String(val.getUTCDate()).padStart(2, '0')
      const m = String(val.getUTCMonth() + 1).padStart(2, '0')
      const y = val.getUTCFullYear()
      return `${d}-${m}-${y}`
    }
    if (typeof val === 'object') {
      if (val.result !== undefined && val.result !== null) return extractCellValue(val.result)
      if (val.text !== undefined && val.text !== null) return String(val.text).trim()
      if (Array.isArray(val.richText)) return val.richText.map((t: any) => t.text || '').join('').trim()
      return ''
    }
    return String(val).trim()
  }

  // Formateador robusto de horas para marcas de asistencia (Entró, Salió, Atraso, etc.)
  const formatTime = (val: any): string => {
    if (val === null || val === undefined || val === '') return ''
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return ''
      // ExcelJS almacena horas puras sobre la fecha base 1899-12-30 UTC
      const h = String(val.getUTCHours()).padStart(2, '0')
      const m = String(val.getUTCMinutes()).padStart(2, '0')
      return `${h}:${m}`
    }
    if (typeof val === 'number') {
      // Fracción de día de Excel (0 <= val < 1)
      if (val >= 0 && val < 1) {
        const totalSeconds = Math.round(val * 86400)
        const h = String(Math.floor(totalSeconds / 3600) % 24).padStart(2, '0')
        const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
        return `${h}:${m}`
      }
      // Número serial de Excel combinado (fecha + hora)
      if (val >= 1) {
        const frac = val - Math.floor(val)
        const totalSeconds = Math.round(frac * 86400)
        const h = String(Math.floor(totalSeconds / 3600) % 24).padStart(2, '0')
        const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
        return `${h}:${m}`
      }
    }
    const str = extractCellValue(val).trim()
    if (!str || str === '-' || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') return ''

    // Extraer HH:MM de cadena ISO "1899-12-30T11:22:00.000Z"
    const isoMatch = str.match(/T(\d{1,2}):(\d{1,2})/)
    if (isoMatch) {
      return `${isoMatch[1].padStart(2, '0')}:${isoMatch[2].padStart(2, '0')}`
    }

    // Extraer HH:MM de textos como "11:22:00", "11:22 M", "11:22"
    const timeMatch = str.match(/(\d{1,2}):(\d{2})/)
    if (timeMatch) {
      return `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
    }

    return str
  }

  // Escapa comillas dobles para fórmulas de texto de Excel
  const escapeExcel = (val: any): string => {
    if (val === null || val === undefined) return ''
    return String(val).replace(/"/g, '""').trim()
  }

  // Normalizador de RUT chileno: limpia puntos y estandariza formato con guión
  const cleanRut = (raw: any): { sinDv: string; dv: string; completo: string } => {
    const val = extractCellValue(raw)
    if (!val) return { sinDv: '', dv: '', completo: '' }
    const s = val.toUpperCase().replace(/\./g, '').replace(/\s+/g, '')
    if (s.includes('-')) {
      const parts = s.split('-')
      const sinDv = parts[0].trim()
      const dv = parts[1].trim()
      return { sinDv, dv, completo: `${sinDv}-${dv}` }
    }
    if (s.length >= 2) {
      const sinDv = s.slice(0, -1)
      const dv = s.slice(-1)
      return { sinDv, dv, completo: `${sinDv}-${dv}` }
    }
    return { sinDv: s, dv: '', completo: s }
  }

  // Convierte un número de serie de fecha de Excel (ej. 46158 -> 16-05-2026, 2958465 -> 31-12-9999)
  const excelSerialToDate = (serial: number | string): string => {
    const num = typeof serial === 'number' ? serial : parseFloat(String(serial).trim())
    if (isNaN(num) || num <= 0) return ''

    // El 01-01-1970 UTC corresponde al serial 25569 de Excel (sistema 1900)
    const utcDays = num - 25569
    const ms = Math.round(utcDays * 86400 * 1000)
    const d = new Date(ms)
    if (isNaN(d.getTime())) return ''

    const day = String(d.getUTCDate()).padStart(2, '0')
    const month = String(d.getUTCMonth() + 1).padStart(2, '0')
    const year = d.getUTCFullYear()
    return `${day}-${month}-${year}`
  }

  // Parseador y formateador universal de fechas a estándar chileno/LATAM (DD-MM-YYYY)
  const formatDate = (val: any): string => {
    if (val === null || val === undefined || val === '') return ''

    // 1. Si es un objeto Date nativo
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return ''
      const d = String(val.getUTCDate()).padStart(2, '0')
      const m = String(val.getUTCMonth() + 1).padStart(2, '0')
      const y = val.getUTCFullYear()
      return `${d}-${m}-${y}`
    }

    // 2. Si es un número (serial de Excel directo, ej. 46158 o 2958465)
    if (typeof val === 'number') {
      return excelSerialToDate(val)
    }

    const str = extractCellValue(val)
    if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined' || str === '-') return ''

    // 3. Si es un string compuesto únicamente de dígitos (ej. "46158" o "2958465")
    if (/^\d{4,8}(\.\d+)?$/.test(str.trim())) {
      const converted = excelSerialToDate(str.trim())
      if (converted) return converted
    }

    // 4. Formato DD-MM-YYYY o DD/MM/YYYY o DD.MM.YYYY
    const dmyMatch = str.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/)
    if (dmyMatch) {
      const d = dmyMatch[1].padStart(2, '0')
      const m = dmyMatch[2].padStart(2, '0')
      const y = dmyMatch[3]
      return `${d}-${m}-${y}`
    }

    // 5. Formato YYYY-MM-DD o YYYY/MM/DD
    const ymdMatch = str.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
    if (ymdMatch) {
      const y = ymdMatch[1]
      const m = ymdMatch[2].padStart(2, '0')
      const d = ymdMatch[3].padStart(2, '0')
      return `${d}-${m}-${y}`
    }

    // 6. Cadena ISO que puede parsearse con Date.parse
    const parsedTimestamp = Date.parse(str)
    if (!isNaN(parsedTimestamp)) {
      const d = new Date(parsedTimestamp)
      const day = String(d.getUTCDate()).padStart(2, '0')
      const month = String(d.getUTCMonth() + 1).padStart(2, '0')
      const year = d.getUTCFullYear()
      return `${day}-${month}-${year}`
    }

    return str
  }

  // Normaliza cadenas de encabezados para detección insensible a mayúsculas, tildes y signos
  const normalizeHeader = (str: any): string => {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  // Normaliza nombres de sucursales eliminando tildes y espacios para cruces libres de error
  const normalizeSucursalName = (s: string): string => {
    return String(s || '')
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  }

  // Infiere la sucursal desde el texto de "Grupo" de la GA (formato "COD / LOCAL * DIRECCION * COMUNA")
  // cuando el RUT no existe en la dotación. Devuelve '' si no es posible determinarla con certeza.
  const inferSucursalFromGrupo = (grupo: string, known: string[]): string => {
    const g = normalizeSucursalName(grupo)
    if (!g) return ''
    const comuna = g.includes('*') ? g.split('*').pop()!.trim() : ''
    const candidates = known
      .map(s => ({ raw: s, norm: normalizeSucursalName(s) }))
      .filter(s => s.norm)
      .sort((a, b) => b.norm.length - a.norm.length)
    if (comuna) {
      const exact = candidates.find(c => c.norm === comuna)
      if (exact) return exact.raw
    }
    const word = candidates.find(c => new RegExp(`(^|[^A-Z])${c.norm}([^A-Z]|$)`).test(g))
    return word ? word.raw : ''
  }

  // Comparador cronológico para fechas en formato DD-MM-YYYY (el orden alfabético mezcla meses y años)
  const compareDatesDMY = (a: string, b: string): number => {
    const [d1, m1, y1] = String(a).split('-').map(Number)
    const [d2, m2, y2] = String(b).split('-').map(Number)
    return new Date(y1, (m1 || 1) - 1, d1 || 1).getTime() - new Date(y2, (m2 || 1) - 1, d2 || 1).getTime()
  }

  // PARSER UNIVERSAL DE DOTACIÓN (Soporta archivos en bruto SAP/Softland y plantillas de 13 columnas)
  const parseDotacionFile = async (file: File): Promise<DotacionCleanRecord[]> => {
    isProcessing.value = true
    try {
      const buffer = await file.arrayBuffer()
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(buffer)

      // Si ya tiene una pestaña llamada 'dot', leerla directamente; de lo contrario la primera hoja
      const ws = workbook.getWorksheet('dot') || workbook.worksheets[0]
      if (!ws) throw new Error('El archivo no contiene hojas válidas.')

      // Detectar fila de cabeceras escaneando las primeras 5 filas
      let headerRowIndex = 1
      for (let r = 1; r <= Math.min(5, ws.rowCount); r++) {
        const row = ws.getRow(r)
        let countKey = 0
        row.eachCell((cell) => {
          const h = normalizeHeader(cell.value)
          if (h.includes('rut') || h.includes('nombre') || h.includes('contrato') || h.includes('cargo')) {
            countKey++
          }
        })
        if (countKey >= 2) {
          headerRowIndex = r
          break
        }
      }

      const headerRow = ws.getRow(headerRowIndex)
      const rawHeaders: Record<number, string> = {}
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

      const isClean13Format = ws.name === 'dot' || ws.columnCount <= 20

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

          const hClean = h.replace(/\s+/g, '')

          if (hClean.includes('iniciocontrato') || (h.includes('inicio') && (h.includes('ctto') || h.includes('contrato') || h.includes('fecha')))) {
            if (cols.inicioContrato === -1) cols.inicioContrato = col
          } else if (hClean.includes('antiguedad')) {
            if (cols.antiguedad === -1) cols.antiguedad = col
          } else if (hClean.includes('finestimado') || (h.includes('fin') && h.includes('estimado'))) {
            if (cols.finEstimado === -1) cols.finEstimado = col
          } else if (hClean.includes('fincontrato') || ((h.includes('fin') || h.includes('termino')) && (h.includes('ctto') || h.includes('contrato')) && !h.includes('estimado'))) {
            if (cols.finContrato === -1) cols.finContrato = col
          } else if ((hClean === 'rut' || h.includes('rut')) && !h.includes('supervisor') && !h.includes('reemplazo')) {
            // Detección dinámica y robusta de la columna RUT chileno con guión o longitud válida
            for (let r = headerRowIndex + 1; r <= Math.min(headerRowIndex + 5, ws.rowCount); r++) {
              const cellVal = extractCellValue(ws.getRow(r).getCell(col).value)
              if (cellVal && (cellVal.includes('-') || cleanRut(cellVal).completo.length >= 8)) {
                if (cols.rutCompleto === -1 || cellVal.includes('-')) {
                  cols.rutCompleto = col
                }
              }
            }
            if (cols.rut === -1) cols.rut = col
          } else if (hClean === 'numerodepersonal') {
            if (cols.rut === -1) cols.rut = col
          } else if (hClean === 'dv' || hClean === 'digitoverificador') {
            cols.rutDv = col
          } else if (hClean === 'nombrecompleto' || (h.includes('nombre') && (h.includes('colaborador') || h.includes('trabajador')))) {
            cols.nombreCompleto = col
          } else if (hClean === 'nombre' || hClean === 'nombres') {
            if (!h.includes('empresa') && !h.includes('cliente') && !h.includes('lps') && !h.includes('supervisor')) {
              cols.nombre = col
            }
          } else if (hClean.includes('paterno') || hClean.includes('appat') || hClean.includes('pat')) {
            cols.apPat = col
          } else if (hClean.includes('materno') || hClean.includes('apmat') || hClean.includes('soltera')) {
            cols.apMat = col
          } else if (hClean.includes('supervisor') && !hClean.includes('rut')) {
            cols.supervisor = col
          } else if (hClean === 'sucursal' || hClean.includes('descsucursal') || hClean.includes('descripcionsucursal')) {
            if (cols.sucursal === -1 || hClean.includes('desc')) cols.sucursal = col
          } else if (hClean.includes('denominaciondelmotivodemedida') || hClean.includes('denominacionmotivo') || hClean.includes('denominacioncargo')) {
            cols.denominacionCargo = col
          } else if (hClean === 'cargo') {
            cols.cargo = col
          } else if (hClean === 'zona') {
            if (cols.zona === -1) cols.zona = col
          } else if (hClean === 'obs' || hClean.includes('observ')) {
            cols.obs = col
          }
        }

        // Look-aheads en archivo bruto SAP para Sucursal y Cargo
        if (cols.sucursal !== -1 && cols.sucursal + 1 <= ws.columnCount) {
          const nextH = (rawHeaders[cols.sucursal + 1] || '').replace(/\s+/g, '')
          if (nextH === 'descripcion' || nextH === 'desc') {
            cols.sucursal = cols.sucursal + 1
          }
        }

        if (cols.cargo !== -1 && cols.cargo + 1 <= ws.columnCount) {
          const nextH = (rawHeaders[cols.cargo + 1] || '').replace(/\s+/g, '')
          if (nextH === 'descripcion' || nextH === 'desc') {
            cols.descripcionCargo = cols.cargo + 1
          }
        }

        // Fallbacks inteligentes seguros si alguna cabecera no se detectó
        if (cols.rutCompleto === -1) cols.rutCompleto = cols.rut !== -1 ? cols.rut : 1
        if (cols.rut === -1) cols.rut = cols.rutCompleto
        if (cols.nombre === -1) cols.nombre = ws.columnCount >= 87 ? 5 : 3
        if (cols.apPat === -1) cols.apPat = ws.columnCount >= 87 ? 6 : 4
        if (cols.apMat === -1) cols.apMat = ws.columnCount >= 87 ? 7 : 5
        if (cols.inicioContrato === -1) cols.inicioContrato = ws.columnCount >= 87 ? 29 : 27
        if (cols.finEstimado === -1) cols.finEstimado = ws.columnCount >= 87 ? 31 : 29
        if (cols.finContrato === -1) cols.finContrato = ws.columnCount >= 87 ? 32 : 30
        if (cols.denominacionCargo === -1) cols.denominacionCargo = ws.columnCount >= 87 ? 33 : 31
        if (cols.supervisor === -1) cols.supervisor = ws.columnCount >= 87 ? 39 : 37
        if (cols.sucursal === -1) cols.sucursal = ws.columnCount >= 87 ? 41 : 39
        if (cols.descripcionCargo === -1) cols.descripcionCargo = ws.columnCount >= 87 ? 46 : 44
      }

      const records: DotacionCleanRecord[] = []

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

        const inicioCtto = cols.inicioContrato !== -1 ? formatDate(row.getCell(cols.inicioContrato).value) : ''
        const antiguedad = cols.antiguedad !== -1 ? (formatDate(row.getCell(cols.antiguedad).value) || inicioCtto) : inicioCtto
        const finEstimado = cols.finEstimado !== -1 ? formatDate(row.getCell(cols.finEstimado).value) : ''
        const finContrato = cols.finContrato !== -1 ? formatDate(row.getCell(cols.finContrato).value) : ''

        const rawSucursal = cols.sucursal !== -1 ? extractCellValue(row.getCell(cols.sucursal).value) : ''
        const sucursalVal = rawSucursal.trim().toUpperCase() || 'SANTIAGO'
        let rawZona = cols.zona !== -1 ? extractCellValue(row.getCell(cols.zona).value).trim().toUpperCase() : ''
        if (rawZona.startsWith('=')) rawZona = ''
        const zona = SUCURSAL_ZONA_MAP[sucursalVal] || rawZona || 'SANTIAGO'

        const denominacionCargo = cols.denominacionCargo !== -1 ? extractCellValue(row.getCell(cols.denominacionCargo).value) : ''
        const supervisor = cols.supervisor !== -1 ? extractCellValue(row.getCell(cols.supervisor).value) : ''
        const descripcionCargo = cols.descripcionCargo !== -1 ? extractCellValue(row.getCell(cols.descripcionCargo).value) : (cols.cargo !== -1 ? extractCellValue(row.getCell(cols.cargo).value) : '')
        const obs = cols.obs !== -1 ? extractCellValue(row.getCell(cols.obs).value) : ''

        records.push({
          rutSinDv: rut.sinDv || (cols.rut !== -1 ? extractCellValue(row.getCell(cols.rut).value) : ''),
          dv: rut.dv || (cols.rutDv !== -1 ? extractCellValue(row.getCell(cols.rutDv).value) : ''),
          rutCompleto: rut.completo,
          nombreCompleto,
          inicioContrato: inicioCtto,
          antiguedad,
          finEstimado,
          finContrato,
          denominacionCargo,
          nombreSupervisor: supervisor,
          sucursal: sucursalVal,
          descripcionCargo,
          zona,
          obs
        })
      }

      // Inferencia inteligente de Supervisor por Sucursal para colaboradores sin supervisor explícito en archivo SAP
      const sucSupMap = new Map<string, Map<string, number>>()
      records.forEach(d => {
        const sup = d.nombreSupervisor?.trim()
        const suc = d.sucursal?.trim().toUpperCase()
        if (suc && sup && sup !== 'SIN SUPERVISOR' && sup !== 'SIN ASIGNAR' && sup !== '0') {
          if (!sucSupMap.has(suc)) sucSupMap.set(suc, new Map())
          const m = sucSupMap.get(suc)!
          m.set(sup, (m.get(sup) || 0) + 1)
        }
      })

      records.forEach(d => {
        let sup = d.nombreSupervisor?.trim() || ''
        if (!sup || sup === 'SIN ASIGNAR' || sup === '0') {
          const suc = d.sucursal?.trim().toUpperCase()
          if (suc && sucSupMap.has(suc)) {
            const m = sucSupMap.get(suc)!
            if (m.size === 1) {
              sup = Array.from(m.keys())[0]
            }
          }
        }
        d.nombreSupervisor = sup || 'SIN SUPERVISOR'
      })

      return records
    } finally {
      isProcessing.value = false
    }
  }

  // PARSER DE ASISTENCIA (JA) CON CRUCE AUTOMÁTICO POR RUT Y TODAS LAS FÓRMULAS
  const parseAsistenciaFile = async (
    file: File,
    dotacionList: DotacionCleanRecord[]
  ): Promise<AsistenciaRecord[]> => {
    isProcessing.value = true
    try {
      const buffer = await file.arrayBuffer()
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(buffer)

      const ws = workbook.getWorksheet('JA') || workbook.worksheets[0]
      if (!ws) throw new Error('El archivo de asistencia no contiene hojas válidas.')

      // Mapa indexado de Dotación por RUT sin DV y RUT completo
      const dotMap = new Map<string, DotacionCleanRecord>()
      dotacionList.forEach(d => {
        dotMap.set(d.rutSinDv, d)
        dotMap.set(d.rutCompleto, d)
      })

      // Detectar fila de cabecera (en raw es fila 2, en modelo es fila 2)
      let headerRow = 2
      for (let r = 1; r <= 5; r++) {
        const vals = ws.getRow(r).values as any[]
        if (vals && vals.some(v => extractCellValue(v).toLowerCase().includes('apellidos') || extractCellValue(v).toLowerCase().includes('identificador'))) {
          headerRow = r
          break
        }
      }

      const records: AsistenciaRecord[] = []
      const knownSucursales = Array.from(new Set([
        ...dotacionList.map(d => d.sucursal).filter(Boolean),
        ...Object.keys(SUCURSAL_ZONA_MAP)
      ]))

      for (let r = headerRow + 1; r <= ws.rowCount; r++) {
        const row = ws.getRow(r)
        const rawRut = row.getCell(3).value // Identificador
        if (!rawRut) continue

        const rawCargo = extractCellValue(row.getCell(28).value).toUpperCase()
        const rut = cleanRut(rawRut)
        const dotMatch = dotMap.get(rut.sinDv) || dotMap.get(rut.completo)
        const cargoDot = (dotMatch?.descripcionCargo || extractCellValue(row.getCell(31).value) || rawCargo).toUpperCase()

        // Regla corporativa estricta: Exclusivo para cargos operativos de MERCADERISTA
        // Excluye roles no operativos como ASISTENTE DE BODEGA Y MERCADERISTA, BODEGUERO, GESTOR DE VENTAS, SUPERVISOR, etc.
        // Fórmula oficial del modelo Excel: el filtro de las TD se aplica sobre la columna "Cargo." (AE) =
        // BUSCARV(Identificador; dot!C:K; 9; 0), es decir, el cargo VIGENTE según DOTACIÓN (no el cargo de la GA).
        // Solo si el RUT no existe en dotación se usa como respaldo el cargo informado por la GA (Col 28).
        const cargoFiltro = dotMatch?.descripcionCargo ? dotMatch.descripcionCargo.toUpperCase() : (rawCargo || cargoDot)
        const isMercaderista = cargoFiltro.startsWith('MERCADERISTA')
        if (!isMercaderista) {
          continue
        }

        const cargo = cargoDot || rawCargo || 'MERCADERISTA'

        const apellidos = extractCellValue(row.getCell(1).value)
        const nombre = extractCellValue(row.getCell(2).value)
        const grupo = extractCellValue(row.getCell(4).value)

        // Fecha estandarizada universalmente a DD-MM-YYYY (soporta Date, seriales de Excel y texto)
        const fecha = formatDate(row.getCell(5).value)
        // La GA marca los feriados con sufijo "(F)" (ej. "Sáb 31-10-2026 (F)"); se conserva como bandera
        const esFeriado = /\(F\)/i.test(extractCellValue(row.getCell(5).value))
        const permiso = extractCellValue(row.getCell(6).value)
        const turno = extractCellValue(row.getCell(7).value)
        const entro = formatTime(row.getCell(8).value)
        const tipo = extractCellValue(row.getCell(9).value)
        const atraso = formatTime(row.getCell(10).value)
        const justificado = extractCellValue(row.getCell(11).value)
        const salio = formatTime(row.getCell(12).value)
        const tipo2 = extractCellValue(row.getCell(13).value)
        const adelanto = formatTime(row.getCell(14).value)
        const justificado3 = extractCellValue(row.getCell(15).value)
        const entro4 = formatTime(row.getCell(16).value)
        const tipo5 = extractCellValue(row.getCell(17).value)
        const atraso6 = formatTime(row.getCell(18).value)
        const justificado7 = extractCellValue(row.getCell(19).value)
        const salio8 = formatTime(row.getCell(20).value)
        const jj = extractCellValue(row.getCell(21).value) // Col 21 = JJ
        const adelanto10 = formatTime(row.getCell(22).value)
        const justificado11 = extractCellValue(row.getCell(23).value)
        const hea = formatTime(row.getCell(24).value)
        const hec = formatTime(row.getCell(25).value)
        const hnt = extractCellValue(row.getCell(26).value)
        const ht = extractCellValue(row.getCell(27).value)

        // Fórmulas de JA idénticas a Excel (Col 29 AC: H=R -> Entró = Atraso6, Col 30 AD: P="" -> Entró4)
        const revisar = (entro || '') === (atraso6 || '') ? 'NO MARCA' : 'REVISAR'
        const selec1 = !entro4 ? 1 : 0
        // RUT sin registro en dotación: se intenta inferir la sucursal desde el texto de "Grupo"
        // (formato "COD / LOCAL * DIRECCION * COMUNA") antes de caer al valor por defecto, y se marca el registro.
        const sinDotacion = !dotMatch
        const sucursalCol35 = extractCellValue(row.getCell(35).value).toUpperCase()
        let sucursal = dotMatch?.sucursal || sucursalCol35
        if (!sucursal) {
          sucursal = inferSucursalFromGrupo(grupo, knownSucursales) || 'SANTIAGO'
        }
        let rawZona = dotMatch?.zona || extractCellValue(row.getCell(32).value).toUpperCase() || ''
        if (rawZona.startsWith('=')) rawZona = ''
        const zona = SUCURSAL_ZONA_MAP[sucursal] || SUCURSAL_ZONA_MAP[normalizeSucursalName(sucursal)] || rawZona || 'SANTIAGO'
        const gestor = dotMatch?.nombreSupervisor?.trim() || extractCellValue(row.getCell(33).value).trim() || 'SIN SUPERVISOR'
        const nombreCompleto = dotMatch?.nombreCompleto || extractCellValue(row.getCell(34).value) || `${nombre} ${apellidos}`.trim()

        // Clasificación de la justificación Col K (evaluando Col 11 y fallback a otras marcas si viene vacía)
        const rawJustificado = (justificado || justificado3 || justificado7 || justificado11 || '').trim()
        const classK = classifyJustificacionColK(rawJustificado)
        const hasColKObs = classK.estado !== 'SIN OBSERVACIÓN'

        // 1. Detección Inteligente de Entrada Efectiva (Col 8 o Col 16)
        const cell8Val = row.getCell(8).value
        const effectiveEntry = entro || entro4 || ''
        const isEntryManual = (!!entro && tipo.toUpperCase().includes('M')) ||
                              (!entro && !!entro4 && tipo5.toUpperCase().includes('M')) ||
                              (typeof cell8Val === 'string' && cell8Val.trim().toUpperCase().endsWith('M'))

        // 2. Detección Inteligente de Salida Efectiva (Col 20 o Col 12)
        // La salida principal de jornada se registra en Col 20 (salio8). Si no está disponible, se usa Col 12 (salio).
        const cell20Val = row.getCell(20).value
        const effectiveExit = salio8 || salio || ''
        const isExitManual = (!!salio8 && jj.toUpperCase().includes('M')) ||
                             (!salio8 && !!salio && tipo2.toUpperCase().includes('M')) ||
                             jj.toUpperCase().includes('M') ||
                             (typeof cell20Val === 'string' && cell20Val.trim().toUpperCase().endsWith('M'))

        // Condición oficial corporativa de Jornada Abierta:
        // En la operación de asistencia (reloj control), la Columna U (Col 21) es el 'Tipo' de salida.
        // Si contiene la marca 'M', corresponde a una Salida Manual (Jornada regularizada manualmente por omisión biométrica).
        const isJJM = jj.trim().toUpperCase() === 'M'
        const esSalidaManual = isExitManual || isJJM

        // FÓRMULA OFICIAL (filtros de página de la TD "Cuenta de Grupo" en TD ZONA / TD ZONA-SUCURSAL del modelo Excel):
        //   Permiso = "Ninguno"  Y  JJ (Col U) = "M"  Y  Cargo. (dotación) = MERCADERISTA*
        // Las salidas manuales con causal administrativa registrada en Permiso (Sin Teléfono, Problema Aplicación GV,
        // Nuevo Ingreso, Problema Operacional, Problema de Conexión, etc.) son cierres JUSTIFICADOS y NO se cuentan
        // como Jornada Abierta. Contarlas inflaba los casos (~2x) y todos los KPI derivados.
        const permisoNorm = (permiso || 'Ninguno').trim().toLowerCase()
        const esJornadaAbiertaStrict = permisoNorm === 'ninguno' && isJJM
        const esJornadaAbierta = esJornadaAbiertaStrict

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
              ? `Ingreso normal a las ${cleanEntryTime || 'horario programado'}, pero omitió marcación biométrica de salida. La salida fue ingresada manualmente con marca 'M' a las ${cleanExitTime} (Permiso: ${permiso || 'Ninguno'}, JJ: M).`
              : `Omitió marcación biométrica de salida. Cierre registrado con marca manual 'M' (Permiso: ${permiso || 'Ninguno'}, JJ: M).`
          } else if (isEntryManual && !isExitManual) {
            diagnosticoDetallado = 'Jornada Abierta (Entrada Manual M)'
            justificacionAuditoria = `Ingreso registrado manualmente con marca 'M' a las ${cleanEntryTime} por falta de marcación biométrica en reloj control (Permiso: ${permiso || 'Ninguno'}).`
          } else if (isEntryManual && isExitManual) {
            diagnosticoDetallado = 'Jornada Abierta (E/S Manual M)'
            justificacionAuditoria = `Tanto la entrada (${cleanEntryTime}) como la salida (${cleanExitTime}) fueron registradas manualmente con marca 'M'. Sin registros biométricos directos (Permiso: ${permiso || 'Ninguno'}).`
          } else if (!cleanExitTime && cleanEntryTime) {
            diagnosticoDetallado = 'Entró sin Salida'
            justificacionAuditoria = `Registró ingreso a las ${cleanEntryTime}, pero no existe marcación de salida ni regularización manual.`
          } else if (!cleanEntryTime && cleanExitTime) {
            diagnosticoDetallado = 'Salió sin Entrada'
            justificacionAuditoria = `Registró salida a las ${cleanExitTime}, pero no existe marcación de entrada al turno.`
          } else if (!cleanEntryTime && !cleanExitTime) {
            diagnosticoDetallado = 'Sin Marcas (JJ=M)'
            justificacionAuditoria = `Turno programado sin ninguna marcación horaria en reloj control (Permiso: ${permiso || 'Ninguno'}, JJ: M).`
          } else {
            diagnosticoDetallado = 'Jornada Abierta'
            justificacionAuditoria = `Jornada clasificada como abierta bajo marca manual de salida (Permiso: ${permiso || 'Ninguno'}, JJ: M).`
          }
        }

        records.push({
          apellidos,
          nombre,
          identificador: rut.completo,
          grupo,
          fecha,
          esFeriado,
          permiso: permiso || 'Ninguno',
          turno,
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
          hnt,
          ht,
          cargo,
          revisar,
          selec1,
          cargoDot,
          zona,
          gestor,
          nombreCompleto,
          sucursal,
          sinDotacion,
          esJornadaAbierta,
          esJornadaAbiertaStrict,
          entradaEfectiva,
          salidaEfectiva,
          esEntradaManual: isEntryManual,
          esSalidaManual: isExitManual,
          marcaManualTipo,
          diagnosticoDetallado,
          justificacionAuditoria
        })
      }

      return records
    } finally {
      isProcessing.value = false
    }
  }

  // Helper para convertir índice numérico de columna (1-indexed) a letra de Excel (1 -> A, 27 -> AA)
  const getColLetter = (colNum: number): string => {
    let s = ''
    while (colNum > 0) {
      const mod = (colNum - 1) % 26
      s = String.fromCharCode(65 + mod) + s
      colNum = Math.floor((colNum - mod - 1) / 26)
    }
    return s
  }

  // GENERADOR DE TABLAS DINÁMICAS POR ZONA (TD ZONA)
  const generateTDZona = (
    asistenciaList: AsistenciaRecord[],
    options?: { selectedDates?: string[]; selectedZones?: string[] }
  ) => {
    // Extraer fechas únicas presentes ordenadas cronológicamente
    const dateSet = new Set<string>()
    asistenciaList.forEach(a => { if (a.fecha) dateSet.add(a.fecha) })
    let dates = Array.from(dateSet).sort((a, b) => {
      const [d1, m1, y1] = a.split('-').map(Number)
      const [d2, m2, y2] = b.split('-').map(Number)
      return new Date(y1, m1 - 1, d1).getTime() - new Date(y2, m2 - 1, d2).getTime()
    })
    if (options?.selectedDates && options.selectedDates.length > 0) {
      const allowedDates = new Set(options.selectedDates)
      dates = dates.filter(d => allowedDates.has(d))
    }

    const defaultZones = ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR']
    let activeZones = defaultZones
    if (options?.selectedZones && options.selectedZones.length > 0) {
      const allowed = new Set(options.selectedZones)
      activeZones = defaultZones.filter(z => allowed.has(z))
      options.selectedZones.forEach(z => {
        if (!activeZones.includes(z) && allowed.has(z)) activeZones.push(z)
      })
    }

    // 1. Tabla 1: Casos de Jornada Abierta (Permiso == 'Ninguno' && JJ == 'M')
    const table1Rows: any[] = activeZones.map(zona => {
      const datesCount: Record<string, number> = {}
      let totalZona = 0

      dates.forEach(d => {
        const count = asistenciaList.filter(a => a.zona === zona && a.fecha === d && a.esJornadaAbierta).length
        datesCount[d] = count
        totalZona += count
      })

      return { rowKey: zona, dates: datesCount, totalGeneral: totalZona }
    })

    const table1TotalsPerDate: Record<string, number> = {}
    let table1GrandTotal = 0
    dates.forEach(d => {
      const sum = table1Rows.reduce((acc, r) => acc + (r.dates[d] || 0), 0)
      table1TotalsPerDate[d] = sum
      table1GrandTotal += sum
    })

    const table1 = {
      title: 'Cuenta de Grupo (Casos Abiertos)',
      dates,
      rows: table1Rows,
      totalsPerDate: table1TotalsPerDate,
      grandTotal: table1GrandTotal
    }

    // 2. Tabla 2: Dotación Total / Registros de Turno
    const table2Rows: any[] = activeZones.map(zona => {
      const datesCount: Record<string, number> = {}
      let totalZona = 0

      dates.forEach(d => {
        const count = asistenciaList.filter(a => a.zona === zona && a.fecha === d).length
        datesCount[d] = count
        totalZona += count
      })

      return { rowKey: zona, dates: datesCount, totalGeneral: totalZona }
    })

    const table2TotalsPerDate: Record<string, number> = {}
    let table2GrandTotal = 0
    dates.forEach(d => {
      const sum = table2Rows.reduce((acc, r) => acc + (r.dates[d] || 0), 0)
      table2TotalsPerDate[d] = sum
      table2GrandTotal += sum
    })

    const table2 = {
      title: 'Cuenta de Grupo (Dotación Total)',
      dates,
      rows: table2Rows,
      totalsPerDate: table2TotalsPerDate,
      grandTotal: table2GrandTotal
    }

    // 3. Tabla 3: Tasa % de Incidencia = Tabla 1 / Tabla 2
    const table3Rows = activeZones.map((zona, idx) => {
      const t1R = table1Rows[idx]
      const t2R = table2Rows[idx]
      const datesPct: Record<string, number> = {}

      dates.forEach(d => {
        const n = t1R.dates[d] || 0
        const den = t2R.dates[d] || 0
        datesPct[d] = den > 0 ? n / den : 0
      })

      const totalGeneral = t2R.totalGeneral > 0 ? t1R.totalGeneral / t2R.totalGeneral : 0
      return { rowKey: zona, dates: datesPct, totalGeneral }
    })

    const table3TotalsPerDate: Record<string, number> = {}
    dates.forEach(d => {
      const n = table1TotalsPerDate[d] || 0
      const den = table2TotalsPerDate[d] || 0
      table3TotalsPerDate[d] = den > 0 ? n / den : 0
    })
    const table3GrandTotal = table2GrandTotal > 0 ? table1GrandTotal / table2GrandTotal : 0

    const table3 = {
      title: 'ZONA (Tasa de Incidencia %)',
      dates,
      rows: table3Rows,
      totalsPerDate: table3TotalsPerDate,
      grandTotal: table3GrandTotal
    }

    return { table1, table2, table3, dates }
  }

  // GENERADOR DE TABLAS DINÁMICAS POR ZONA Y SUCURSAL (TD ZONA-SUCURSAL)
  const generateTDZonaSucursal = (
    asistenciaList: AsistenciaRecord[],
    options?: {
      selectedDates?: string[]
      selectedZones?: string[]
      selectedSucursales?: string[]
      table1Zones?: string[]
      table1Sucursales?: string[]
      table2Zones?: string[]
      table2Sucursales?: string[]
    }
  ) => {
    const dateSet = new Set<string>()
    asistenciaList.forEach(a => { if (a.fecha) dateSet.add(a.fecha) })
    let dates = Array.from(dateSet).sort((a, b) => {
      const [d1, m1, y1] = a.split('-').map(Number)
      const [d2, m2, y2] = b.split('-').map(Number)
      return new Date(y1, m1 - 1, d1).getTime() - new Date(y2, m2 - 1, d2).getTime()
    })
    if (options?.selectedDates && options.selectedDates.length > 0) {
      const allowedDates = new Set(options.selectedDates)
      dates = dates.filter(d => allowedDates.has(d))
    }

    // Mapa base de sucursales oficiales por zona en orden corporativo
    const baseZoneSucursalesMap: Record<string, string[]> = {
      'CENTRO SUR': ['CHILLAN', 'CURICO', 'TALCA'],
      'NORTE': ['ANTOFAGASTA', 'ARICA', 'CALAMA', 'COPIAPO', 'IQUIQUE', 'LA SERENA', 'VIÑA DEL MAR'],
      'SANTIAGO': ['SANTIAGO'],
      'SUR': ['CASTRO', 'COYHAIQUE', 'LOS ÁNGELES', 'OSORNO', 'PUERTO MONTT', 'TEMUCO', 'VALDIVIA']
    }

    // Descubrimiento dinámico para garantizar que cualquier sucursal presente en el archivo se agregue sin pérdida de datos
    const dynamicMap: Record<string, string[]> = {}
    Object.entries(baseZoneSucursalesMap).forEach(([z, sucs]) => {
      dynamicMap[z] = [...sucs]
    })

    asistenciaList.forEach(a => {
      const z = (a.zona || '').trim().toUpperCase()
      const s = (a.sucursal || '').trim().toUpperCase()
      if (z && s) {
        if (!dynamicMap[z]) dynamicMap[z] = []
        const normS = normalizeSucursalName(s)
        const exists = dynamicMap[z].some(existing => normalizeSucursalName(existing) === normS)
        if (!exists) {
          dynamicMap[z].push(s)
        }
      }
    })

    const buildHierarchy = (
      onlyOpenShifts: boolean,
      customZones?: string[],
      customSucursales?: string[]
    ) => {
      const rows: any[] = []

      // 1. Zonas permitidas
      let effectiveZones = customZones && customZones.length > 0
        ? customZones
        : (options?.selectedZones && options.selectedZones.length > 0 ? options.selectedZones : Object.keys(dynamicMap))

      const canonicalOrder = ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR']
      effectiveZones = [...effectiveZones].sort((a, b) => {
        const idxA = canonicalOrder.indexOf(a)
        const idxB = canonicalOrder.indexOf(b)
        if (idxA !== -1 && idxB !== -1) return idxA - idxB
        if (idxA !== -1) return -1
        if (idxB !== -1) return 1
        return a.localeCompare(b, 'es')
      })

      // 2. Sucursales permitidas
      const allowedSucsList = customSucursales && customSucursales.length > 0
        ? customSucursales
        : (options?.selectedSucursales && options.selectedSucursales.length > 0 ? options.selectedSucursales : null)

      const allowedSucsNormSet = allowedSucsList
        ? new Set(allowedSucsList.map(s => normalizeSucursalName(s)))
        : null

      effectiveZones.forEach(zona => {
        const allSucsInZone = dynamicMap[zona] || []
        const visibleSucs = allowedSucsNormSet
          ? allSucsInZone.filter(s => allowedSucsNormSet.has(normalizeSucursalName(s)))
          : allSucsInZone

        // Si ninguna sucursal de esta zona coincide con el filtro, no mostrar la zona
        if (visibleSucs.length === 0) return

        const subtotalDates: Record<string, number> = {}
        let subtotalGeneral = 0

        visibleSucs.forEach(sucursal => {
          const normSuc = normalizeSucursalName(sucursal)
          const datesCount: Record<string, number> = {}
          let sucTotal = 0

          dates.forEach(d => {
            const count = asistenciaList.filter(a =>
              a.zona === zona &&
              normalizeSucursalName(a.sucursal) === normSuc &&
              a.fecha === d &&
              (onlyOpenShifts ? a.esJornadaAbierta : true)
            ).length

            datesCount[d] = count
            sucTotal += count
            subtotalDates[d] = (subtotalDates[d] || 0) + count
          })

          subtotalGeneral += sucTotal
          rows.push({
            zona,
            sucursal,
            isSubtotal: false,
            dates: datesCount,
            totalGeneral: sucTotal
          })
        })

        // Fila Subtotal por Zona
        rows.push({
          zona,
          sucursal: `Total ${zona}`,
          isSubtotal: true,
          dates: subtotalDates,
          totalGeneral: subtotalGeneral
        })
      })

      return rows
    }

    const table1Rows = buildHierarchy(true, options?.table1Zones, options?.table1Sucursales)
    const table2Rows = buildHierarchy(false, options?.table2Zones, options?.table2Sucursales)

    const table1Totals: Record<string, number> = {}
    let table1Grand = 0
    const table2Totals: Record<string, number> = {}
    let table2Grand = 0

    dates.forEach(d => {
      const s1 = table1Rows.filter(r => !r.isSubtotal).reduce((acc, curr) => acc + (curr.dates[d] || 0), 0)
      table1Totals[d] = s1
      table1Grand += s1

      const s2 = table2Rows.filter(r => !r.isSubtotal).reduce((acc, curr) => acc + (curr.dates[d] || 0), 0)
      table2Totals[d] = s2
      table2Grand += s2
    })

    const table3Rows: any[] = []
    table1Rows.forEach(r => {
      const r2 = table2Rows.find(item => item.zona === r.zona && item.sucursal === r.sucursal && item.isSubtotal === r.isSubtotal)
      const datesPct: Record<string, number> = {}

      dates.forEach(d => {
        const n = r.dates[d] || 0
        const den = r2 ? (r2.dates[d] || 0) : 0
        datesPct[d] = den > 0 ? n / den : 0
      })

      const totalPct = (r2 && r2.totalGeneral > 0) ? r.totalGeneral / r2.totalGeneral : 0

      table3Rows.push({
        zona: r.zona,
        sucursal: r.sucursal,
        isSubtotal: r.isSubtotal,
        dates: datesPct,
        totalGeneral: totalPct
      })
    })

    const table3Totals: Record<string, number> = {}
    dates.forEach(d => {
      const n = table1Totals[d] || 0
      const den = table2Totals[d] || 0
      table3Totals[d] = den > 0 ? n / den : 0
    })
    const table3Grand = table2Grand > 0 ? table1Grand / table2Grand : 0

    return {
      table1Rows,
      table1Totals,
      table1Grand,
      table2Rows,
      table2Totals,
      table2Grand,
      table3Rows,
      table3Totals,
      table3Grand,
      dates
    }
  }

  // EXPORTADOR DEL LIBRO EXCEL DE ALTA FIDELIDAD (DASHBOARD EJECUTIVO + 7 HOJAS OPERACIONALES)
  const exportWorkbook = async (
    dotacionList: DotacionCleanRecord[],
    asistenciaList: AsistenciaRecord[],
    fileName = 'REPORTE_JA_SEMANA_CONSOLIDADO.xlsx',
    options?: {
      selectedDates?: string[]
      selectedZones?: string[]
      selectedSucursales?: string[]
      table1Zones?: string[]
      table1Sucursales?: string[]
      table2Zones?: string[]
      table2Sucursales?: string[]
    }
  ) => {
    isExporting.value = true

    try {
      const workbook = new ExcelJS.Workbook()
      workbook.creator = 'SmartReport Enterprise'
      workbook.created = new Date()

      const normSelectedSucs = options?.selectedSucursales && options.selectedSucursales.length > 0
        ? new Set(options.selectedSucursales.map(s => normalizeSucursalName(s)))
        : null

      // Filtrar listas de acuerdo a los filtros activos de fechas, zonas y sucursales
      const filteredAsistenciaList = asistenciaList.filter(a => {
        const matchDate = !options?.selectedDates || options.selectedDates.length === 0 || options.selectedDates.includes(a.fecha)
        const matchZone = !options?.selectedZones || options.selectedZones.length === 0 || options.selectedZones.includes(a.zona)
        const matchSuc = !normSelectedSucs || normSelectedSucs.has(normalizeSucursalName(a.sucursal))
        return matchDate && matchZone && matchSuc
      })

      const filteredDotacionList = dotacionList.filter(d => {
        const matchZone = !options?.selectedZones || options.selectedZones.length === 0 || options.selectedZones.includes(d.zona)
        const matchSuc = !normSelectedSucs || normSelectedSucs.has(normalizeSucursalName(d.sucursal))
        return matchZone && matchSuc
      })

      // Cálculos analíticos para poblar el libro con los datos filtrados
      const tdZonaResult = generateTDZona(filteredAsistenciaList, options)
      const tdZSResult = generateTDZonaSucursal(filteredAsistenciaList, options)
      const dates = tdZonaResult.dates
      const supervisores = computeSupervisoresAnalytics(filteredAsistenciaList, filteredDotacionList)
      const localesCriticos = computeLocalesCriticosAnalytics(filteredAsistenciaList, filteredDotacionList)
      const reincidentes = computeReincidentesAnalytics(filteredAsistenciaList)
      const insights = computeExecutiveInsights(filteredAsistenciaList, filteredDotacionList)

      const totalCasosNac = tdZonaResult.table1.grandTotal || 0
      const totalTurnosNac = tdZonaResult.table2.grandTotal || 1
      const tasaNacional = totalCasosNac / totalTurnosNac

      // Estilos reutilizables
      const thinBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      }

      const headerFill = (argb: string): ExcelJS.Fill => ({
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb }
      })

      // ==========================================
      // HOJA 1: DASHBOARD EJECUTIVO
      // ==========================================
      const wsDash = workbook.addWorksheet('DASHBOARD EJECUTIVO', {
        views: [{ showGridLines: true }]
      })

      wsDash.getColumn(1).width = 4   // Margen
      wsDash.getColumn(2).width = 8   // B
      wsDash.getColumn(3).width = 24  // C
      wsDash.getColumn(4).width = 16  // D
      wsDash.getColumn(5).width = 16  // E
      wsDash.getColumn(6).width = 16  // F
      wsDash.getColumn(7).width = 16  // G
      wsDash.getColumn(8).width = 16  // H
      wsDash.getColumn(9).width = 18  // I
      wsDash.getColumn(10).width = 20 // J
      wsDash.getColumn(11).width = 24 // K

      // Banner Principal (Filas 2 y 3)
      wsDash.mergeCells('B2:K2')
      const bannerTitle = wsDash.getCell('B2')
      bannerTitle.value = ' SMARTREPORT ENTERPRISE — DASHBOARD EJECUTIVO'
      bannerTitle.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } }
      bannerTitle.fill = headerFill('FF1E1E38')
      bannerTitle.alignment = { vertical: 'middle' }
      wsDash.getRow(2).height = 30

      wsDash.mergeCells('B3:K3')
      const bannerSub = wsDash.getCell('B3')
      const dateRangeStr = dates.length > 0 ? `${dates[0]} al ${dates[dates.length - 1]}` : 'Período Operacional'
      bannerSub.value = ` Auditoría y Gestión de Control de Asistencia | Semana Evaluada: ${dateRangeStr} | Generado: ${new Date().toLocaleDateString('es-CL')}`
      bannerSub.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FFCBD5E1' } }
      bannerSub.fill = headerFill('FF2D3748')
      bannerSub.alignment = { vertical: 'middle' }
      wsDash.getRow(3).height = 20

      wsDash.getRow(4).height = 12

      // Tarjetas de Indicadores Ejecutivos (Filas 5 a 7)
      const renderKpiCard = (
        startCol: number,
        title: string,
        val: string | number,
        sub: string,
        titleBg: string,
        valColor: string
      ) => {
        const c1 = startCol
        const c2 = startCol + 1

        wsDash.mergeCells(5, c1, 5, c2)
        const tCell = wsDash.getCell(5, c1)
        tCell.value = title
        tCell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FFFFFFFF' } }
        tCell.fill = headerFill(titleBg)
        tCell.alignment = { horizontal: 'center', vertical: 'middle' }

        wsDash.mergeCells(6, c1, 6, c2)
        const vCell = wsDash.getCell(6, c1)
        vCell.value = val
        vCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: valColor } }
        vCell.fill = headerFill('FFFFFFFF')
        vCell.alignment = { horizontal: 'center', vertical: 'middle' }

        wsDash.mergeCells(7, c1, 7, c2)
        const sCell = wsDash.getCell(7, c1)
        sCell.value = sub
        sCell.font = { name: 'Calibri', size: 8, color: { argb: 'FF64748B' } }
        sCell.fill = headerFill('FFF8FAFC')
        sCell.alignment = { horizontal: 'center', vertical: 'middle' }

        for (let r = 5; r <= 7; r++) {
          for (let c = c1; c <= c2; c++) {
            wsDash.getCell(r, c).border = thinBorder
          }
        }
      }

      wsDash.getRow(5).height = 20
      wsDash.getRow(6).height = 30
      wsDash.getRow(7).height = 20

      // Card 1: Día Crítico (Cols B:C = 2:3)
      renderKpiCard(2, 'DÍA MÁS CRÍTICO', insights.diaCritico.dia || '-', `${insights.diaCritico.casos} casos (${insights.diaCritico.pct}% del total)`, 'FFB91C1C', 'FFDC2626')

      // Card 2: Top Sucursal (Cols D:E = 4:5)
      renderKpiCard(4, 'TOP SUCURSAL CRÍTICA', insights.sucursalCritica.sucursal || '-', `${insights.sucursalCritica.casos} casos | ${insights.sucursalCritica.zona}`, 'FFC2410C', 'FFEA580C')

      // Card 3: Top Supervisor (Cols F:G = 6:7)
      const topSupName = insights.supervisorCritico.supervisor ? (insights.supervisorCritico.supervisor.split(' ')[0] + ' ' + (insights.supervisorCritico.supervisor.split(' ')[1] || '')) : '-'
      renderKpiCard(6, 'SUPERVISOR CON MAYOR CASUÍSTICA', topSupName, `${insights.supervisorCritico.casos} casos (${insights.supervisorCritico.tasa}% del total)`, 'FF4338CA', 'FF4F46E5')

      // Card 4: Tasa de Reincidencia (Cols H:I = 8:9)
      renderKpiCard(8, 'TASA REINCIDENCIA (≥2 FALLAS)', `${insights.tasaReincidencia.pctCasos}%`, `${insights.tasaReincidencia.colaboradoresReincidentes} colaboradores reincidentes`, 'FF7E22CE', 'FF9333EA')

      // Card 5: Meta Global (Cols J:K = 10:11)
      renderKpiCard(10, 'TASA NACIONAL VS META 1.0%', `${(tasaNacional * 100).toFixed(2)}%`, `${totalCasosNac} casos en ${totalTurnosNac.toLocaleString('es-CL')} turnos`, 'FF0F4C5C', tasaNacional > 0.01 ? 'FFDC2626' : 'FF16A34A')

      wsDash.getRow(8).height = 14

      // Sección 1: Resumen Zonal
      let dashR = 9
      wsDash.mergeCells(dashR, 2, dashR, 8)
      const sec1Cell = wsDash.getCell(dashR, 2)
      sec1Cell.value = '1. BALANCE NACIONAL POR ZONA'
      sec1Cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1B4D2E' } }
      dashR++

      const zonHeaders = ['ZONA', 'DOTACIÓN (CONTRATOS)', 'TURNOS EVALUADOS', 'CASOS JORNADA ABIERTA', 'TASA INCIDENCIA %', 'ESTADO META (<1.0%)', 'CONTRIBUCIÓN %']
      const zonHeaderRow = wsDash.getRow(dashR)
      zonHeaderRow.height = 24
      zonHeaders.forEach((h, idx) => {
        const c = zonHeaderRow.getCell(idx + 2)
        c.value = h
        c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }
        c.fill = headerFill('FF1B4D2E')
        c.alignment = { horizontal: 'center', vertical: 'middle' }
        c.border = thinBorder
      })
      dashR++

      const zonasList = ['NORTE', 'SANTIAGO', 'CENTRO SUR', 'SUR']
      zonasList.forEach(zn => {
        const row = wsDash.getRow(dashR)
        row.height = 20

        const rowCasos = tdZonaResult.table1.rows.find(r => r.rowKey === zn)?.totalGeneral || 0
        const rowTurnos = tdZonaResult.table2.rows.find(r => r.rowKey === zn)?.totalGeneral || 0
        const rowTasa = rowTurnos > 0 ? rowCasos / rowTurnos : 0
        const dotZona = dotacionList.filter(d => (d.zona || '').toUpperCase() === zn).length || (rowTurnos > 0 ? Math.round(rowTurnos / 6) : 0)
        const pctAporte = totalCasosNac > 0 ? (rowCasos / totalCasosNac) : 0

        row.getCell(2).value = zn
        row.getCell(2).font = { bold: true }
        row.getCell(2).alignment = { horizontal: 'left', indent: 1 }

        row.getCell(3).value = dotZona
        row.getCell(3).alignment = { horizontal: 'center' }
        row.getCell(3).numFmt = '#,##0'

        row.getCell(4).value = rowTurnos
        row.getCell(4).alignment = { horizontal: 'center' }
        row.getCell(4).numFmt = '#,##0'

        row.getCell(5).value = rowCasos
        row.getCell(5).alignment = { horizontal: 'center' }
        row.getCell(5).font = { bold: true }

        row.getCell(6).value = rowTasa
        row.getCell(6).alignment = { horizontal: 'center' }
        row.getCell(6).font = { bold: true }
        row.getCell(6).numFmt = '0.0%'

        const statusCell = row.getCell(7)
        if (rowTasa < 0.01) {
          statusCell.value = '🟢 CUMPLE (<1.0%)'
          statusCell.font = { bold: true, color: { argb: 'FF065F46' } }
          statusCell.fill = headerFill('FFD1FAE5')
        } else if (rowTasa <= 0.025) {
          statusCell.value = '🟡 ALERTA (1.0-2.5%)'
          statusCell.font = { bold: true, color: { argb: 'FF92400E' } }
          statusCell.fill = headerFill('FFFEF3C7')
        } else {
          statusCell.value = '🔴 CRÍTICO (>2.5%)'
          statusCell.font = { bold: true, color: { argb: 'FF991B1B' } }
          statusCell.fill = headerFill('FFFEE2E2')
        }
        statusCell.alignment = { horizontal: 'center' }

        row.getCell(8).value = pctAporte
        row.getCell(8).alignment = { horizontal: 'center' }
        row.getCell(8).numFmt = '0.0%'

        for (let c = 2; c <= 8; c++) row.getCell(c).border = thinBorder
        dashR++
      })

      // Fila Total Nacional Zonal
      const totZonRow = wsDash.getRow(dashR)
      totZonRow.height = 22
      totZonRow.getCell(2).value = 'TOTAL NACIONAL'
      totZonRow.getCell(2).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(2).fill = headerFill('FF143D24')

      totZonRow.getCell(3).value = dotacionList.length
      totZonRow.getCell(3).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(3).fill = headerFill('FF143D24')
      totZonRow.getCell(3).alignment = { horizontal: 'center' }
      totZonRow.getCell(3).numFmt = '#,##0'

      totZonRow.getCell(4).value = totalTurnosNac
      totZonRow.getCell(4).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(4).fill = headerFill('FF143D24')
      totZonRow.getCell(4).alignment = { horizontal: 'center' }
      totZonRow.getCell(4).numFmt = '#,##0'

      totZonRow.getCell(5).value = totalCasosNac
      totZonRow.getCell(5).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(5).fill = headerFill('FF143D24')
      totZonRow.getCell(5).alignment = { horizontal: 'center' }

      totZonRow.getCell(6).value = tasaNacional
      totZonRow.getCell(6).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(6).fill = headerFill('FF143D24')
      totZonRow.getCell(6).alignment = { horizontal: 'center' }
      totZonRow.getCell(6).numFmt = '0.0%'

      totZonRow.getCell(7).value = tasaNacional < 0.01 ? '🟢 CUMPLE GLOBAL' : (tasaNacional <= 0.025 ? '🟡 ALERTA GLOBAL' : '🔴 CRÍTICO GLOBAL')
      totZonRow.getCell(7).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(7).fill = headerFill('FF143D24')
      totZonRow.getCell(7).alignment = { horizontal: 'center' }

      totZonRow.getCell(8).value = 1.0
      totZonRow.getCell(8).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      totZonRow.getCell(8).fill = headerFill('FF143D24')
      totZonRow.getCell(8).alignment = { horizontal: 'center' }
      totZonRow.getCell(8).numFmt = '0.0%'

      for (let c = 2; c <= 8; c++) totZonRow.getCell(c).border = thinBorder
      dashR += 3

      // Sección 2: Ranking de Supervisores
      wsDash.mergeCells(dashR, 2, dashR, 9)
      const sec2Cell = wsDash.getCell(dashR, 2)
      sec2Cell.value = '2. GESTIÓN Y RANKING DE SUPERVISORES (SEMAFORIZACIÓN FRENTE A META <1.0%)'
      sec2Cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E1E38' } }
      dashR++

      const supHeaders = ['RANK', 'SUPERVISOR / GESTOR', 'ZONA', 'DOTACIÓN', 'TURNOS EVALUADOS', 'CASOS JA', 'TASA INCIDENCIA %', 'SEMÁFORO META']
      const supHeaderRow = wsDash.getRow(dashR)
      supHeaderRow.height = 24
      supHeaders.forEach((h, idx) => {
        const c = supHeaderRow.getCell(idx + 2)
        c.value = h
        c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }
        c.fill = headerFill('FF1E1E38')
        c.alignment = { horizontal: 'center', vertical: 'middle' }
        c.border = thinBorder
      })
      dashR++

      supervisores.forEach((s, idx) => {
        const row = wsDash.getRow(dashR)
        row.height = 19

        row.getCell(2).value = idx + 1
        row.getCell(2).alignment = { horizontal: 'center' }

        row.getCell(3).value = s.supervisor
        row.getCell(3).font = { bold: s.casosJA > 0 }
        row.getCell(3).alignment = { horizontal: 'left', indent: 1 }

        row.getCell(4).value = s.zona
        row.getCell(4).alignment = { horizontal: 'center' }

        row.getCell(5).value = s.dotacion
        row.getCell(5).alignment = { horizontal: 'center' }

        row.getCell(6).value = s.marcas
        row.getCell(6).alignment = { horizontal: 'center' }

        row.getCell(7).value = s.casosJA
        row.getCell(7).alignment = { horizontal: 'center' }
        row.getCell(7).font = { bold: true, color: s.casosJA > 0 ? { argb: 'FFDC2626' } : undefined }

        row.getCell(8).value = s.tasaIncidencia
        row.getCell(8).alignment = { horizontal: 'center' }
        row.getCell(8).numFmt = '0.00%'
        row.getCell(8).font = { bold: true }

        const semCell = row.getCell(9)
        if (s.semaforo === 'red') {
          semCell.value = '🔴 Crítico (>2.5%)'
          semCell.font = { bold: true, color: { argb: 'FF991B1B' } }
          semCell.fill = headerFill('FFFEE2E2')
        } else if (s.semaforo === 'yellow') {
          semCell.value = '🟡 Alerta (1.0-2.5%)'
          semCell.font = { bold: true, color: { argb: 'FF92400E' } }
          semCell.fill = headerFill('FFFEF3C7')
        } else {
          semCell.value = '🟢 Cumple (<1.0%)'
          semCell.font = { bold: true, color: { argb: 'FF065F46' } }
          semCell.fill = headerFill('FFD1FAE5')
        }
        semCell.alignment = { horizontal: 'center' }

        for (let c = 2; c <= 9; c++) row.getCell(c).border = thinBorder
        dashR++
      })
      dashR += 2

      // Sección 3: Top Locales Críticos - Pareto 80/20
      wsDash.mergeCells(dashR, 2, dashR, 12)
      const sec3Cell = wsDash.getCell(dashR, 2)
      sec3Cell.value = '3. TOP LOCALES CRÍTICOS — ANÁLISIS DE PARETO 80/20'
      sec3Cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFB45309' } }
      dashR++

      const locHeaders = ['RANK', 'SUCURSAL', 'ZONA', 'GESTOR / SUPERVISOR A CARGO', 'DOTACIÓN', 'TURNOS', 'CASOS JA', 'TASA LOCAL %', '% APORTE PAÍS', '% ACUMULADO (PARETO)', 'CLASIFICACIÓN']
      const locHeaderRow = wsDash.getRow(dashR)
      locHeaderRow.height = 24
      locHeaders.forEach((h, idx) => {
        const c = locHeaderRow.getCell(idx + 2)
        c.value = h
        c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }
        c.fill = headerFill('FF78350F')
        c.alignment = { horizontal: 'center', vertical: 'middle' }
        c.border = thinBorder
      })
      dashR++

      localesCriticos.filter(l => l.casosJA > 0 || l.ranking <= 15).forEach(l => {
        const row = wsDash.getRow(dashR)
        row.height = 19

        row.getCell(2).value = `#${l.ranking}`
        row.getCell(2).alignment = { horizontal: 'center' }

        row.getCell(3).value = l.sucursal
        row.getCell(3).font = { bold: l.casosJA > 0 }
        row.getCell(3).alignment = { horizontal: 'left', indent: 1 }

        row.getCell(4).value = l.zona
        row.getCell(4).alignment = { horizontal: 'center' }

        row.getCell(5).value = l.supervisoresResumen || l.supervisorPrincipal
        row.getCell(5).alignment = { horizontal: 'left', indent: 1 }

        row.getCell(6).value = l.dotacion
        row.getCell(6).alignment = { horizontal: 'center' }

        row.getCell(7).value = l.marcas
        row.getCell(7).alignment = { horizontal: 'center' }

        row.getCell(8).value = l.casosJA
        row.getCell(8).alignment = { horizontal: 'center' }
        row.getCell(8).font = { bold: true }

        row.getCell(9).value = l.tasaIncidencia
        row.getCell(9).alignment = { horizontal: 'center' }
        row.getCell(9).numFmt = '0.00%'

        row.getCell(10).value = l.pctAporte / 100
        row.getCell(10).alignment = { horizontal: 'center' }
        row.getCell(10).numFmt = '0.0%'

        row.getCell(11).value = l.pctAcumulado / 100
        row.getCell(11).alignment = { horizontal: 'center' }
        row.getCell(11).numFmt = '0.0%'

        const clasCell = row.getCell(12)
        if (l.casosJA === 0) {
          clasCell.value = 'Sin Incidencias'
          clasCell.font = { color: { argb: 'FF94A3B8' } }
        } else if (l.pctAcumulado <= 80) {
          clasCell.value = '🔴 Foco Crítico (Pareto 80%)'
          clasCell.font = { bold: true, color: { argb: 'FF991B1B' } }
          clasCell.fill = headerFill('FFFEE2E2')
        } else {
          clasCell.value = '🟡 Disperso'
          clasCell.font = { color: { argb: 'FF92400E' } }
          clasCell.fill = headerFill('FFFEF3C7')
        }
        clasCell.alignment = { horizontal: 'center' }

        for (let c = 2; c <= 12; c++) row.getCell(c).border = thinBorder
        dashR++
      })
      dashR += 2

      // Sección 4: Colaboradores Reincidentes
      wsDash.mergeCells(dashR, 2, dashR, 11)
      const sec4Cell = wsDash.getCell(dashR, 2)
      sec4Cell.value = '4. AUDITORÍA DE COLABORADORES REINCIDENTES (≥ 2 OMISIONES)'
      sec4Cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF7E22CE' } }
      dashR++

      const reiHeaders = ['RUT', 'COLABORADOR', 'CARGO', 'SUCURSAL', 'GESTOR', 'ZONA', 'OMISIONES', 'DIAGNÓSTICO PRINCIPAL', 'CRITERIO AMONESTACIÓN (COL K)', 'NIVEL CRITICIDAD']
      const reiHeaderRow = wsDash.getRow(dashR)
      reiHeaderRow.height = 24
      reiHeaders.forEach((h, idx) => {
        const c = reiHeaderRow.getCell(idx + 2)
        c.value = h
        c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } }
        c.fill = headerFill('FF581C87')
        c.alignment = { horizontal: 'center', vertical: 'middle' }
        c.border = thinBorder
      })
      dashR++

      const topReincidentes = reincidentes.filter(r => r.omisionesCount >= 2)
      if (topReincidentes.length === 0) {
        const row = wsDash.getRow(dashR)
        row.getCell(2).value = 'No se registran colaboradores con omisiones reiteradas en el período evaluado.'
        wsDash.mergeCells(dashR, 2, dashR, 11)
        row.getCell(2).font = { italic: true, color: { argb: 'FF64748B' } }
        dashR++
      } else {
        topReincidentes.forEach(r => {
          const row = wsDash.getRow(dashR)
          row.height = 19

          row.getCell(2).value = r.identificador
          row.getCell(2).alignment = { horizontal: 'center' }

          row.getCell(3).value = r.nombreCompleto
          row.getCell(3).font = { bold: true }
          row.getCell(3).alignment = { horizontal: 'left', indent: 1 }

          row.getCell(4).value = r.cargo
          row.getCell(4).alignment = { horizontal: 'left', indent: 1 }

          row.getCell(5).value = r.sucursal
          row.getCell(5).alignment = { horizontal: 'center' }

          row.getCell(6).value = r.gestor
          row.getCell(6).alignment = { horizontal: 'left', indent: 1 }

          row.getCell(7).value = r.zona
          row.getCell(7).alignment = { horizontal: 'center' }

          row.getCell(8).value = r.omisionesCount
          row.getCell(8).alignment = { horizontal: 'center' }
          row.getCell(8).font = { bold: true, color: { argb: 'FFDC2626' } }

          row.getCell(9).value = r.diagnosticoPrincipal
          row.getCell(9).alignment = { horizontal: 'left', indent: 1 }

          const amonCell = row.getCell(10)
          amonCell.value = (r.estadoAmonestacion === 'SIN OBSERVACIÓN' || !r.estadoAmonestacion) ? '' : r.estadoAmonestacion
          amonCell.alignment = { horizontal: 'center' }
          if (r.estadoAmonestacion === 'SÍ AMONESTAR') {
            amonCell.font = { name: 'Calibri', bold: true, color: { argb: 'FF991B1B' } }
            amonCell.fill = headerFill('FFFEE2E2')
          } else if (r.estadoAmonestacion === 'NO AMONESTAR') {
            amonCell.font = { name: 'Calibri', bold: true, color: { argb: 'FF065F46' } }
            amonCell.fill = headerFill('FFD1FAE5')
          } else {
            amonCell.font = { name: 'Calibri', color: { argb: 'FF6B7280' } }
          }

          const nivCell = row.getCell(11)
          nivCell.value = r.nivelReincidencia === 'CRÍTICO' ? '🔴 CRÍTICO (≥3)' : '🟡 REINCIDENTE (2)'
          nivCell.font = { bold: true, color: { argb: r.nivelReincidencia === 'CRÍTICO' ? 'FF991B1B' : 'FF92400E' } }
          nivCell.fill = headerFill(r.nivelReincidencia === 'CRÍTICO' ? 'FFFEE2E2' : 'FFFEF3C7')
          nivCell.alignment = { horizontal: 'center' }

          for (let c = 2; c <= 11; c++) row.getCell(c).border = thinBorder
          dashR++
        })
      }

      // ==========================================
      // HOJA 2: dot (13 columnas + tabla maestra)
      // ==========================================
      const wsDot = workbook.addWorksheet('dot', { views: [{ showGridLines: true }] })
      const dotHeaders = [
        'Rut', 'DV', 'Rut', 'nombre completo', 'Inicio Contrato',
        'Fin Estimado', 'Fin Contrato', 'Denominación del motivo de medida',
        'Nombre Supervisor', 'SUCURSAL', 'Descripción', 'ZONA', 'OBS'
      ]

      const dotHeaderRow = wsDot.getRow(1)
      dotHeaderRow.height = 24
      dotHeaders.forEach((h, idx) => {
        const cell = dotHeaderRow.getCell(idx + 1)
        cell.value = h
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF000000' } }
        cell.fill = headerFill('FFE2E8F0')
        cell.border = thinBorder
      })

      // Tabla de referencia Q y R en dot
      wsDot.getCell('Q1').value = 'SUCURSAL'
      wsDot.getCell('Q1').font = { bold: true }
      wsDot.getCell('Q1').fill = headerFill('FFCBD5E1')
      wsDot.getCell('R1').value = 'ZONA'
      wsDot.getCell('R1').font = { bold: true }
      wsDot.getCell('R1').fill = headerFill('FFCBD5E1')

      let qRow = 2
      Object.entries(SUCURSAL_ZONA_MAP).forEach(([suc, zn]) => {
        wsDot.getCell(`Q${qRow}`).value = suc
        wsDot.getCell(`R${qRow}`).value = zn
        qRow++
      })

      filteredDotacionList.forEach((item, rIdx) => {
        const rowNum = rIdx + 2
        const row = wsDot.getRow(rowNum)
        row.height = 18
        row.values = [
          item.rutSinDv,
          item.dv,
          item.rutCompleto,
          item.nombreCompleto,
          item.inicioContrato,
          item.finEstimado,
          item.finContrato,
          item.denominacionCargo,
          item.nombreSupervisor,
          item.sucursal,
          item.descripcionCargo,
          {
            formula: `IFERROR(VLOOKUP(TRIM(J${rowNum}),'dot'!$Q:$R,2,FALSE),"${escapeExcel(item.zona)}")`,
            result: item.zona
          },
          item.obs || ''
        ]

        for (let c = 1; c <= 13; c++) {
          const cell = row.getCell(c)
          cell.border = thinBorder
          cell.font = { name: 'Calibri', size: 9.5 }
          if ([1, 2, 3, 5, 6, 7, 10, 12].includes(c)) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' }
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }
          }
        }
      })

      dotHeaders.forEach((h, idx) => {
        wsDot.getColumn(idx + 1).width = Math.max(h.length + 4, 14)
      })
      wsDot.getColumn(17).width = 18
      wsDot.getColumn(18).width = 16

      // ==========================================
      // HOJA 3: JA (35 columnas con formato teal)
      // ==========================================
      const wsJa = workbook.addWorksheet('JA', { views: [{ showGridLines: true }] })

      wsJa.getCell('F1').value = 'Problema Aplicación GV'
      wsJa.getCell('F1').font = { bold: true, size: 9, color: { argb: 'FFFFFFFF' } }
      wsJa.getCell('F1').fill = headerFill('FF0F4C5C')

      const jaHeaders = [
        'Apellidos', 'Nombre', 'Identificador', 'Grupo', 'Fecha',
        'Permiso', 'Turno', 'Entró', 'Tipo', 'Atraso', 'Justificado',
        'Salió', 'Tipo', 'Adelanto', 'Justificado', 'Entró', 'Tipo',
        'Atraso', 'Justificado', 'Salió', 'JJ', 'Adelanto', 'Justificado',
        'HEA', 'HEC', 'HNT', 'HT', 'Cargo',
        'REVISAR', 'Selec 1', 'Cargo.', 'ZONA', 'GESTOR', 'NOMBRE COMPLETO', 'SUCURSAL'
      ]

      const jaHeaderRow = wsJa.getRow(2)
      jaHeaderRow.height = 24
      jaHeaders.forEach((h, idx) => {
        const cell = jaHeaderRow.getCell(idx + 1)
        cell.value = h
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = headerFill('FF0F4C5C')
        cell.border = thinBorder
      })

      filteredAsistenciaList.forEach((item, rIdx) => {
        const rowNum = rIdx + 3
        const row = wsJa.getRow(rowNum)
        row.height = 18
        row.values = [
          item.apellidos,
          item.nombre,
          item.identificador,
          item.grupo,
          item.fecha,
          item.permiso,
          item.turno,
          item.entro,
          item.tipo,
          item.atraso,
          item.justificado,
          item.salio,
          item.tipo2,
          item.adelanto,
          item.justificado3,
          item.entro4,
          item.tipo5,
          item.atraso6,
          item.justificado7,
          item.salio8,
          item.jj,
          item.adelanto10,
          item.justificado11,
          item.hea,
          item.hec,
          item.hnt,
          item.ht,
          item.cargo,
          { formula: `IF(H${rowNum}=R${rowNum},"NO MARCA","REVISAR")`, result: item.revisar },
          { formula: `IF(P${rowNum}="",1,0)`, result: item.selec1 },
          {
            formula: `IFERROR(VLOOKUP(TRIM(C${rowNum}),'dot'!$C:$K,9,FALSE),"${escapeExcel(item.cargoDot)}")`,
            result: item.cargoDot
          },
          {
            formula: `IFERROR(VLOOKUP(TRIM(C${rowNum}),'dot'!$C:$L,10,FALSE),"${escapeExcel(item.zona)}")`,
            result: item.zona
          },
          {
            formula: `IFERROR(VLOOKUP(TRIM(C${rowNum}),'dot'!$C:$I,7,FALSE),"${escapeExcel(item.gestor)}")`,
            result: item.gestor
          },
          {
            formula: `IFERROR(VLOOKUP(TRIM(C${rowNum}),'dot'!$C:$D,2,FALSE),"${escapeExcel(item.nombreCompleto)}")`,
            result: item.nombreCompleto
          },
          {
            formula: `IFERROR(VLOOKUP(TRIM(C${rowNum}),'dot'!$C:$J,8,FALSE),"${escapeExcel(item.sucursal)}")`,
            result: item.sucursal
          }
        ]

        for (let c = 1; c <= 35; c++) {
          const cell = row.getCell(c)
          cell.border = thinBorder
          cell.font = { name: 'Calibri', size: 9.5 }
          if ([3, 5, 6, 8, 12, 16, 20, 21, 29, 30, 32, 35].includes(c)) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' }
          }
        }
      })

      // Anchos de columna dedicados para la hoja JA
      const jaColWidths: Record<number, number> = {
        1: 22, // Apellidos
        2: 20, // Nombre
        3: 16, // Identificador
        4: 38, // Grupo
        5: 14, // Fecha
        6: 18, // Permiso
        7: 24, // Turno
        8: 12, // Entró
        9: 10, // Tipo
        10: 12, // Atraso
        11: 14, // Justificado
        12: 12, // Salió
        13: 10, // Tipo2
        14: 12, // Adelanto
        15: 14, // Justificado3
        16: 12, // Entró4
        17: 10, // Tipo5
        18: 12, // Atraso6
        19: 14, // Justificado7
        20: 12, // Salió8
        21: 8,  // JJ
        22: 12, // Adelanto10
        23: 14, // Justificado11
        24: 12, // HEA
        25: 12, // HEC
        26: 10, // HNT
        27: 10, // HT
        28: 24, // Cargo
        29: 14, // REVISAR
        30: 10, // Selec 1
        31: 26, // Cargo.
        32: 16, // ZONA
        33: 28, // GESTOR
        34: 32, // NOMBRE COMPLETO
        35: 18  // SUCURSAL
      }
      for (let c = 1; c <= 35; c++) {
        wsJa.getColumn(c).width = jaColWidths[c] || 14
      }

      // ==========================================
      // HOJA 4: TD ZONA
      // ==========================================
      const wsTdZona = workbook.addWorksheet('TD ZONA', { views: [{ showGridLines: true }] })

      // Banner Superior TD ZONA con columnas dinámicas
      const lastTdZCol = Math.max(dates.length + 2, 4)
      const lastTdZColLetter = getColLetter(lastTdZCol)
      wsTdZona.mergeCells(`A1:${lastTdZColLetter}1`)
      const tdZTitle = wsTdZona.getCell('A1')
      tdZTitle.value = ' INFORME DINÁMICO: TASA DE DESVIACIÓN POR ZONA (TD ZONA)'
      tdZTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } }
      tdZTitle.fill = headerFill('FF1B4D2E')
      tdZTitle.alignment = { vertical: 'middle' }
      wsTdZona.getRow(1).height = 26

      // Mini tarjetas de resumen superior (Filas 2 y 3)
      wsTdZona.getCell('A2').value = 'TOTAL CASOS JA'
      wsTdZona.getCell('A2').font = { size: 8.5, bold: true, color: { argb: 'FF475569' } }
      wsTdZona.getCell('A2').fill = headerFill('FFF1F5F9')
      wsTdZona.getCell('A2').alignment = { horizontal: 'center' }
      wsTdZona.getCell('A2').border = thinBorder

      wsTdZona.getCell('A3').value = tdZonaResult.table1.grandTotal
      wsTdZona.getCell('A3').font = { size: 14, bold: true, color: { argb: 'FFDC2626' } }
      wsTdZona.getCell('A3').alignment = { horizontal: 'center' }
      wsTdZona.getCell('A3').border = thinBorder

      wsTdZona.getCell('B2').value = 'TURNOS EVALUADOS'
      wsTdZona.getCell('B2').font = { size: 8.5, bold: true, color: { argb: 'FF475569' } }
      wsTdZona.getCell('B2').fill = headerFill('FFF1F5F9')
      wsTdZona.getCell('B2').alignment = { horizontal: 'center' }
      wsTdZona.getCell('B2').border = thinBorder

      wsTdZona.getCell('B3').value = tdZonaResult.table2.grandTotal
      wsTdZona.getCell('B3').font = { size: 14, bold: true, color: { argb: 'FF0F4C5C' } }
      wsTdZona.getCell('B3').alignment = { horizontal: 'center' }
      wsTdZona.getCell('B3').numFmt = '#,##0'
      wsTdZona.getCell('B3').border = thinBorder

      wsTdZona.getCell('C2').value = 'TASA NACIONAL'
      wsTdZona.getCell('C2').font = { size: 8.5, bold: true, color: { argb: 'FF475569' } }
      wsTdZona.getCell('C2').fill = headerFill('FFF1F5F9')
      wsTdZona.getCell('C2').alignment = { horizontal: 'center' }
      wsTdZona.getCell('C2').border = thinBorder

      wsTdZona.getCell('C3').value = tdZonaResult.table3.grandTotal
      wsTdZona.getCell('C3').font = { size: 14, bold: true, color: tdZonaResult.table3.grandTotal > 0.01 ? { argb: 'FFDC2626' } : { argb: 'FF16A34A' } }
      wsTdZona.getCell('C3').alignment = { horizontal: 'center' }
      wsTdZona.getCell('C3').numFmt = '0.0%'
      wsTdZona.getCell('C3').border = thinBorder

      wsTdZona.mergeCells(`D2:${lastTdZColLetter}2`)
      wsTdZona.getCell('D2').value = ' PARÁMETROS OPERACIONALES: Permiso: Ninguno | JJ: M (Marcas Manuales) | Cargo: MERCADERISTA'
      wsTdZona.getCell('D2').font = { size: 8.5, italic: true, color: { argb: 'FF475569' } }
      wsTdZona.getCell('D2').alignment = { vertical: 'middle' }

      wsTdZona.mergeCells(`D3:${lastTdZColLetter}3`)
      wsTdZona.getCell('D3').value = ' Meta Corporativa de Control: Incidencia < 1.0% | Auditoría de Cierre de Jornada Diaria'
      wsTdZona.getCell('D3').font = { size: 8.5, bold: true, color: { argb: 'FF1B4D2E' } }
      wsTdZona.getCell('D3').alignment = { vertical: 'middle' }

      let curR = 5

      const renderTdBlock = (
        titleH: string,
        rows: any[],
        totals: Record<string, number>,
        grandTotal: number,
        isPct: boolean
      ) => {
        const hRow = wsTdZona.getRow(curR)
        hRow.height = 22
        hRow.getCell(1).value = titleH
        hRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
        hRow.getCell(1).fill = headerFill('FF1B4D2E')

        dates.forEach((d, idx) => {
          const c = hRow.getCell(idx + 2)
          c.value = d
          c.alignment = { horizontal: 'center' }
          c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
          c.fill = headerFill('FF1B4D2E')
        })

        const totC = hRow.getCell(dates.length + 2)
        totC.value = 'Total general'
        totC.alignment = { horizontal: 'center' }
        totC.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        totC.fill = headerFill('FF1B4D2E')

        curR++

        rows.forEach(r => {
          const row = wsTdZona.getRow(curR)
          row.height = 18
          row.getCell(1).value = r.rowKey
          row.getCell(1).font = { bold: true }
          row.getCell(1).border = thinBorder

          dates.forEach((d, idx) => {
            const cell = row.getCell(idx + 2)
            cell.value = r.dates[d] ?? 0
            cell.alignment = { horizontal: 'center' }
            cell.border = thinBorder
            if (isPct) {
              cell.numFmt = '0.0%'
              if ((r.dates[d] ?? 0) > 0.01) {
                cell.fill = headerFill('FFFEE2E2')
                cell.font = { color: { argb: 'FF991B1B' } }
              }
            }
          })

          const tC = row.getCell(dates.length + 2)
          tC.value = r.totalGeneral
          tC.alignment = { horizontal: 'center' }
          tC.font = { bold: true }
          tC.border = thinBorder
          if (isPct) {
            tC.numFmt = '0.0%'
            if (r.totalGeneral > 0.01) {
              tC.fill = headerFill('FFFEE2E2')
              tC.font = { bold: true, color: { argb: 'FF991B1B' } }
            }
          }

          curR++
        })

        // Fila Total General
        const gRow = wsTdZona.getRow(curR)
        gRow.height = 20
        gRow.getCell(1).value = 'Total general'
        gRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
        gRow.getCell(1).fill = headerFill('FF143D24')
        gRow.getCell(1).border = thinBorder

        dates.forEach((d, idx) => {
          const cell = gRow.getCell(idx + 2)
          cell.value = totals[d] ?? 0
          cell.alignment = { horizontal: 'center' }
          cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
          cell.fill = headerFill('FF143D24')
          cell.border = thinBorder
          if (isPct) cell.numFmt = '0.0%'
        })

        const gCell = gRow.getCell(dates.length + 2)
        gCell.value = grandTotal
        gCell.alignment = { horizontal: 'center' }
        gCell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        gCell.fill = headerFill('FF143D24')
        gCell.border = thinBorder
        if (isPct) gCell.numFmt = '0.0%'

        curR += 4
      }

      renderTdBlock('Cuenta de Grupo (Jornadas Abiertas)', tdZonaResult.table1.rows, tdZonaResult.table1.totalsPerDate, tdZonaResult.table1.grandTotal, false)
      renderTdBlock('Cuenta de Grupo (Dotación Total / Turnos)', tdZonaResult.table2.rows, tdZonaResult.table2.totalsPerDate, tdZonaResult.table2.grandTotal, false)
      renderTdBlock('ZONA (Tasa de Incidencia %)', tdZonaResult.table3.rows, tdZonaResult.table3.totalsPerDate, tdZonaResult.table3.grandTotal, true)

      wsTdZona.getColumn(1).width = 24
      dates.forEach((_, idx) => wsTdZona.getColumn(idx + 2).width = 14)
      wsTdZona.getColumn(dates.length + 2).width = 16

      // ==========================================
      // HOJA 5: TD ZONA-SUCURSAL
      // ==========================================
      const wsTdZS = workbook.addWorksheet('TD ZONA-SUCURSAL', { views: [{ showGridLines: true }] })

      // Banner Superior TD ZONA-SUCURSAL con columnas dinámicas
      const lastTdZSCol = Math.max(dates.length + 3, 6)
      const lastTdZSColLetter = getColLetter(lastTdZSCol)
      wsTdZS.mergeCells(`A1:${lastTdZSColLetter}1`)
      const tdZSTitle = wsTdZS.getCell('A1')
      tdZSTitle.value = ' INFORME DINÁMICO: DESVIACIÓN POR ZONA Y SUCURSAL (TD ZONA-SUCURSAL)'
      tdZSTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } }
      tdZSTitle.fill = headerFill('FF0F4C5C')
      tdZSTitle.alignment = { vertical: 'middle' }
      wsTdZS.getRow(1).height = 26

      // Mini tarjetas de resumen superior (Filas 2 y 3)
      wsTdZS.mergeCells('A2:B2')
      wsTdZS.getCell('A2').value = 'TOTAL CASOS JA'
      wsTdZS.getCell('A2').font = { size: 8.5, bold: true, color: { argb: 'FF475569' } }
      wsTdZS.getCell('A2').fill = headerFill('FFF1F5F9')
      wsTdZS.getCell('A2').alignment = { horizontal: 'center' }
      wsTdZS.getCell('A2').border = thinBorder

      wsTdZS.mergeCells('A3:B3')
      wsTdZS.getCell('A3').value = tdZSResult.table1Grand
      wsTdZS.getCell('A3').font = { size: 14, bold: true, color: { argb: 'FFDC2626' } }
      wsTdZS.getCell('A3').alignment = { horizontal: 'center' }
      wsTdZS.getCell('A3').border = thinBorder

      wsTdZS.mergeCells('C2:D2')
      wsTdZS.getCell('C2').value = 'TURNOS EVALUADOS'
      wsTdZS.getCell('C2').font = { size: 8.5, bold: true, color: { argb: 'FF475569' } }
      wsTdZS.getCell('C2').fill = headerFill('FFF1F5F9')
      wsTdZS.getCell('C2').alignment = { horizontal: 'center' }
      wsTdZS.getCell('C2').border = thinBorder

      wsTdZS.mergeCells('C3:D3')
      wsTdZS.getCell('C3').value = tdZSResult.table2Grand
      wsTdZS.getCell('C3').font = { size: 14, bold: true, color: { argb: 'FF0F4C5C' } }
      wsTdZS.getCell('C3').alignment = { horizontal: 'center' }
      wsTdZS.getCell('C3').numFmt = '#,##0'
      wsTdZS.getCell('C3').border = thinBorder

      wsTdZS.mergeCells('E2:F2')
      wsTdZS.getCell('E2').value = 'TASA GENERAL'
      wsTdZS.getCell('E2').font = { size: 8.5, bold: true, color: { argb: 'FF475569' } }
      wsTdZS.getCell('E2').fill = headerFill('FFF1F5F9')
      wsTdZS.getCell('E2').alignment = { horizontal: 'center' }
      wsTdZS.getCell('E2').border = thinBorder

      wsTdZS.mergeCells('E3:F3')
      wsTdZS.getCell('E3').value = tdZSResult.table3Grand
      wsTdZS.getCell('E3').font = { size: 14, bold: true, color: tdZSResult.table3Grand > 0.01 ? { argb: 'FFDC2626' } : { argb: 'FF16A34A' } }
      wsTdZS.getCell('E3').alignment = { horizontal: 'center' }
      wsTdZS.getCell('E3').numFmt = '0.0%'
      wsTdZS.getCell('E3').border = thinBorder

      wsTdZS.mergeCells(`G2:${lastTdZSColLetter}2`)
      let paramStr = ' PARÁMETROS: Permiso: Ninguno | JJ: M | Cargo: MERCADERISTA'
      if (options?.selectedZones && options.selectedZones.length > 0) {
        paramStr += ` | Zonas: ${options.selectedZones.join(', ')}`
      }
      if (options?.selectedSucursales && options.selectedSucursales.length > 0) {
        paramStr += ` | Sucursales: ${options.selectedSucursales.length} filtradas`
      }
      wsTdZS.getCell('G2').value = paramStr
      wsTdZS.getCell('G2').font = { size: 8.5, italic: true, color: { argb: 'FF475569' } }
      wsTdZS.getCell('G2').alignment = { vertical: 'middle' }

      wsTdZS.mergeCells(`G3:${lastTdZSColLetter}3`)
      wsTdZS.getCell('G3').value = ' Desglose Territorial por Sucursal con Subtotales Zonales'
      wsTdZS.getCell('G3').font = { size: 8.5, bold: true, color: { argb: 'FF0F4C5C' } }
      wsTdZS.getCell('G3').alignment = { vertical: 'middle' }

      let curZS = 6

      const renderZsBlock = (
        titleH: string,
        rows: any[],
        totals: Record<string, number>,
        grandTotal: number,
        headerBg: string,
        isPct: boolean
      ) => {
        // Título de la Sección de Tabla
        const titleRow = wsTdZS.getRow(curZS)
        titleRow.height = 24
        wsTdZS.mergeCells(curZS, 1, curZS, dates.length + 3)
        const tCell = wsTdZS.getCell(curZS, 1)
        tCell.value = ` ${titleH}  —  TOTAL: ${isPct ? (grandTotal * 100).toFixed(1) + '%' : grandTotal.toLocaleString('es-CL')}`
        tCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
        tCell.fill = headerFill(headerBg)
        tCell.alignment = { vertical: 'middle' }
        curZS++

        const hRow = wsTdZS.getRow(curZS)
        hRow.height = 22

        hRow.getCell(1).value = 'ZONA'
        hRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
        hRow.getCell(1).fill = headerFill(headerBg)

        hRow.getCell(2).value = 'SUCURSAL'
        hRow.getCell(2).font = { bold: true, color: { argb: 'FFFFFFFF' } }
        hRow.getCell(2).fill = headerFill(headerBg)

        dates.forEach((d, idx) => {
          const c = hRow.getCell(idx + 3)
          c.value = d
          c.alignment = { horizontal: 'center' }
          c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
          c.fill = headerFill(headerBg)
        })

        const totC = hRow.getCell(dates.length + 3)
        totC.value = 'Total general'
        totC.alignment = { horizontal: 'center' }
        totC.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        totC.fill = headerFill(headerBg)

        curZS++

        rows.forEach(r => {
          const row = wsTdZS.getRow(curZS)
          row.height = 18

          row.getCell(1).value = r.isSubtotal ? '' : r.zona
          row.getCell(1).border = thinBorder

          row.getCell(2).value = r.sucursal
          if (r.isSubtotal) row.getCell(2).font = { bold: true }
          row.getCell(2).border = thinBorder

          dates.forEach((d, idx) => {
            const cell = row.getCell(idx + 3)
            cell.value = r.dates[d] ?? 0
            cell.alignment = { horizontal: 'center' }
            cell.border = thinBorder
            if (isPct) cell.numFmt = '0.0%'
            if (r.isSubtotal) cell.font = { bold: true }
          })

          const tC = row.getCell(dates.length + 3)
          tC.value = r.totalGeneral
          tC.alignment = { horizontal: 'center' }
          tC.font = { bold: true }
          tC.border = thinBorder
          if (isPct) {
            tC.numFmt = '0.0%'
            if (r.totalGeneral > 0.01) {
              tC.font = { bold: true, color: { argb: 'FF991B1B' } }
            }
          }

          if (r.isSubtotal) {
            const fillBg = headerBg === 'FF0F4C5C' ? 'FFBAE6FD' : 'FFBBF7D0'
            for (let c = 1; c <= dates.length + 3; c++) {
              row.getCell(c).fill = headerFill(fillBg)
            }
          }

          curZS++
        })

        // Total general
        const gRow = wsTdZS.getRow(curZS)
        gRow.height = 20
        gRow.getCell(1).value = 'Total general'
        gRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
        gRow.getCell(1).fill = headerFill('FF143D24')
        gRow.getCell(1).border = thinBorder

        gRow.getCell(2).value = ''
        gRow.getCell(2).fill = headerFill('FF143D24')
        gRow.getCell(2).border = thinBorder

        dates.forEach((d, idx) => {
          const c = gRow.getCell(idx + 3)
          c.value = totals[d] ?? 0
          c.alignment = { horizontal: 'center' }
          c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
          c.fill = headerFill('FF143D24')
          c.border = thinBorder
          if (isPct) c.numFmt = '0.0%'
        })

        const grandC = gRow.getCell(dates.length + 3)
        grandC.value = grandTotal
        grandC.alignment = { horizontal: 'center' }
        grandC.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        grandC.fill = headerFill('FF143D24')
        grandC.border = thinBorder
        if (isPct) grandC.numFmt = '0.0%'

        curZS += 4
      }

      renderZsBlock('Cuenta de Grupo (Casos Abiertos)', tdZSResult.table1Rows, tdZSResult.table1Totals, tdZSResult.table1Grand, 'FF0F4C5C', false)
      renderZsBlock('Cuenta de Grupo (Dotación Total / Turnos)', tdZSResult.table2Rows, tdZSResult.table2Totals, tdZSResult.table2Grand, 'FF1B4D2E', false)
      renderZsBlock('ZONA - SUCURSAL (Tasa %)', tdZSResult.table3Rows, tdZSResult.table3Totals, tdZSResult.table3Grand, 'FF2D6A4F', true)

      wsTdZS.getColumn(1).width = 18
      wsTdZS.getColumn(2).width = 24
      dates.forEach((_, idx) => wsTdZS.getColumn(idx + 3).width = 14)
      wsTdZS.getColumn(dates.length + 3).width = 16

      // ==========================================
      // HOJA 6: GESTIÓN SUPERVISORES
      // ==========================================
      const wsSupervisores = workbook.addWorksheet('GESTIÓN SUPERVISORES', { views: [{ showGridLines: true }] })
      wsSupervisores.getColumn(1).width = 10  // Ranking
      wsSupervisores.getColumn(2).width = 32  // Supervisor
      wsSupervisores.getColumn(3).width = 16  // Zona
      wsSupervisores.getColumn(4).width = 18  // Dotación
      wsSupervisores.getColumn(5).width = 18  // Turnos
      wsSupervisores.getColumn(6).width = 18  // Casos JA
      wsSupervisores.getColumn(7).width = 18  // Tasa %
      wsSupervisores.getColumn(8).width = 24  // Semáforo

      wsSupervisores.mergeCells('A1:H1')
      const supTitle = wsSupervisores.getCell('A1')
      supTitle.value = ' AUDITORÍA Y RANKING DE GESTIÓN OPERACIONAL DE SUPERVISORES'
      supTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } }
      supTitle.fill = headerFill('FF3730A3')
      supTitle.alignment = { vertical: 'middle' }
      wsSupervisores.getRow(1).height = 26

      const supSheetHeaders = [
        'Ranking', 'Supervisor / Gestor', 'Zona', 'Dotación Asignada',
        'Turnos Evaluados', 'Casos JA', 'Tasa Incidencia %', 'Evaluación de Gestión'
      ]
      const hRowSup = wsSupervisores.getRow(3)
      hRowSup.height = 22
      supSheetHeaders.forEach((h, idx) => {
        const cell = hRowSup.getCell(idx + 1)
        cell.value = h
        cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = headerFill('FF4338CA')
        cell.alignment = { horizontal: idx >= 3 ? 'center' : 'left', vertical: 'middle' }
        cell.border = thinBorder
      })

      supervisores.forEach((s, idx) => {
        const row = wsSupervisores.getRow(idx + 4)
        row.height = 19
        row.getCell(1).value = idx + 1
        row.getCell(1).alignment = { horizontal: 'center' }
        row.getCell(2).value = s.supervisor
        row.getCell(3).value = s.zona
        row.getCell(4).value = s.dotacion
        row.getCell(4).numFmt = '#,##0'
        row.getCell(4).alignment = { horizontal: 'center' }
        row.getCell(5).value = s.marcas
        row.getCell(5).numFmt = '#,##0'
        row.getCell(5).alignment = { horizontal: 'center' }
        row.getCell(6).value = s.casosJA
        row.getCell(6).numFmt = '#,##0'
        row.getCell(6).alignment = { horizontal: 'center' }
        row.getCell(7).value = s.tasaIncidencia
        row.getCell(7).numFmt = '0.0%'
        row.getCell(7).alignment = { horizontal: 'center' }
        row.getCell(8).value = s.semaforo === 'red' ? 'CRÍTICO' : s.semaforo === 'yellow' ? 'PRECAUCIÓN' : 'SOBRESALIENTE'
        row.getCell(8).alignment = { horizontal: 'center' }
        row.getCell(8).font = { name: 'Calibri', bold: true, color: s.semaforo === 'red' ? { argb: 'FFDC2626' } : s.semaforo === 'yellow' ? { argb: 'FFD97706' } : { argb: 'FF16A34A' } }

        for (let c = 1; c <= 8; c++) row.getCell(c).border = thinBorder
      })

      // ==========================================
      // HOJA 7: LOCALES CRÍTICOS (PARETO 80/20)
      // ==========================================
      const wsLocalesCriticos = workbook.addWorksheet('LOCALES CRÍTICOS', { views: [{ showGridLines: true }] })
      wsLocalesCriticos.getColumn(1).width = 10  // Ranking
      wsLocalesCriticos.getColumn(2).width = 28  // Sucursal
      wsLocalesCriticos.getColumn(3).width = 16  // Zona
      wsLocalesCriticos.getColumn(4).width = 38  // Supervisor / Gestor Responsable
      wsLocalesCriticos.getColumn(5).width = 14  // Dotación
      wsLocalesCriticos.getColumn(6).width = 18  // Turnos
      wsLocalesCriticos.getColumn(7).width = 16  // Casos JA
      wsLocalesCriticos.getColumn(8).width = 16  // Tasa Local %
      wsLocalesCriticos.getColumn(9).width = 18  // % Aporte
      wsLocalesCriticos.getColumn(10).width = 18 // % Acumulado
      wsLocalesCriticos.getColumn(11).width = 28 // Clasificación Pareto

      wsLocalesCriticos.mergeCells('A1:K1')
      const locTitle = wsLocalesCriticos.getCell('A1')
      locTitle.value = ' MATRIZ DE LOCALES Y SUCURSALES CRÍTICAS — CURVA DE PARETO (80/20)'
      locTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } }
      locTitle.fill = headerFill('FFB45309')
      locTitle.alignment = { vertical: 'middle' }
      wsLocalesCriticos.getRow(1).height = 26

      const locSheetHeaders = [
        'Ranking', 'Sucursal', 'Zona', 'Supervisor / Gestor Responsable', 'Dotación', 'Turnos Evaluados',
        'Casos JA', 'Tasa Local %', '% Aporte Individual', '% Acumulado Pareto', 'Clasificación 80/20'
      ]
      const hRowLoc = wsLocalesCriticos.getRow(3)
      hRowLoc.height = 22
      locSheetHeaders.forEach((h, idx) => {
        const cell = hRowLoc.getCell(idx + 1)
        cell.value = h
        cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = headerFill('FF92400E')
        cell.alignment = { horizontal: idx === 1 || idx === 3 ? 'left' : 'center', vertical: 'middle' }
        cell.border = thinBorder
      })

      localesCriticos.forEach((loc, idx) => {
        const row = wsLocalesCriticos.getRow(idx + 4)
        row.height = 19
        row.getCell(1).value = loc.ranking
        row.getCell(1).alignment = { horizontal: 'center' }
        row.getCell(2).value = loc.sucursal
        row.getCell(3).value = loc.zona
        row.getCell(3).alignment = { horizontal: 'center' }
        row.getCell(4).value = loc.supervisoresResumen || loc.supervisorPrincipal
        row.getCell(4).alignment = { horizontal: 'left', indent: 1 }
        row.getCell(5).value = loc.dotacion
        row.getCell(5).numFmt = '#,##0'
        row.getCell(5).alignment = { horizontal: 'center' }
        row.getCell(6).value = loc.marcas
        row.getCell(6).numFmt = '#,##0'
        row.getCell(6).alignment = { horizontal: 'center' }
        row.getCell(7).value = loc.casosJA
        row.getCell(7).numFmt = '#,##0'
        row.getCell(7).alignment = { horizontal: 'center' }
        row.getCell(7).font = { name: 'Calibri', bold: true }
        row.getCell(8).value = loc.tasaIncidencia
        row.getCell(8).numFmt = '0.00%'
        row.getCell(8).alignment = { horizontal: 'center' }
        row.getCell(9).value = loc.pctAporte / 100
        row.getCell(9).numFmt = '0.0%'
        row.getCell(9).alignment = { horizontal: 'center' }
        row.getCell(10).value = loc.pctAcumulado / 100
        row.getCell(10).numFmt = '0.0%'
        row.getCell(10).alignment = { horizontal: 'center' }
        const isPareto80 = loc.pctAcumulado <= 80
        row.getCell(11).value = isPareto80 ? 'ZONA ROJA (80% DEL PROBLEMA)' : 'ZONA VERDE (20% RESTANTE)'
        row.getCell(11).alignment = { horizontal: 'center' }
        row.getCell(11).font = { name: 'Calibri', bold: true, color: isPareto80 ? { argb: 'FFDC2626' } : { argb: 'FF16A34A' } }

        for (let c = 1; c <= 11; c++) row.getCell(c).border = thinBorder
      })

      // ==========================================
      // HOJA 8: REINCIDENTES Y DIAGNÓSTICO
      // ==========================================
      const wsReincidentes = workbook.addWorksheet('REINCIDENTES Y DIAGNÓSTICO', { views: [{ showGridLines: true }] })
      wsReincidentes.getColumn(1).width = 14  // RUT
      wsReincidentes.getColumn(2).width = 30  // Nombre Colaborador
      wsReincidentes.getColumn(3).width = 22  // Cargo
      wsReincidentes.getColumn(4).width = 20  // Sucursal
      wsReincidentes.getColumn(5).width = 26  // Supervisor
      wsReincidentes.getColumn(6).width = 16  // Zona
      wsReincidentes.getColumn(7).width = 14  // N° Fallas
      wsReincidentes.getColumn(8).width = 24  // Diagnóstico Principal
      wsReincidentes.getColumn(9).width = 24  // Criterio Disciplinario (Col K)
      wsReincidentes.getColumn(10).width = 36 // Observación Justificado (Col K)
      wsReincidentes.getColumn(11).width = 20 // Nivel
      wsReincidentes.getColumn(12).width = 36 // Fechas de Omisión

      wsReincidentes.mergeCells('A1:L1')
      const reinTitle = wsReincidentes.getCell('A1')
      reinTitle.value = ' AUDITORÍA Y SEGUIMIENTO DE COLABORADORES REINCIDENTES & DIAGNÓSTICO TÉCNICO'
      reinTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } }
      reinTitle.fill = headerFill('FFE11D48')
      reinTitle.alignment = { vertical: 'middle' }
      wsReincidentes.getRow(1).height = 26

      const reinHeaders = [
        'RUT', 'Nombre Colaborador', 'Cargo (Col AT)', 'Sucursal', 'Supervisor',
        'Zona', 'N° Fallas', 'Diagnóstico Principal', 'Criterio Disciplinario (Col K)', 'Observación Justificado (Col K)', 'Nivel Reincidencia', 'Fechas con Omisión'
      ]
      const hRowRein = wsReincidentes.getRow(3)
      hRowRein.height = 22
      reinHeaders.forEach((h, idx) => {
        const cell = hRowRein.getCell(idx + 1)
        cell.value = h
        cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = headerFill('FFBE123C')
        cell.alignment = { horizontal: idx >= 5 && idx <= 8 ? 'center' : (idx === 8 || idx === 10 ? 'center' : 'left'), vertical: 'middle' }
        cell.border = thinBorder
      })

      reincidentes.forEach((r, idx) => {
        const row = wsReincidentes.getRow(idx + 4)
        row.height = 19
        row.getCell(1).value = r.identificador
        row.getCell(1).font = { name: 'Consolas', bold: true, color: { argb: 'FF0284C7' } }
        row.getCell(2).value = r.nombreCompleto
        row.getCell(3).value = r.cargo
        row.getCell(4).value = r.sucursal
        row.getCell(5).value = r.gestor
        row.getCell(6).value = r.zona
        row.getCell(6).alignment = { horizontal: 'center' }
        row.getCell(7).value = r.omisionesCount
        row.getCell(7).alignment = { horizontal: 'center' }
        row.getCell(7).font = { name: 'Calibri', bold: true, color: r.omisionesCount >= 3 ? { argb: 'FFDC2626' } : r.omisionesCount === 2 ? { argb: 'FFD97706' } : { argb: 'FF4B5563' } }
        row.getCell(8).value = r.diagnosticoPrincipal
        row.getCell(8).alignment = { horizontal: 'center' }

        // Col 9: Criterio Disciplinario (Col K)
        const cellCrit = row.getCell(9)
        cellCrit.value = (r.estadoAmonestacion === 'SIN OBSERVACIÓN' || !r.estadoAmonestacion) ? '' : r.estadoAmonestacion
        cellCrit.alignment = { horizontal: 'center' }
        if (r.estadoAmonestacion === 'SÍ AMONESTAR') {
          cellCrit.font = { name: 'Calibri', bold: true, color: { argb: 'FF991B1B' } }
          cellCrit.fill = headerFill('FFFEE2E2')
        } else if (r.estadoAmonestacion === 'NO AMONESTAR') {
          cellCrit.font = { name: 'Calibri', bold: true, color: { argb: 'FF065F46' } }
          cellCrit.fill = headerFill('FFD1FAE5')
        } else {
          cellCrit.font = { name: 'Calibri', color: { argb: 'FF6B7280' } }
        }

        // Col 10: Observación Justificado (Col K)
        row.getCell(10).value = r.justificacionResumen || ''
        row.getCell(10).alignment = { horizontal: 'left' }

        // Col 11: Nivel Reincidencia
        row.getCell(11).value = r.nivelReincidencia
        row.getCell(11).alignment = { horizontal: 'center' }
        row.getCell(11).font = { name: 'Calibri', bold: true, color: r.nivelReincidencia === 'CRÍTICO' ? { argb: 'FFDC2626' } : r.nivelReincidencia === 'REINCIDENTE' ? { argb: 'FFD97706' } : { argb: 'FF6B7280' } }

        // Col 12: Fechas con Omisión
        row.getCell(12).value = (r.fechas || []).join(', ')

        for (let c = 1; c <= 12; c++) row.getCell(c).border = thinBorder
      })

      // Guardar archivo binario y descargar
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      saveAs(blob, fileName)
    } finally {
      isExporting.value = false
    }
  }

  // 1. Análisis y Ranking de Supervisores
  const computeSupervisoresAnalytics = (
    asistenciaList: AsistenciaRecord[],
    dotacionList: DotacionCleanRecord[]
  ): SupervisorAnalytics[] => {
    const dotMap = new Map<string, number>()
    const supZonaMap = new Map<string, string>()

    dotacionList.forEach(d => {
      const sup = extractCellValue(d.nombreSupervisor) || 'SIN SUPERVISOR'
      dotMap.set(sup, (dotMap.get(sup) || 0) + 1)
      const zona = extractCellValue(d.zona)
      if (zona) supZonaMap.set(sup, zona)
    })

    const marcasMap = new Map<string, number>()
    const casosMap = new Map<string, number>()

    asistenciaList.forEach(a => {
      const sup = extractCellValue(a.gestor) || 'SIN SUPERVISOR'
      marcasMap.set(sup, (marcasMap.get(sup) || 0) + 1)
      if (a.esJornadaAbierta) {
        casosMap.set(sup, (casosMap.get(sup) || 0) + 1)
      }
      const zona = extractCellValue(a.zona)
      if (zona && !supZonaMap.has(sup)) {
        supZonaMap.set(sup, zona)
      }
    })

    const allSupervisors = new Set([...dotMap.keys(), ...marcasMap.keys()])
    const list: SupervisorAnalytics[] = []

    allSupervisors.forEach(sup => {
      const dot = dotMap.get(sup) || 0
      const marcas = marcasMap.get(sup) || 0
      const casos = casosMap.get(sup) || 0
      const zona = supZonaMap.get(sup) || 'OTRA'
      // Tasa sobre marcas (turnos) efectivas de la semana
      const tasa = marcas > 0 ? (casos / marcas) : (dot > 0 ? casos / dot : 0)

      let semaforo: 'green' | 'yellow' | 'red' = 'green'
      if (tasa >= 0.025) semaforo = 'red'
      else if (tasa >= 0.01) semaforo = 'yellow'

      list.push({
        supervisor: sup,
        zona,
        dotacion: dot,
        marcas,
        casosJA: casos,
        tasaIncidencia: tasa,
        semaforo
      })
    })

    return list.sort((a, b) => b.casosJA - a.casosJA || b.tasaIncidencia - a.tasaIncidencia)
  }

  // 2. Matriz de Top Locales Críticos con Curva de Pareto y Gestor Responsable
  const computeLocalesCriticosAnalytics = (
    asistenciaList: AsistenciaRecord[],
    dotacionList: DotacionCleanRecord[]
  ): LocalCriticoAnalytics[] => {
    const dotSucursalMap = new Map<string, number>()
    const sucZonaMap = new Map<string, string>()
    // Mapeo detallado de supervisores por sucursal: sucursal -> supervisor -> métricas
    const sucSupMap = new Map<string, Map<string, LocalSupervisorInfo>>()

    const getSupEntry = (suc: string, sup: string) => {
      if (!sucSupMap.has(suc)) sucSupMap.set(suc, new Map())
      const m = sucSupMap.get(suc)!
      if (!m.has(sup)) m.set(sup, { supervisor: sup, dotacion: 0, marcas: 0, casosJA: 0 })
      return m.get(sup)!
    }

    dotacionList.forEach(d => {
      const suc = extractCellValue(d.sucursal) || 'SIN SUCURSAL'
      dotSucursalMap.set(suc, (dotSucursalMap.get(suc) || 0) + 1)
      const zona = extractCellValue(d.zona)
      if (zona) sucZonaMap.set(suc, zona)
      const sup = extractCellValue(d.nombreSupervisor) || 'SIN SUPERVISOR'
      getSupEntry(suc, sup).dotacion++
    })

    const marcasMap = new Map<string, number>()
    const casosMap = new Map<string, number>()

    asistenciaList.forEach(a => {
      const suc = extractCellValue(a.sucursal) || 'SIN SUCURSAL'
      marcasMap.set(suc, (marcasMap.get(suc) || 0) + 1)
      if (a.esJornadaAbierta) {
        casosMap.set(suc, (casosMap.get(suc) || 0) + 1)
      }
      const zona = extractCellValue(a.zona)
      if (zona && !sucZonaMap.has(suc)) {
        sucZonaMap.set(suc, zona)
      }
      const sup = extractCellValue(a.gestor) || 'SIN SUPERVISOR'
      const supEntry = getSupEntry(suc, sup)
      supEntry.marcas++
      if (a.esJornadaAbierta) {
        supEntry.casosJA++
      }
    })

    const totalJA = Array.from(casosMap.values()).reduce((acc, v) => acc + v, 0)
    const allSucursales = Array.from(new Set([...dotSucursalMap.keys(), ...marcasMap.keys()]))

    const rawList = allSucursales.map(suc => {
      const dot = dotSucursalMap.get(suc) || 0
      const marcas = marcasMap.get(suc) || 0
      const casos = casosMap.get(suc) || 0
      const zona = sucZonaMap.get(suc) || 'OTRA'
      // Tasa sobre marcas efectivas de la semana
      const tasa = marcas > 0 ? (casos / marcas) : (dot > 0 ? casos / dot : 0)
      const pctAporte = totalJA > 0 ? (casos / totalJA) * 100 : 0

      // Resolver supervisor principal y resumen de supervisores del local
      const supSubMap = sucSupMap.get(suc) || new Map()
      const sortedSups = Array.from(supSubMap.values()).sort(
        (a, b) => b.casosJA - a.casosJA || b.marcas - a.marcas || b.dotacion - a.dotacion
      )

      const namedSupsWithJA = sortedSups.filter(s => s.supervisor !== 'SIN SUPERVISOR' && s.casosJA > 0)
      const namedSups = sortedSups.filter(s => s.supervisor !== 'SIN SUPERVISOR')
      const primary = (namedSupsWithJA[0] || namedSups[0] || sortedSups[0])?.supervisor || 'SIN SUPERVISOR'

      let resumen = ''
      const supsWithJA = sortedSups.filter(s => s.casosJA > 0)
      if (supsWithJA.length === 1) {
        resumen = supsWithJA[0].supervisor
      } else if (supsWithJA.length > 1) {
        resumen = supsWithJA.map(s => `${s.supervisor} (${s.casosJA} JA)`).join(', ')
      } else {
        resumen = primary
      }

      return {
        ranking: 0,
        sucursal: suc,
        zona,
        supervisorPrincipal: primary,
        supervisoresDetalle: sortedSups,
        supervisoresResumen: resumen,
        dotacion: dot,
        marcas,
        casosJA: casos,
        tasaIncidencia: tasa,
        pctAporte,
        pctAcumulado: 0
      }
    })

    const sorted = rawList.sort((a, b) => b.casosJA - a.casosJA || b.tasaIncidencia - a.tasaIncidencia)

    let runningSum = 0
    return sorted.map((item, idx) => {
      runningSum += item.pctAporte
      return {
        ...item,
        ranking: idx + 1,
        pctAcumulado: Math.min(runningSum, 100)
      }
    })
  }

  // 3. Auditoría de Reincidentes y Diagnóstico Técnico
  const computeReincidentesAnalytics = (
    asistenciaList: AsistenciaRecord[]
  ): ReincidenteAnalytics[] => {
    const openRecords = asistenciaList.filter(r => r.esJornadaAbierta)

    const map = new Map<string, {
      identificador: string
      nombreCompleto: string
      cargo: string
      sucursal: string
      gestor: string
      zona: string
      fechas: Set<string>
      diagnosticos: string[]
      fallasDetalle: ReincidenteFallaDetalle[]
    }>()

    openRecords.forEach(r => {
      const rut = r.identificador || 'SIN RUT'
      if (!map.has(rut)) {
        map.set(rut, {
          identificador: rut,
          nombreCompleto: r.nombreCompleto || `${r.nombre} ${r.apellidos}`.trim(),
          cargo: r.cargoDot || r.cargo || 'MERCADERISTA',
          sucursal: r.sucursal || 'SIN SUCURSAL',
          gestor: r.gestor || 'SIN SUPERVISOR',
          zona: r.zona || 'OTRA',
          fechas: new Set<string>(),
          diagnosticos: [],
          fallasDetalle: []
        })
      }

      const item = map.get(rut)!
      if (r.fecha) item.fechas.add(r.fecha)

      const entroTime = r.entradaEfectiva || r.entro || r.entro4 || ''
      const salioTime = r.salidaEfectiva || r.salio8 || r.salio || ''
      const hasEntro = !!entroTime && entroTime.trim() !== '' && entroTime !== '-' && entroTime !== 'NO REGISTRA'
      const hasSalio = !!salioTime && salioTime.trim() !== '' && salioTime !== '-' && salioTime !== 'NO REGISTRA'
      const isManualSalida = !!r.esSalidaManual || String(r.jj || '').toUpperCase() === 'M' || String(r.tipo2 || '').toUpperCase() === 'M' || salioTime.includes('M')
      const isManualEntrada = !!r.esEntradaManual || String(r.tipo || '').toUpperCase() === 'M' || String(r.tipo5 || '').toUpperCase() === 'M' || entroTime.includes('M')

      let diag = 'Marca Incompleta'
      let explicacion = 'Jornada abierta con omisión de marcación obligatoria en reloj control.'

      if (isManualSalida && !isManualEntrada) {
        diag = 'Salida Manual (M)'
        explicacion = `Ingresó a las ${entroTime || 'hora de turno'}. Omitió marcación biométrica de salida, siendo regularizada manualmente con marca 'M' a las ${salioTime} (Permiso: ${r.permiso || 'Ninguno'}, JJ: M).`
      } else if (isManualEntrada && !isManualSalida) {
        diag = 'Entrada Manual (M)'
        explicacion = `Ingreso registrado manualmente con marca 'M' a las ${entroTime}. Salida registrada a las ${salioTime}.`
      } else if (isManualEntrada && isManualSalida) {
        diag = 'Entrada y Salida Manual (M)'
        explicacion = `Tanto la entrada (${entroTime}) como la salida (${salioTime}) fueron ingresadas manualmente con marca 'M'.`
      } else if (hasEntro && !hasSalio) {
        diag = 'Entró sin Salida'
        explicacion = `Registró ingreso a las ${entroTime}, pero omitió registrar su salida al finalizar el turno.`
      } else if (!hasEntro && hasSalio) {
        diag = 'Salió sin Entrada'
        explicacion = `Registró salida a las ${salioTime}, sin haber registrado previamente su marcación de entrada.`
      } else {
        diag = 'Sin Marcas (JJ=M)'
        explicacion = `Jornada asignada con permiso ${r.permiso || 'Ninguno'} y JJ=M sin ninguna marcación en reloj control.`
      }

      // Clasificación precisa de la Justificación (Columna K)
      const rawK = (r.justificado || r.justificado3 || r.justificado7 || r.justificado11 || '').trim()
      const classK = classifyJustificacionColK(rawK)

      item.diagnosticos.push(diag)
      item.fallasDetalle.push({
        fecha: r.fecha || 'Sin Fecha',
        turno: r.turno || 'Sin Turno',
        entro: hasEntro ? entroTime : 'NO REGISTRA',
        salio: hasSalio ? salioTime : 'NO REGISTRA',
        atraso: r.atraso || '-',
        justificado: classK.textoLimpio || '',
        estadoAmonestacion: classK.estado,
        adelanto: r.adelanto || '-',
        diagnostico: diag,
        explicacion,
        sucursal: r.sucursal || item.sucursal,
        gestor: r.gestor || item.gestor,
        zona: r.zona || item.zona
      })
    })

    const result: ReincidenteAnalytics[] = []

    map.forEach(val => {
      const count = val.fechas.size || val.diagnosticos.length
      let nivel: 'CRÍTICO' | 'REINCIDENTE' | 'OMISIÓN AISLADA' = 'OMISIÓN AISLADA'
      if (count >= 3) nivel = 'CRÍTICO'
      else if (count === 2) nivel = 'REINCIDENTE'

      const diagCounts: Record<string, number> = {}
      val.diagnosticos.forEach(d => { diagCounts[d] = (diagCounts[d] || 0) + 1 })
      const diagPrin = Object.entries(diagCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Marca Incompleta'

      // Cómputo disciplinario consolidado por colaborador
      const fallasSiAmonestar = val.fallasDetalle.filter(f => f.estadoAmonestacion === 'SÍ AMONESTAR')
      const fallasNoAmonestar = val.fallasDetalle.filter(f => f.estadoAmonestacion === 'NO AMONESTAR')
      const fallasOtraJust = val.fallasDetalle.filter(f => f.estadoAmonestacion === 'OTRA JUSTIFICACIÓN')

      const tieneSi = fallasSiAmonestar.length > 0
      const tieneNo = fallasNoAmonestar.length > 0
      const tieneOtra = fallasOtraJust.length > 0

      let estadoAmonestacion: 'SÍ AMONESTAR' | 'NO AMONESTAR' | 'OTRA JUSTIFICACIÓN' | 'SIN OBSERVACIÓN' = 'SIN OBSERVACIÓN'
      if (tieneSi) {
        estadoAmonestacion = 'SÍ AMONESTAR'
      } else if (tieneNo) {
        estadoAmonestacion = 'NO AMONESTAR'
      } else if (tieneOtra) {
        estadoAmonestacion = 'OTRA JUSTIFICACIÓN'
      }

      // Si no hay observación en Col K, dejar vacío ("")
      const allJusts = val.fallasDetalle
        .map(f => f.justificado)
        .filter(j => j && j.trim() !== '' && j !== '-')
      const uniqueJusts = Array.from(new Set(allJusts))

      const justificacionResumen = uniqueJusts.length > 0
        ? uniqueJusts.join(' | ')
        : ''

      result.push({
        identificador: val.identificador,
        nombreCompleto: val.nombreCompleto,
        cargo: val.cargo,
        sucursal: val.sucursal,
        gestor: val.gestor,
        zona: val.zona,
        omisionesCount: count,
        fechas: Array.from(val.fechas),
        diagnosticos: val.diagnosticos,
        diagnosticoPrincipal: diagPrin,
        nivelReincidencia: nivel,
        estadoAmonestacion,
        justificacionResumen,
        justificacionesDetalle: uniqueJusts,
        tieneSiAmonestar: tieneSi,
        tieneNoAmonestar: tieneNo,
        casosSiAmonestarCount: fallasSiAmonestar.length,
        esReincidenteSinAmonestar: count >= 2 && !tieneSi,
        fallasDetalle: val.fallasDetalle.sort((a, b) => compareDatesDMY(a.fecha, b.fecha))
      })
    })

    return result.sort((a, b) => b.omisionesCount - a.omisionesCount || a.nombreCompleto.localeCompare(b.nombreCompleto))
  }

  // 4. Heatmap Semanal: Día de la Semana x Zona
  const computeHeatmapDiaZona = (asistenciaList: AsistenciaRecord[]) => {
    const openRecords = asistenciaList.filter(r => r.esJornadaAbierta)
    const datesSet = new Set<string>()
    const zonesSet = new Set<string>(['NORTE', 'SANTIAGO', 'CENTRO SUR', 'SUR'])

    openRecords.forEach(r => {
      if (r.fecha) datesSet.add(r.fecha)
      if (r.zona) zonesSet.add(r.zona)
    })

    const dates = Array.from(datesSet).sort(compareDatesDMY)
    const zones = Array.from(zonesSet).filter(Boolean)

    const counts: Record<string, number> = {}
    let maxVal = 0

    openRecords.forEach(r => {
      const key = `${r.fecha}_${r.zona}`
      counts[key] = (counts[key] || 0) + 1
      if (counts[key] > maxVal) maxVal = counts[key]
    })

    const matrix: [number, number, number][] = []
    dates.forEach((d, dIdx) => {
      zones.forEach((z, zIdx) => {
        const val = counts[`${d}_${z}`] || 0
        matrix.push([dIdx, zIdx, val])
      })
    })

    return {
      dates,
      zones,
      matrix,
      maxVal: Math.max(maxVal, 5)
    }
  }

  // 5. Hallazgos y Alertas Ejecutivas Automáticas
  const computeExecutiveInsights = (
    asistenciaList: AsistenciaRecord[],
    dotacionList: DotacionCleanRecord[]
  ): ExecutiveInsights => {
    const openRecords = asistenciaList.filter(r => r.esJornadaAbierta)
    const totalJA = openRecords.length || 1

    const dayMap: Record<string, number> = {}
    openRecords.forEach(r => {
      if (r.fecha) dayMap[r.fecha] = (dayMap[r.fecha] || 0) + 1
    })
    const topDayEntry = Object.entries(dayMap).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0]

    const sucMap: Record<string, { count: number; zona: string }> = {}
    openRecords.forEach(r => {
      const suc = r.sucursal || 'DESCONOCIDA'
      if (!sucMap[suc]) sucMap[suc] = { count: 0, zona: r.zona || 'OTRA' }
      sucMap[suc].count++
    })
    const topSucEntry = Object.entries(sucMap).sort((a, b) => b[1].count - a[1].count)[0] || ['N/A', { count: 0, zona: '' }]

    const supMap: Record<string, { count: number; zona: string }> = {}
    openRecords.forEach(r => {
      const sup = r.gestor || 'SIN SUPERVISOR'
      if (!supMap[sup]) supMap[sup] = { count: 0, zona: r.zona || 'OTRA' }
      supMap[sup].count++
    })
    const topSupEntry = Object.entries(supMap).sort((a, b) => b[1].count - a[1].count)[0] || ['N/A', { count: 0, zona: '' }]

    const userMap: Record<string, number> = {}
    openRecords.forEach(r => {
      const rut = r.identificador || 'N/A'
      userMap[rut] = (userMap[rut] || 0) + 1
    })
    const reincidentes = Object.values(userMap).filter(count => count >= 2)
    const casosReincidentes = reincidentes.reduce((acc, c) => acc + c, 0)

    // Diagnóstico predominante basado en la clasificación auditada detallada
    const diagCountMap: Record<string, number> = {}
    openRecords.forEach(r => {
      const d = r.diagnosticoDetallado || r.marcaManualTipo || 'Jornada Abierta (Salida Manual M)'
      diagCountMap[d] = (diagCountMap[d] || 0) + 1
    })
    const topDiag = Object.entries(diagCountMap).sort((a, b) => b[1] - a[1])[0] || ['Jornada Abierta (Salida Manual M)', 0]

    return {
      diaCritico: {
        dia: topDayEntry[0],
        casos: topDayEntry[1],
        pct: +((topDayEntry[1] / totalJA) * 100).toFixed(1)
      },
      sucursalCritica: {
        sucursal: topSucEntry[0],
        zona: topSucEntry[1].zona,
        casos: topSucEntry[1].count,
        pct: +((topSucEntry[1].count / totalJA) * 100).toFixed(1)
      },
      supervisorCritico: {
        supervisor: topSupEntry[0],
        zona: topSupEntry[1].zona,
        casos: topSupEntry[1].count,
        tasa: +((topSupEntry[1].count / totalJA) * 100).toFixed(1)
      },
      tasaReincidencia: {
        colaboradoresReincidentes: reincidentes.length,
        casosReincidentes,
        pctCasos: +((casosReincidentes / totalJA) * 100).toFixed(1)
      },
      diagnosticoPredominante: {
        tipo: topDiag[0],
        cantidad: topDiag[1],
        pct: +((topDiag[1] / totalJA) * 100).toFixed(1)
      }
    }
  }

  return {
    isProcessing,
    isExporting,
    cleanRut,
    parseDotacionFile,
    parseAsistenciaFile,
    generateTDZona,
    generateTDZonaSucursal,
    computeSupervisoresAnalytics,
    computeLocalesCriticosAnalytics,
    computeReincidentesAnalytics,
    classifyJustificacionColK,
    computeHeatmapDiaZona,
    computeExecutiveInsights,
    exportWorkbook,
    formatDate,
    excelSerialToDate,
    compareDatesDMY
  }
}
