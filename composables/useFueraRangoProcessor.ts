import ExcelJS from 'exceljs'
import saveAs from 'file-saver'

export interface DotacionWorker {
  rutCompleto: string
  cuerpo: string
  dv: string
  nombre: string
  apPaterno: string
  apMaterno: string
  nombreCompleto: string
  telefono: string
  mail: string
  mailPersonal: string
  sexo: string
  fechaNac: string
  nacionalidad: string
  rutSupervisor: string
  nombreSupervisor: string
  sucursal: string
  descSucursal: string
  cargo: string
  descCargo: string
  regionLps: string
}

export interface MarcacionTurnoDetalle {
  fecha: string
  local: string
  tolerancia: number
  horaEntrada: string
  entradaEnRango: boolean
  errorEntradaMts: number
  horaSalida: string
  salidaEnRango: boolean
  errorSalidaMts: number
  horasTrabajadas: string
  fueraRangoCount: number
  totalMetrosError: number
  // Regla técnica de cumplimiento
  cumplioRegla100m: boolean
  estadoCumplimiento: 'DENTRO DE RANGO' | 'FUERA DE RANGO ENTRADA' | 'FUERA DE RANGO SALIDA' | 'FUERA DE RANGO AMBAS'
}

export interface MarcacionFueraRangoRecord {
  rut: string
  dv: string
  nombre: string
  grupo: string
  fecha: string
  proyecto: string
  actividad: string
  tolerancia: number
  horaEntrada: string
  entradaEnRango: boolean
  errorEntradaMts: number
  horaSalida: string
  salidaEnRango: boolean
  errorSalidaMts: number
  horasTrabajadas: string
  // Regla técnica
  cumplioRegla100m: boolean
  estadoCumplimiento: 'DENTRO DE RANGO' | 'FUERA DE RANGO ENTRADA' | 'FUERA DE RANGO SALIDA' | 'FUERA DE RANGO AMBAS'
  // Datos cruzados de Dotación
  supervisorRut: string
  supervisorNombre: string
  sucursal: string
  cargo: string
  telefono: string
  email: string
  region: string
}

export interface SupervisorWorkerSummary {
  cuerpo: string
  rutCompleto: string
  nombre: string
  cargo: string
  sucursal: string
  totalTurnos: number
  totalMarcas: number
  eventosFueraRango: number
  tasaDesviacion: number
  totalMetrosError: number
  maxMetrosError: number
  turnosDetalle: MarcacionTurnoDetalle[]
  fechasEvaluadas: string[]
  locales: { local: string; turnos: number; fueraRango: number; metros: number }[]
}

export interface SupervisorMetric {
  rut: string
  nombre: string
  dotacionTotal: number
  trabajadoresConDesviacion: number
  totalMarcaciones: number
  totalFueraRango: number
  totalMetrosDesviacion: number
  promedioMetrosDesviacion: number
  tasaDesviacion: number
  semaforo: 'green' | 'yellow' | 'red'
  trabajadores: SupervisorWorkerSummary[]
  localesSupervisados: { local: string; turnos: number; fueraRango: number; metros: number }[]
}

export interface TrabajadorCriticoMetric {
  cuerpo: string
  dv: string
  rutCompleto: string
  nombre: string
  supervisorRut: string
  supervisorNombre: string
  sucursal: string
  cargo: string
  totalTurnos: number
  totalMarcas: number
  eventosFueraRango: number
  tasaDesviacion: number
  totalMetrosError: number
  maxMetrosError: number
  promedioMetrosError: number
  localesFrecuentes: string[]
  localesDetalle: { local: string; turnos: number; fueraRango: number; metros: number }[]
  turnosDetalle: MarcacionTurnoDetalle[]
}

export interface TrabajadorEjemplarMetric {
  cuerpo: string
  dv: string
  rutCompleto: string
  nombre: string
  supervisorRut: string
  supervisorNombre: string
  sucursal: string
  cargo: string
  totalTurnos: number
  totalMarcas: number
  cumplimiento: number
  localesFrecuentes: string[]
  turnosDetalle: MarcacionTurnoDetalle[]
}

export interface LocalCriticoMetric {
  local: string
  sucursalOZona: string
  cadena: string
  direccion: string
  comuna: string
  totalTurnos: number
  totalMarcas: number
  eventosFueraRango: number
  tasaDesviacion: number
  totalMetrosError: number
  maxMetrosError: number
  promedioMetrosError: number
  trabajadoresAfectados: number
  trabajadoresDetalle: { rutCompleto: string; nombre: string; supervisor: string; fueraRango: number; metros: number }[]
  supervisoresInvolucrados: string[]
}

export interface FueraRangoAnalysisResult {
  totalTurnosEvaluados: number
  totalMarcacionesEvaluadas: number
  totalFueraRango: number
  tasaNacionalDesviacion: number
  totalMetrosNacional: number
  fechasPresentes: string[]
  supervisores: SupervisorMetric[]
  trabajadoresCriticos: TrabajadorCriticoMetric[]
  trabajadoresEjemplares: TrabajadorEjemplarMetric[]
  localesCriticos: LocalCriticoMetric[]
  totalTrabajadoresEvaluados: number
  totalEjemplares: number
  totalCriticos: number
}

// Helpers de extracción de celdas
function extractCellValue(cell: any): string {
  if (cell === null || cell === undefined) return ''
  if (typeof cell === 'object') {
    if (cell.text !== undefined) return String(cell.text).trim()
    if (cell.result !== undefined) return String(cell.result).trim()
    if (cell instanceof Date) return cell.toISOString()
  }
  return String(cell).trim()
}

function extractNumeric(cell: any): number {
  if (cell === null || cell === undefined) return 0
  if (typeof cell === 'number') return isNaN(cell) ? 0 : cell
  const s = extractCellValue(cell).replace(/[^0-9.-]/g, '')
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

export function useFueraRangoProcessor() {
  const isProcessing = ref(false)
  const processingStatus = ref('')
  const progressPercent = ref(0)
  const errorMessage = ref('')

  const cleanRutCuerpo = (raw: any): string => {
    const s = extractCellValue(raw).toUpperCase().replace(/\./g, '').replace(/\s+/g, '')
    if (!s) return ''
    if (s.includes('-')) {
      return s.split('-')[0].replace(/^0+/, '')
    }
    return s.replace(/^0+/, '')
  }

  // 1. Parser del Archivo de Dotación (DOTAC AL 16-11.xlsx)
  const parseDotacionFile = async (file: File): Promise<Map<string, DotacionWorker>> => {
    isProcessing.value = true
    processingStatus.value = 'Leyendo archivo de Dotación (SAP/RRHH)...'
    progressPercent.value = 15
    errorMessage.value = ''

    try {
      const buffer = await file.arrayBuffer()
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(buffer)

      const worksheet = workbook.worksheets[0]
      if (!worksheet) {
        throw new Error('El archivo de dotación no contiene hojas de cálculo válidas.')
      }

      const workerMap = new Map<string, DotacionWorker>()

      let colIdxRut = 1
      let colIdxNumPers = 2
      let colIdxNom = 3
      let colIdxApPat = 4
      let colIdxApMat = 5
      let colIdxTel = 6
      let colIdxMail = 7
      let colIdxMailPers = 8
      let colIdxSexo = 9
      let colIdxFecNac = 10
      let colIdxNac = 12
      let colIdxRutSup = 36
      let colIdxNomSup = 37
      let colIdxSuc = 38
      let colIdxDescSuc = 39
      let colIdxCargo = 44
      let colIdxLps = 83

      const headerRow = worksheet.getRow(1)
      headerRow.eachCell((cell, colNumber) => {
        const val = extractCellValue(cell.value).toLowerCase()
        if (val === 'rut') colIdxRut = colNumber
        else if (val.includes('número de personal') || val.includes('numero de personal')) colIdxNumPers = colNumber
        else if (val.includes('rut supervisor')) colIdxRutSup = colNumber
        else if (val.includes('nombre supervisor')) colIdxNomSup = colNumber
        else if (val === 'sucursal') colIdxSuc = colNumber
        else if (val.includes('descripción') && colNumber === colIdxSuc + 1) colIdxDescSuc = colNumber
        else if (val.includes('nombre de lps')) colIdxLps = colNumber
      })

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return

        const rutRaw = extractCellValue(row.getCell(colIdxRut).value)
        const numPersRaw = extractCellValue(row.getCell(colIdxNumPers).value)
        const cuerpo = (numPersRaw || cleanRutCuerpo(rutRaw)).replace(/^0+/, '')

        if (!cuerpo) return

        let dv = ''
        if (rutRaw.includes('-')) {
          dv = rutRaw.split('-')[1].trim().toUpperCase()
        }

        const nombre = extractCellValue(row.getCell(colIdxNom).value)
        const apPat = extractCellValue(row.getCell(colIdxApPat).value)
        const apMat = extractCellValue(row.getCell(colIdxApMat).value)
        const nombreCompleto = [nombre, apPat, apMat].filter(Boolean).join(' ').trim()

        const rutSupervisor = cleanRutCuerpo(row.getCell(colIdxRutSup).value)
        const nombreSupervisor = extractCellValue(row.getCell(colIdxNomSup).value).trim() || 'Sin Supervisor Asignado'

        const sucursal = extractCellValue(row.getCell(colIdxSuc).value).trim()
        const descSucursal = extractCellValue(row.getCell(colIdxDescSuc).value).trim() || sucursal
        const cargo = extractCellValue(row.getCell(colIdxCargo).value).trim()
        const regionLps = extractCellValue(row.getCell(colIdxLps).value).trim()

        const worker: DotacionWorker = {
          rutCompleto: rutRaw,
          cuerpo,
          dv,
          nombre,
          apPaterno: apPat,
          apMaterno: apMat,
          nombreCompleto,
          telefono: extractCellValue(row.getCell(colIdxTel).value),
          mail: extractCellValue(row.getCell(colIdxMail).value),
          mailPersonal: extractCellValue(row.getCell(colIdxMailPers).value),
          sexo: extractCellValue(row.getCell(colIdxSexo).value),
          fechaNac: extractCellValue(row.getCell(colIdxFecNac).value),
          nacionalidad: extractCellValue(row.getCell(colIdxNac).value),
          rutSupervisor: rutSupervisor || 'SIN_SUPERVISOR',
          nombreSupervisor,
          sucursal,
          descSucursal,
          cargo,
          descCargo: cargo,
          regionLps
        }

        workerMap.set(cuerpo, worker)
      })

      progressPercent.value = 50
      processingStatus.value = `Dotación procesada: ${workerMap.size} colaboradores identificados.`
      return workerMap
    } catch (err: any) {
      errorMessage.value = `Error procesando Dotación: ${err.message}`
      throw err
    } finally {
      isProcessing.value = false
    }
  }

  // 2. Parser del Archivo de Fuera de Rango y Cruce con Dotación
  const processFueraRangoAndCross = async (
    fueraRangoFile: File,
    dotacionMap: Map<string, DotacionWorker>
  ): Promise<{ rawRecords: MarcacionFueraRangoRecord[]; analysis: FueraRangoAnalysisResult }> => {
    isProcessing.value = true
    processingStatus.value = 'Procesando Marcaciones Fuera de Rango con detalle por fecha y regla 100m...'
    progressPercent.value = 60
    errorMessage.value = ''

    try {
      const buffer = await fueraRangoFile.arrayBuffer()
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(buffer)

      const worksheet = workbook.worksheets[0]
      if (!worksheet) {
        throw new Error('El archivo de marcaciones no contiene hojas válidas.')
      }

      const rawRecords: MarcacionFueraRangoRecord[] = []
      const fechasSet = new Set<string>()

      // Agregación de Trabajadores
      const workerAggregation = new Map<string, {
        cuerpo: string
        dv: string
        nombreFr: string
        totalTurnos: number
        totalMarcas: number
        eventosFueraRango: number
        totalMetrosError: number
        maxMetrosError: number
        turnosDetalle: MarcacionTurnoDetalle[]
        localesDetalle: Map<string, { turnos: number; fueraRango: number; metros: number }>
      }>()

      // Agregación de Locales
      const localAggregation = new Map<string, {
        local: string
        totalTurnos: number
        totalMarcas: number
        eventosFueraRango: number
        totalMetrosError: number
        maxMetrosError: number
        trabajadores: Map<string, { fueraRango: number; metros: number }>
        supervisores: Set<string>
      }>()

      // Agregación de Supervisores
      const supervisorAggregation = new Map<string, {
        rut: string
        nombre: string
        trabajadoresTotal: Set<string>
        trabajadoresConDesviacion: Set<string>
        totalMarcaciones: number
        totalFueraRango: number
        totalMetros: number
        workersMap: Map<string, {
          totalTurnos: number
          totalMarcas: number
          eventosFueraRango: number
          totalMetrosError: number
          maxMetrosError: number
          turnosDetalle: MarcacionTurnoDetalle[]
          locales: Map<string, { turnos: number; fueraRango: number; metros: number }>
        }>
        localesMap: Map<string, { turnos: number; fueraRango: number; metros: number }>
      }>()

      // Inicializar supervisores de la dotación
      dotacionMap.forEach(worker => {
        const sRut = worker.rutSupervisor || 'SIN_SUPERVISOR'
        const sNom = worker.nombreSupervisor || 'Sin Supervisor Asignado'
        if (!supervisorAggregation.has(sRut)) {
          supervisorAggregation.set(sRut, {
            rut: sRut,
            nombre: sNom,
            trabajadoresTotal: new Set<string>(),
            trabajadoresConDesviacion: new Set<string>(),
            totalMarcaciones: 0,
            totalFueraRango: 0,
            totalMetros: 0,
            workersMap: new Map(),
            localesMap: new Map()
          })
        }
        supervisorAggregation.get(sRut)!.trabajadoresTotal.add(worker.cuerpo)
      })

      // Escanear filas de marcaciones (fila 1 = encabezados)
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return

        const rutVal = extractCellValue(row.getCell(1).value)
        const dvVal = extractCellValue(row.getCell(2).value)
        const nombreVal = extractCellValue(row.getCell(3).value)
        const grupoVal = extractCellValue(row.getCell(4).value)
        const fechaVal = extractCellValue(row.getCell(5).value) // Columna E: Fecha
        const proyectoVal = extractCellValue(row.getCell(6).value)
        const actividadVal = extractCellValue(row.getCell(7).value)
        const toleranciaVal = extractNumeric(row.getCell(8).value) || 100 // Columna H: Tolerancia 100m

        const horaEntradaVal = extractCellValue(row.getCell(9).value)
        const entradaRangoText = extractCellValue(row.getCell(10).value).toUpperCase()
        const errorEntradaMts = extractNumeric(row.getCell(11).value)

        const horaSalidaVal = extractCellValue(row.getCell(12).value)
        const salidaRangoText = extractCellValue(row.getCell(13).value).toUpperCase()
        const errorSalidaMts = extractNumeric(row.getCell(14).value)

        const horasTrabajadasVal = extractCellValue(row.getCell(15).value)

        const cuerpo = cleanRutCuerpo(rutVal)
        if (!cuerpo) return

        if (fechaVal) fechasSet.add(fechaVal)

        // =========================================================================
        // REGLA TÉCNICA OPERACIONAL DE TOLERANCIA (100 METROS):
        // Conforme a la auditoría estricta:
        // - Distancia <= 100m (o <= toleranciaVal) -> CUMPLE LA REGLA
        // - Distancia > 100m -> NO CUMPLE LA REGLA (Desviación fuera de rango)
        // La columna de texto "Marcación dentro del rango" del software proveedor
        // en ocasiones califica marcas con pocos metros (ej. 93m, 84m, 45m) como 'NO',
        // pero la regla técnica establecida y requerida audita:
        // si distancia > tolerancia (100m) => INCUMPLE; si distancia <= 100m => CUMPLE.
        // =========================================================================
        const reglaLimite = toleranciaVal || 100

        const entradaFuera = errorEntradaMts > reglaLimite
        const salidaFuera = errorSalidaMts > reglaLimite
        const cumplioRegla100m = !entradaFuera && !salidaFuera

        let estadoCumplimiento: 'DENTRO DE RANGO' | 'FUERA DE RANGO ENTRADA' | 'FUERA DE RANGO SALIDA' | 'FUERA DE RANGO AMBAS' = 'DENTRO DE RANGO'
        if (entradaFuera && salidaFuera) {
          estadoCumplimiento = 'FUERA DE RANGO AMBAS'
        } else if (entradaFuera) {
          estadoCumplimiento = 'FUERA DE RANGO ENTRADA'
        } else if (salidaFuera) {
          estadoCumplimiento = 'FUERA DE RANGO SALIDA'
        }

        const fueraRangoEnEsteTurno = (entradaFuera ? 1 : 0) + (salidaFuera ? 1 : 0)
        const metrosErrorTurno = (entradaFuera ? errorEntradaMts : 0) + (salidaFuera ? errorSalidaMts : 0)

        // Cruce con Dotación
        const dotInfo = dotacionMap.get(cuerpo)
        const supRut = dotInfo?.rutSupervisor || 'SIN_SUPERVISOR'
        const supNombre = dotInfo?.nombreSupervisor || 'Sin Supervisor Asignado'
        const sucursal = dotInfo?.descSucursal || dotInfo?.sucursal || 'Sin Sucursal'
        const cargo = dotInfo?.cargo || 'MERCADERISTA'
        const telefono = dotInfo?.telefono || ''
        const email = dotInfo?.mail || ''
        const region = dotInfo?.regionLps || ''

        const locName = grupoVal || proyectoVal || 'Local sin nombre'

        const turnoItem: MarcacionTurnoDetalle = {
          fecha: fechaVal,
          local: locName,
          tolerancia: reglaLimite,
          horaEntrada: horaEntradaVal,
          entradaEnRango: !entradaFuera,
          errorEntradaMts: errorEntradaMts,
          horaSalida: horaSalidaVal,
          salidaEnRango: !salidaFuera,
          errorSalidaMts: errorSalidaMts,
          horasTrabajadas: horasTrabajadasVal,
          fueraRangoCount: fueraRangoEnEsteTurno,
          totalMetrosError: metrosErrorTurno,
          cumplioRegla100m,
          estadoCumplimiento
        }

        const record: MarcacionFueraRangoRecord = {
          rut: cuerpo,
          dv: dvVal,
          nombre: dotInfo?.nombreCompleto || nombreVal,
          grupo: grupoVal,
          fecha: fechaVal,
          proyecto: proyectoVal,
          actividad: actividadVal,
          tolerancia: reglaLimite,
          horaEntrada: horaEntradaVal,
          entradaEnRango: !entradaFuera,
          errorEntradaMts: errorEntradaMts,
          horaSalida: horaSalidaVal,
          salidaEnRango: !salidaFuera,
          errorSalidaMts: errorSalidaMts,
          horasTrabajadas: horasTrabajadasVal,
          cumplioRegla100m,
          estadoCumplimiento,
          supervisorRut: supRut,
          supervisorNombre: supNombre,
          sucursal,
          cargo,
          telefono,
          email,
          region
        }

        rawRecords.push(record)

        // 1. Agregación de Trabajador
        if (!workerAggregation.has(cuerpo)) {
          workerAggregation.set(cuerpo, {
            cuerpo,
            dv: dvVal,
            nombreFr: nombreVal,
            totalTurnos: 0,
            totalMarcas: 0,
            eventosFueraRango: 0,
            totalMetrosError: 0,
            maxMetrosError: 0,
            turnosDetalle: [],
            localesDetalle: new Map()
          })
        }
        const wAgg = workerAggregation.get(cuerpo)!
        wAgg.totalTurnos += 1
        wAgg.totalMarcas += 2
        wAgg.eventosFueraRango += fueraRangoEnEsteTurno
        wAgg.totalMetrosError += metrosErrorTurno
        wAgg.maxMetrosError = Math.max(wAgg.maxMetrosError, entradaFuera ? errorEntradaMts : 0, salidaFuera ? errorSalidaMts : 0)
        wAgg.turnosDetalle.push(turnoItem)

        if (!wAgg.localesDetalle.has(locName)) {
          wAgg.localesDetalle.set(locName, { turnos: 0, fueraRango: 0, metros: 0 })
        }
        const wLoc = wAgg.localesDetalle.get(locName)!
        wLoc.turnos += 1
        wLoc.fueraRango += fueraRangoEnEsteTurno
        wLoc.metros += metrosErrorTurno

        // 2. Agregación de Local Crítico
        if (!localAggregation.has(locName)) {
          localAggregation.set(locName, {
            local: locName,
            totalTurnos: 0,
            totalMarcas: 0,
            eventosFueraRango: 0,
            totalMetrosError: 0,
            maxMetrosError: 0,
            trabajadores: new Map(),
            supervisores: new Set<string>()
          })
        }
        const lAgg = localAggregation.get(locName)!
        lAgg.totalTurnos += 1
        lAgg.totalMarcas += 2
        if (supNombre) lAgg.supervisores.add(supNombre)
        lAgg.eventosFueraRango += fueraRangoEnEsteTurno
        lAgg.totalMetrosError += metrosErrorTurno
        lAgg.maxMetrosError = Math.max(lAgg.maxMetrosError, entradaFuera ? errorEntradaMts : 0, salidaFuera ? errorSalidaMts : 0)

        if (!lAgg.trabajadores.has(cuerpo)) {
          lAgg.trabajadores.set(cuerpo, { fueraRango: 0, metros: 0 })
        }
        const lTrab = lAgg.trabajadores.get(cuerpo)!
        lTrab.fueraRango += fueraRangoEnEsteTurno
        lTrab.metros += metrosErrorTurno

        // 3. Agregación de Supervisor y Jerarquía
        if (!supervisorAggregation.has(supRut)) {
          supervisorAggregation.set(supRut, {
            rut: supRut,
            nombre: supNombre,
            trabajadoresTotal: new Set<string>(),
            trabajadoresConDesviacion: new Set<string>(),
            totalMarcaciones: 0,
            totalFueraRango: 0,
            totalMetros: 0,
            workersMap: new Map(),
            localesMap: new Map()
          })
        }
        const sAgg = supervisorAggregation.get(supRut)!
        sAgg.trabajadoresTotal.add(cuerpo)
        sAgg.totalMarcaciones += 2
        sAgg.totalFueraRango += fueraRangoEnEsteTurno
        sAgg.totalMetros += metrosErrorTurno
        if (fueraRangoEnEsteTurno > 0) {
          sAgg.trabajadoresConDesviacion.add(cuerpo)
        }

        if (!sAgg.workersMap.has(cuerpo)) {
          sAgg.workersMap.set(cuerpo, {
            totalTurnos: 0,
            totalMarcas: 0,
            eventosFueraRango: 0,
            totalMetrosError: 0,
            maxMetrosError: 0,
            turnosDetalle: [],
            locales: new Map()
          })
        }
        const sWork = sAgg.workersMap.get(cuerpo)!
        sWork.totalTurnos += 1
        sWork.totalMarcas += 2
        sWork.eventosFueraRango += fueraRangoEnEsteTurno
        sWork.totalMetrosError += metrosErrorTurno
        sWork.maxMetrosError = Math.max(sWork.maxMetrosError, entradaFuera ? errorEntradaMts : 0, salidaFuera ? errorSalidaMts : 0)
        sWork.turnosDetalle.push(turnoItem)

        if (!sWork.locales.has(locName)) {
          sWork.locales.set(locName, { turnos: 0, fueraRango: 0, metros: 0 })
        }
        const swLoc = sWork.locales.get(locName)!
        swLoc.turnos += 1
        swLoc.fueraRango += fueraRangoEnEsteTurno
        swLoc.metros += metrosErrorTurno

        if (!sAgg.localesMap.has(locName)) {
          sAgg.localesMap.set(locName, { turnos: 0, fueraRango: 0, metros: 0 })
        }
        const sLoc = sAgg.localesMap.get(locName)!
        sLoc.turnos += 1
        sLoc.fueraRango += fueraRangoEnEsteTurno
        sLoc.metros += metrosErrorTurno
      })

      progressPercent.value = 85
      processingStatus.value = 'Calculando métricas jerárquicas y detalle cronológico por fecha...'

      const sortedFechas = Array.from(fechasSet).sort()

      // Consolidar Supervisores
      const supervisoresMetrics: SupervisorMetric[] = Array.from(supervisorAggregation.values())
        .map(s => {
          const tasa = s.totalMarcaciones > 0 ? (s.totalFueraRango / s.totalMarcaciones) * 100 : 0
          const prom = s.totalFueraRango > 0 ? s.totalMetros / s.totalFueraRango : 0
          let semaforo: 'green' | 'yellow' | 'red' = 'green'
          if (tasa > 5.0) semaforo = 'red'
          else if (tasa > 2.0) semaforo = 'yellow'

          const trabajadoresList: SupervisorWorkerSummary[] = Array.from(s.workersMap.entries()).map(([cuerpo, sw]) => {
            const dot = dotacionMap.get(cuerpo)
            const localesArr = Array.from(sw.locales.entries()).map(([local, st]) => ({
              local,
              turnos: st.turnos,
              fueraRango: st.fueraRango,
              metros: st.metros
            })).sort((a, b) => b.fueraRango - a.fueraRango || b.turnos - a.turnos)

            const fechasTrabajadas = Array.from(new Set(sw.turnosDetalle.map(t => t.fecha))).sort()

            return {
              cuerpo,
              rutCompleto: dot?.rutCompleto || cuerpo,
              nombre: dot?.nombreCompleto || 'Colaborador',
              cargo: dot?.cargo || 'MERCADERISTA',
              sucursal: dot?.descSucursal || dot?.sucursal || 'Sin Sucursal',
              totalTurnos: sw.totalTurnos,
              totalMarcas: sw.totalMarcas,
              eventosFueraRango: sw.eventosFueraRango,
              tasaDesviacion: sw.totalMarcas > 0 ? (sw.eventosFueraRango / sw.totalMarcas) * 100 : 0,
              totalMetrosError: sw.totalMetrosError,
              maxMetrosError: sw.maxMetrosError,
              turnosDetalle: sw.turnosDetalle.sort((a, b) => a.fecha.localeCompare(b.fecha)),
              fechasEvaluadas: fechasTrabajadas,
              locales: localesArr
            }
          }).sort((a, b) => b.eventosFueraRango - a.eventosFueraRango || b.totalTurnos - a.totalTurnos)

          const localesSupervisados = Array.from(s.localesMap.entries()).map(([local, st]) => ({
            local,
            turnos: st.turnos,
            fueraRango: st.fueraRango,
            metros: st.metros
          })).sort((a, b) => b.fueraRango - a.fueraRango || b.metros - a.metros)

          return {
            rut: s.rut,
            nombre: s.nombre,
            dotacionTotal: s.trabajadoresTotal.size,
            trabajadoresConDesviacion: s.trabajadoresConDesviacion.size,
            totalMarcaciones: s.totalMarcaciones,
            totalFueraRango: s.totalFueraRango,
            totalMetrosDesviacion: s.totalMetros,
            promedioMetrosDesviacion: prom,
            tasaDesviacion: tasa,
            semaforo,
            trabajadores: trabajadoresList,
            localesSupervisados
          }
        })
        .sort((a, b) => b.totalFueraRango - a.totalFueraRango || b.totalMetrosDesviacion - a.totalMetrosDesviacion)

      // Consolidar Críticos y Ejemplares
      const trabajadoresCriticos: TrabajadorCriticoMetric[] = []
      const trabajadoresEjemplares: TrabajadorEjemplarMetric[] = []

      workerAggregation.forEach((w, cuerpo) => {
        const dotInfo = dotacionMap.get(cuerpo)
        const rutCompleto = dotInfo?.rutCompleto || (w.dv ? `${cuerpo}-${w.dv}` : cuerpo)
        const nombre = dotInfo?.nombreCompleto || w.nombreFr
        const supRut = dotInfo?.rutSupervisor || 'SIN_SUPERVISOR'
        const supNombre = dotInfo?.nombreSupervisor || 'Sin Supervisor Asignado'
        const sucursal = dotInfo?.descSucursal || dotInfo?.sucursal || 'Sin Sucursal'
        const cargo = dotInfo?.cargo || 'MERCADERISTA'

        const localesDetalle = Array.from(w.localesDetalle.entries()).map(([local, st]) => ({
          local,
          turnos: st.turnos,
          fueraRango: st.fueraRango,
          metros: st.metros
        })).sort((a, b) => b.fueraRango - a.fueraRango || b.turnos - a.turnos)

        const sortedLocalesNames = localesDetalle.map(e => e.local)
        const sortedTurnos = w.turnosDetalle.sort((a, b) => a.fecha.localeCompare(b.fecha))

        if (w.eventosFueraRango > 0) {
          const tasa = (w.eventosFueraRango / w.totalMarcas) * 100
          trabajadoresCriticos.push({
            cuerpo,
            dv: w.dv,
            rutCompleto,
            nombre,
            supervisorRut: supRut,
            supervisorNombre: supNombre,
            sucursal,
            cargo,
            totalTurnos: w.totalTurnos,
            totalMarcas: w.totalMarcas,
            eventosFueraRango: w.eventosFueraRango,
            tasaDesviacion: tasa,
            totalMetrosError: w.totalMetrosError,
            maxMetrosError: w.maxMetrosError,
            promedioMetrosError: w.totalMetrosError / w.eventosFueraRango,
            localesFrecuentes: sortedLocalesNames,
            localesDetalle,
            turnosDetalle: sortedTurnos
          })
        } else {
          trabajadoresEjemplares.push({
            cuerpo,
            dv: w.dv,
            rutCompleto,
            nombre,
            supervisorRut: supRut,
            supervisorNombre: supNombre,
            sucursal,
            cargo,
            totalTurnos: w.totalTurnos,
            totalMarcas: w.totalMarcas,
            cumplimiento: 100,
            localesFrecuentes: sortedLocalesNames,
            turnosDetalle: sortedTurnos
          })
        }
      })

      trabajadoresCriticos.sort((a, b) => b.eventosFueraRango - a.eventosFueraRango || b.totalMetrosError - a.totalMetrosError)
      trabajadoresEjemplares.sort((a, b) => b.totalTurnos - a.totalTurnos)

      // Consolidar Locales
      const localesCriticos: LocalCriticoMetric[] = Array.from(localAggregation.values())
        .map(l => {
          const tasa = l.totalMarcas > 0 ? (l.eventosFueraRango / l.totalMarcas) * 100 : 0
          const prom = l.eventosFueraRango > 0 ? l.totalMetrosError / l.eventosFueraRango : 0

          const parts = l.local.split('*')
          const cadena = parts[0]?.trim() || l.local
          const direccion = parts[1]?.trim() || ''
          const comuna = parts[2]?.trim() || ''

          const trabajadoresDetalle = Array.from(l.trabajadores.entries()).map(([cuerpo, st]) => {
            const dot = dotacionMap.get(cuerpo)
            return {
              rutCompleto: dot?.rutCompleto || cuerpo,
              nombre: dot?.nombreCompleto || 'Colaborador',
              supervisor: dot?.nombreSupervisor || 'Sin Supervisor Asignado',
              fueraRango: st.fueraRango,
              metros: st.metros
            }
          }).sort((a, b) => b.fueraRango - a.fueraRango)

          return {
            local: l.local,
            sucursalOZona: direccion || l.local,
            cadena,
            direccion,
            comuna,
            totalTurnos: l.totalTurnos,
            totalMarcas: l.totalMarcas,
            eventosFueraRango: l.eventosFueraRango,
            tasaDesviacion: tasa,
            totalMetrosError: l.totalMetrosError,
            maxMetrosError: l.maxMetrosError,
            promedioMetrosError: prom,
            trabajadoresAfectados: l.trabajadores.size,
            trabajadoresDetalle,
            supervisoresInvolucrados: Array.from(l.supervisores)
          }
        })
        .filter(l => l.eventosFueraRango > 0)
        .sort((a, b) => b.eventosFueraRango - a.eventosFueraRango || b.totalMetrosError - a.totalMetrosError)

      const totalTurnosEvaluados = rawRecords.length
      const totalMarcacionesEvaluadas = totalTurnosEvaluados * 2
      const totalFueraRango = rawRecords.reduce((acc, r) => acc + (r.entradaEnRango ? 0 : 1) + (r.salidaEnRango ? 0 : 1), 0)
      const totalMetrosNacional = rawRecords.reduce((acc, r) => acc + r.errorEntradaMts + r.errorSalidaMts, 0)
      const tasaNacionalDesviacion = totalMarcacionesEvaluadas > 0 ? (totalFueraRango / totalMarcacionesEvaluadas) * 100 : 0

      const analysis: FueraRangoAnalysisResult = {
        totalTurnosEvaluados,
        totalMarcacionesEvaluadas,
        totalFueraRango,
        tasaNacionalDesviacion,
        totalMetrosNacional,
        fechasPresentes: sortedFechas,
        supervisores: supervisoresMetrics,
        trabajadoresCriticos,
        trabajadoresEjemplares,
        localesCriticos,
        totalTrabajadoresEvaluados: workerAggregation.size,
        totalEjemplares: trabajadoresEjemplares.length,
        totalCriticos: trabajadoresCriticos.length
      }

      progressPercent.value = 100
      processingStatus.value = '¡Análisis cronológico y jerárquico completado!'

      return { rawRecords, analysis }
    } catch (err: any) {
      errorMessage.value = `Error procesando fuera de rango: ${err.message}`
      throw err
    } finally {
      isProcessing.value = false
    }
  }

  // 3. Generación y Descarga de Excel Ejecutivo con ExcelJS de Alta Fidelidad
  const downloadExecutiveExcel = async (
    analysis: FueraRangoAnalysisResult,
    rawRecords: MarcacionFueraRangoRecord[]
  ) => {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'SmartReport Enterprise'
    workbook.created = new Date()

    const primaryDark = '0B192C'
    const headerBlue = '1E3E62'
    const subHeaderNavy = '2A4E78'
    const zebraLight = 'F8FAFC'
    const borderGray = 'CBD5E1'
    const alertRed = 'DC2626'
    const successGreen = '16A34A'
    const amberAlert = 'D97706'

    // ==========================================
    // HOJA 1: AUDITORÍA CRONOLÓGICA DETALLADA (CON FECHAS Y REGLA TÉCNICA 100M)
    // ==========================================
    const wsDaily = workbook.addWorksheet('Auditoría Detallada (Fechas)', {
      views: [{ showGridLines: true }]
    })

    wsDaily.mergeCells('A1:O1')
    const tCell = wsDaily.getCell('A1')
    tCell.value = 'AUDITORÍA CRONOLÓGICA DIARIA: CUMPLIMIENTO REGLA TÉCNICA 100 METROS'
    tCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
    tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: primaryDark } }
    tCell.alignment = { vertical: 'middle', horizontal: 'center' }
    wsDaily.getRow(1).height = 32

    wsDaily.mergeCells('A2:O2')
    const sCell = wsDaily.getCell('A2')
    sCell.value = `Total Turnos: ${analysis.totalTurnosEvaluados.toLocaleString('es-CL')} | Tolerancia: 100 Metros | Marcas Fuera de Rango: ${analysis.totalFueraRango.toLocaleString('es-CL')} | Tasa: ${analysis.tasaNacionalDesviacion.toFixed(1)}% | Desviación Total: ${(analysis.totalMetrosNacional / 1000).toFixed(1)} km`
    sCell.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF334155' } }
    sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
    sCell.alignment = { vertical: 'middle', horizontal: 'center' }
    wsDaily.getRow(2).height = 20

    const dailyHeaders = [
      'Fecha Turno',
      'RUT Colaborador',
      'Nombre Trabajador',
      'Cargo',
      'Supervisor a Cargo',
      'Punto de Venta / Local',
      'Hora Entrada',
      'Entrada en Rango',
      'Dist. Entrada (mts)',
      'Hora Salida',
      'Salida en Rango',
      'Dist. Salida (mts)',
      'Horas Turno',
      'Cumple Regla 100m',
      'Diagnóstico Técnico'
    ]
    const hRowDaily = wsDaily.getRow(4)
    hRowDaily.values = dailyHeaders
    hRowDaily.height = 26
    hRowDaily.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerBlue } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        top: { style: 'thin', color: { argb: borderGray } },
        bottom: { style: 'medium', color: { argb: primaryDark } },
        left: { style: 'thin', color: { argb: borderGray } },
        right: { style: 'thin', color: { argb: borderGray } }
      }
    })

    let dIdx = 5
    rawRecords.forEach((r, idx) => {
      const row = wsDaily.getRow(dIdx)
      row.values = [
        r.fecha,
        r.rut,
        r.nombre,
        r.cargo,
        r.supervisorNombre,
        r.grupo,
        r.horaEntrada,
        r.entradaEnRango ? 'CUMPLE' : 'NO CUMPLE',
        r.errorEntradaMts,
        r.horaSalida,
        r.salidaEnRango ? 'CUMPLE' : 'NO CUMPLE',
        r.errorSalidaMts,
        r.horasTrabajadas,
        r.cumplioRegla100m ? 'CUMPLE REGLA' : 'NO CUMPLE REGLA',
        r.estadoCumplimiento
      ]
      row.height = 19
      const bgColor = idx % 2 === 0 ? 'FFFFFFFF' : zebraLight

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 9 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
        cell.border = {
          bottom: { style: 'thin', color: { argb: borderGray } },
          left: { style: 'thin', color: { argb: borderGray } },
          right: { style: 'thin', color: { argb: borderGray } }
        }

        if (colNum === 1 || colNum === 2 || colNum === 7 || colNum === 10 || colNum === 13) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else if (colNum === 8 || colNum === 11 || colNum === 14) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          const val = String(cell.value)
          if (val.includes('NO CUMPLE')) {
            cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: alertRed } }
          } else {
            cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: successGreen } }
          }
        } else if (colNum === 9 || colNum === 12) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '#,##0'
          const num = Number(cell.value)
          if (num > 100) {
            cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: alertRed } }
          }
        } else if (colNum === 15) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          const val = String(cell.value)
          if (val === 'DENTRO DE RANGO') {
            cell.font = { name: 'Calibri', size: 8.5, color: { argb: successGreen } }
          } else if (val === 'FUERA DE RANGO AMBAS') {
            cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: alertRed } }
          } else {
            cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: amberAlert } }
          }
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        }
      })
      dIdx++
    })

    wsDaily.columns = [
      { width: 14 },
      { width: 16 },
      { width: 32 },
      { width: 18 },
      { width: 30 },
      { width: 42 },
      { width: 13 },
      { width: 16 },
      { width: 16 },
      { width: 13 },
      { width: 16 },
      { width: 16 },
      { width: 13 },
      { width: 18 },
      { width: 24 }
    ]

    // ==========================================
    // HOJA 2: JERARQUÍA DETALLADA (SUPERVISOR > TRABAJADOR > FECHA & TURNO)
    // ==========================================
    const wsHier = workbook.addWorksheet('Jerarquía Supervisión', {
      views: [{ showGridLines: true }]
    })

    wsHier.mergeCells('A1:O1')
    const tHier = wsHier.getCell('A1')
    tHier.value = 'DESGLOSE OPERACIONAL JERÁRQUICO: SUPERVISOR > TRABAJADOR > FECHAS DE MARCACIÓN'
    tHier.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
    tHier.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: primaryDark } }
    tHier.alignment = { vertical: 'middle', horizontal: 'center' }
    wsHier.getRow(1).height = 32

    wsHier.mergeCells('A2:O2')
    const sHier = wsHier.getCell('A2')
    sHier.value = 'Estructura tipo acordeón multinivel con auditoría de cumplimiento de la regla técnica de 100m en Entrada y Salida'
    sHier.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF334155' } }
    sHier.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
    sHier.alignment = { vertical: 'middle', horizontal: 'center' }
    wsHier.getRow(2).height = 20

    const hierHeaders = [
      'Nivel Jerárquico',
      'Supervisor / Responsable',
      'RUT Colaborador',
      'Nombre Trabajador',
      'Cargo',
      'Sucursal Base',
      'Fecha Turno',
      'Punto de Venta / Local Auditado',
      'Hora Entrada',
      'Entrada en Rango',
      'Dist. Entrada (mts)',
      'Hora Salida',
      'Salida en Rango',
      'Dist. Salida (mts)',
      'Cumple Regla 100m'
    ]
    const hRowHier = wsHier.getRow(4)
    hRowHier.values = hierHeaders
    hRowHier.height = 26
    hRowHier.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerBlue } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        top: { style: 'thin', color: { argb: borderGray } },
        bottom: { style: 'medium', color: { argb: primaryDark } },
        left: { style: 'thin', color: { argb: borderGray } },
        right: { style: 'thin', color: { argb: borderGray } }
      }
    })

    let hIdx = 5
    analysis.supervisores.forEach(sup => {
      // Fila Nivel 1: SUPERVISOR
      const supRow = wsHier.getRow(hIdx)
      supRow.values = [
        'SUPERVISOR',
        sup.nombre,
        sup.rut,
        `(${sup.dotacionTotal} Colaboradores Asignados | ${sup.trabajadores.length} en Marcaciones)`,
        '',
        '',
        `${sup.totalMarcaciones / 2} Turnos`,
        `${sup.localesSupervisados.length} Locales con Presencia`,
        '',
        `${sup.totalFueraRango} Marcas Fuera Rango`,
        sup.totalMetrosDesviacion,
        '',
        `Tasa Falla: ${sup.tasaDesviacion.toFixed(1)}%`,
        '',
        sup.semaforo === 'red' ? 'CRÍTICO' : sup.semaforo === 'yellow' ? 'ALERTA' : 'ÓPTIMO'
      ]
      supRow.height = 24
      supRow.eachCell((c, colNum) => {
        c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: subHeaderNavy } }
        c.border = {
          top: { style: 'medium', color: { argb: primaryDark } },
          bottom: { style: 'thin', color: { argb: primaryDark } }
        }
        if (colNum === 11) {
          c.numFmt = '#,##0'
          c.alignment = { vertical: 'middle', horizontal: 'right' }
        } else {
          c.alignment = { vertical: 'middle', horizontal: colNum === 2 || colNum === 4 || colNum === 8 ? 'left' : 'center' }
        }
      })
      hIdx++

      // Filas Nivel 2 y 3: TRABAJADOR Y SUS TURNOS POR FECHA
      sup.trabajadores.forEach(w => {
        w.turnosDetalle.forEach((t, tIdx) => {
          const row = wsHier.getRow(hIdx)
          row.values = [
            tIdx === 0 ? 'TRABAJADOR' : '   TURNO',
            sup.nombre,
            tIdx === 0 ? w.rutCompleto : '',
            tIdx === 0 ? w.nombre : '',
            tIdx === 0 ? w.cargo : '',
            tIdx === 0 ? w.sucursal : '',
            t.fecha,
            t.local,
            t.horaEntrada,
            t.entradaEnRango ? 'CUMPLE' : 'NO CUMPLE',
            t.errorEntradaMts,
            t.horaSalida,
            t.salidaEnRango ? 'CUMPLE' : 'NO CUMPLE',
            t.errorSalidaMts,
            t.cumplioRegla100m ? 'CUMPLE REGLA' : 'NO CUMPLE REGLA'
          ]
          row.height = 20

          const isWorkerHeaderRow = tIdx === 0
          const bgColor = isWorkerHeaderRow ? 'FFF1F5F9' : (hIdx % 2 === 0 ? 'FFFFFFFF' : zebraLight)

          row.eachCell((cell, colNum) => {
            cell.font = { name: 'Calibri', size: 9, bold: isWorkerHeaderRow && (colNum === 3 || colNum === 4) }
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
            cell.border = {
              top: isWorkerHeaderRow ? { style: 'thin', color: { argb: 'FF94A3B8' } } : undefined,
              bottom: { style: 'thin', color: { argb: borderGray } },
              left: { style: 'thin', color: { argb: borderGray } },
              right: { style: 'thin', color: { argb: borderGray } }
            }

            if (colNum === 1) {
              cell.alignment = { vertical: 'middle', horizontal: 'left' }
              cell.font = { name: 'Calibri', size: 8, bold: isWorkerHeaderRow, color: { argb: isWorkerHeaderRow ? 'FF0F172A' : 'FF64748B' } }
            } else if (colNum === 3 || colNum === 7 || colNum === 9 || colNum === 12) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
            } else if (colNum === 10 || colNum === 13) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
              const val = String(cell.value)
              if (val.includes('NO CUMPLE')) {
                cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: alertRed } }
              } else {
                cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: successGreen } }
              }
            } else if (colNum === 11 || colNum === 14) {
              cell.alignment = { vertical: 'middle', horizontal: 'right' }
              cell.numFmt = '#,##0'
              const num = Number(cell.value)
              if (num > 100) {
                cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: alertRed } }
              }
            } else if (colNum === 15) {
              cell.alignment = { vertical: 'middle', horizontal: 'center' }
              const val = String(cell.value)
              if (val.includes('NO CUMPLE')) {
                cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: alertRed } }
              } else {
                cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: successGreen } }
              }
            } else {
              cell.alignment = { vertical: 'middle', horizontal: 'left' }
            }
          })
          hIdx++
        })
      })
    })

    wsHier.columns = [
      { width: 16 },
      { width: 32 },
      { width: 16 },
      { width: 34 },
      { width: 20 },
      { width: 18 },
      { width: 14 },
      { width: 42 },
      { width: 13 },
      { width: 16 },
      { width: 16 },
      { width: 13 },
      { width: 16 },
      { width: 16 },
      { width: 20 }
    ]

    // ==========================================
    // HOJA 3: RESUMEN SUPERVISORES
    // ==========================================
    const wsSup = workbook.addWorksheet('Resumen Supervisores', {
      views: [{ showGridLines: true }]
    })

    wsSup.mergeCells('A1:I1')
    const titleSup = wsSup.getCell('A1')
    titleSup.value = 'TABLA RESUMEN POR SUPERVISOR A CARGO'
    titleSup.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
    titleSup.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: primaryDark } }
    titleSup.alignment = { vertical: 'middle', horizontal: 'center' }
    wsSup.getRow(1).height = 30

    const supHeaders = [
      'RUT Supervisor',
      'Nombre del Supervisor',
      'Dotación Asignada',
      'Trabajadores con Desviación',
      'Marcaciones Totales',
      'Eventos Fuera de Rango',
      'Tasa de Desviación %',
      'Metros Totales Error',
      'Promedio Metros / Evento'
    ]
    const headerRowSup = wsSup.getRow(3)
    headerRowSup.values = supHeaders
    headerRowSup.height = 25
    headerRowSup.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerBlue } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        top: { style: 'thin', color: { argb: borderGray } },
        bottom: { style: 'medium', color: { argb: primaryDark } },
        left: { style: 'thin', color: { argb: borderGray } },
        right: { style: 'thin', color: { argb: borderGray } }
      }
    })

    let rSupIdx = 4
    analysis.supervisores.forEach((sup, idx) => {
      const row = wsSup.getRow(rSupIdx)
      row.values = [
        sup.rut,
        sup.nombre,
        sup.dotacionTotal,
        sup.trabajadoresConDesviacion,
        sup.totalMarcaciones,
        sup.totalFueraRango,
        (sup.tasaDesviacion / 100),
        sup.totalMetrosDesviacion,
        Math.round(sup.promedioMetrosDesviacion)
      ]
      row.height = 20
      const bgColor = idx % 2 === 0 ? 'FFFFFFFF' : zebraLight

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 9.5 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
        cell.border = {
          bottom: { style: 'thin', color: { argb: borderGray } },
          left: { style: 'thin', color: { argb: borderGray } },
          right: { style: 'thin', color: { argb: borderGray } }
        }
        if (colNum === 1 || colNum === 3 || colNum === 4 || colNum === 5 || colNum === 6) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else if (colNum === 2) {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        } else if (colNum === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '0.0%'
          if (sup.tasaDesviacion > 5.0) {
            cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: alertRed } }
          }
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '#,##0'
        }
      })
      rSupIdx++
    })

    const totalRowSup = wsSup.getRow(rSupIdx)
    totalRowSup.values = [
      'TOTAL GENERAL',
      '',
      analysis.supervisores.reduce((a, b) => a + b.dotacionTotal, 0),
      analysis.supervisores.reduce((a, b) => a + b.trabajadoresConDesviacion, 0),
      analysis.totalMarcacionesEvaluadas,
      analysis.totalFueraRango,
      (analysis.tasaNacionalDesviacion / 100),
      analysis.totalMetrosNacional,
      Math.round(analysis.totalFueraRango > 0 ? analysis.totalMetrosNacional / analysis.totalFueraRango : 0)
    ]
    totalRowSup.height = 24
    totalRowSup.eachCell((cell, colNum) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: primaryDark } }
      if (colNum === 7) cell.numFmt = '0.0%'
      else if (colNum >= 3) cell.numFmt = '#,##0'
    })
    wsSup.mergeCells(`A${rSupIdx}:B${rSupIdx}`)

    wsSup.columns = [
      { width: 16 },
      { width: 36 },
      { width: 16 },
      { width: 22 },
      { width: 18 },
      { width: 20 },
      { width: 18 },
      { width: 18 },
      { width: 22 }
    ]

    // ==========================================
    // HOJA 4: PERSONAL CRÍTICO
    // ==========================================
    const wsCrit = workbook.addWorksheet('Personal Crítico', {
      views: [{ showGridLines: true }]
    })

    wsCrit.mergeCells('A1:J1')
    const titleCrit = wsCrit.getCell('A1')
    titleCrit.value = 'RANKING DE PERSONAL CON MAYOR DESVIACIÓN OPERACIONAL'
    titleCrit.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
    titleCrit.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF991B1B' } }
    titleCrit.alignment = { vertical: 'middle', horizontal: 'center' }
    wsCrit.getRow(1).height = 32

    const critHeaders = [
      'RUT Colaborador',
      'Nombre Completo',
      'Cargo',
      'Sucursal Base',
      'Supervisor Asignado',
      'Local Principal Auditado',
      'Turnos Evaluados',
      'Eventos Fuera de Rango',
      'Tasa Falla %',
      'Metros Totales Desviación'
    ]
    const headerRowCrit = wsCrit.getRow(3)
    headerRowCrit.values = critHeaders
    headerRowCrit.height = 25
    headerRowCrit.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB91C1C' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        bottom: { style: 'medium', color: { argb: 'FF7F1D1D' } },
        top: { style: 'thin', color: { argb: borderGray } },
        left: { style: 'thin', color: { argb: borderGray } },
        right: { style: 'thin', color: { argb: borderGray } }
      }
    })

    let rCritIdx = 4
    analysis.trabajadoresCriticos.forEach((w, idx) => {
      const row = wsCrit.getRow(rCritIdx)
      row.values = [
        w.rutCompleto,
        w.nombre,
        w.cargo,
        w.sucursal,
        w.supervisorNombre,
        w.localesFrecuentes[0] || 'Sin local',
        w.totalTurnos,
        w.eventosFueraRango,
        (w.tasaDesviacion / 100),
        w.totalMetrosError
      ]
      row.height = 19
      const bgColor = idx % 2 === 0 ? 'FFFFFFFF' : zebraLight

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 9.5 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
        cell.border = {
          bottom: { style: 'thin', color: { argb: borderGray } },
          left: { style: 'thin', color: { argb: borderGray } },
          right: { style: 'thin', color: { argb: borderGray } }
        }
        if (colNum === 1 || colNum === 7 || colNum === 8) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else if (colNum === 9) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '0.0%'
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: alertRed } }
        } else if (colNum === 10) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '#,##0'
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        }
      })
      rCritIdx++
    })

    wsCrit.columns = [
      { width: 16 },
      { width: 34 },
      { width: 18 },
      { width: 22 },
      { width: 32 },
      { width: 42 },
      { width: 16 },
      { width: 20 },
      { width: 16 },
      { width: 22 }
    ]

    // ==========================================
    // HOJA 5: LOCALES CRÍTICOS
    // ==========================================
    const wsLoc = workbook.addWorksheet('Locales Críticos', {
      views: [{ showGridLines: true }]
    })

    wsLoc.mergeCells('A1:G1')
    const titleLoc = wsLoc.getCell('A1')
    titleLoc.value = 'PUNTOS DE VENTA CRÍTICOS Y PERSONAL ASIGNADO'
    titleLoc.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
    titleLoc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC2410C' } }
    titleLoc.alignment = { vertical: 'middle', horizontal: 'center' }
    wsLoc.getRow(1).height = 32

    const locHeaders = [
      'Local / Punto de Venta',
      'Supervisores con Cobertura',
      'Trabajadores Asignados',
      'Turnos Registrados',
      'Marcas Fuera de Rango',
      'Tasa de Incidencia %',
      'Metros Totales Error'
    ]
    const headerRowLoc = wsLoc.getRow(3)
    headerRowLoc.values = locHeaders
    headerRowLoc.height = 25
    headerRowLoc.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEA580C' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        bottom: { style: 'medium', color: { argb: 'FF9A3412' } },
        top: { style: 'thin', color: { argb: borderGray } },
        left: { style: 'thin', color: { argb: borderGray } },
        right: { style: 'thin', color: { argb: borderGray } }
      }
    })

    let rLocIdx = 4
    analysis.localesCriticos.slice(0, 100).forEach((loc, idx) => {
      const row = wsLoc.getRow(rLocIdx)
      row.values = [
        loc.local,
        loc.supervisoresInvolucrados.join(', '),
        loc.trabajadoresAfectados,
        loc.totalTurnos,
        loc.eventosFueraRango,
        (loc.tasaDesviacion / 100),
        loc.totalMetrosError
      ]
      row.height = 19
      const bgColor = idx % 2 === 0 ? 'FFFFFFFF' : zebraLight

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 9.5 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
        cell.border = {
          bottom: { style: 'thin', color: { argb: borderGray } },
          left: { style: 'thin', color: { argb: borderGray } },
          right: { style: 'thin', color: { argb: borderGray } }
        }
        if (colNum === 3 || colNum === 4 || colNum === 5) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else if (colNum === 6) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '0.0%'
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: alertRed } }
        } else if (colNum === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' }
          cell.numFmt = '#,##0'
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        }
      })
      rLocIdx++
    })

    wsLoc.columns = [
      { width: 45 },
      { width: 35 },
      { width: 20 },
      { width: 18 },
      { width: 22 },
      { width: 18 },
      { width: 22 }
    ]

    // ==========================================
    // HOJA 6: PERSONAL EJEMPLAR
    // ==========================================
    const wsEjem = workbook.addWorksheet('Personal Ejemplar', {
      views: [{ showGridLines: true }]
    })

    wsEjem.mergeCells('A1:G1')
    const titleEjem = wsEjem.getCell('A1')
    titleEjem.value = 'CUADRO DE HONOR: COLABORADORES CON 100% CUMPLIMIENTO EN RANGO'
    titleEjem.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }
    titleEjem.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF15803D' } }
    titleEjem.alignment = { vertical: 'middle', horizontal: 'center' }
    wsEjem.getRow(1).height = 32

    const ejemHeaders = [
      'RUT Colaborador',
      'Nombre Completo',
      'Cargo',
      'Sucursal',
      'Supervisor Asignado',
      'Turnos Registrados',
      'Cumplimiento'
    ]
    const headerRowEjem = wsEjem.getRow(3)
    headerRowEjem.values = ejemHeaders
    headerRowEjem.height = 25
    headerRowEjem.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16A34A' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
      cell.border = {
        bottom: { style: 'medium', color: { argb: 'FF14532D' } },
        top: { style: 'thin', color: { argb: borderGray } },
        left: { style: 'thin', color: { argb: borderGray } },
        right: { style: 'thin', color: { argb: borderGray } }
      }
    })

    let rEjemIdx = 4
    analysis.trabajadoresEjemplares.forEach((w, idx) => {
      const row = wsEjem.getRow(rEjemIdx)
      row.values = [
        w.rutCompleto,
        w.nombre,
        w.cargo,
        w.sucursal,
        w.supervisorNombre,
        w.totalTurnos,
        '100% EFECTIVO'
      ]
      row.height = 19
      const bgColor = idx % 2 === 0 ? 'FFFFFFFF' : zebraLight

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 9.5 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } }
        cell.border = {
          bottom: { style: 'thin', color: { argb: borderGray } },
          left: { style: 'thin', color: { argb: borderGray } },
          right: { style: 'thin', color: { argb: borderGray } }
        }
        if (colNum === 1 || colNum === 6) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else if (colNum === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: successGreen } }
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        }
      })
      rEjemIdx++
    })

    wsEjem.columns = [
      { width: 16 },
      { width: 34 },
      { width: 18 },
      { width: 22 },
      { width: 32 },
      { width: 18 },
      { width: 18 }
    ]

    const excelBuffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    })
    const dateStr = new Date().toISOString().split('T')[0]
    saveAs(blob, `Reporte_Marcaciones_Fuera_de_Rango_Consolidado_${dateStr}.xlsx`)
  }

  return {
    isProcessing,
    processingStatus,
    progressPercent,
    errorMessage,
    parseDotacionFile,
    processFueraRangoAndCross,
    downloadExecutiveExcel
  }
}
