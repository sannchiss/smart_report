import ExcelJS from 'exceljs'
import saveAs from 'file-saver'
import {
  normalizePersonKey,
  getTrafficLightStatus,
  type TeamCoreTransformedTable,
  type GestorDayDetail
} from '~/composables/useTeamCoreProcessor'
import {
  MERCADERISTAS_MASTER_CATALOG,
  type MercaderistaMasterItem
} from '~/utils/mercaderistasMaster'

export interface MercaderistaAuditRow {
  usuario: string
  zona: string
  subgerente: string
  sucursal: string
  cadena: string
  userJefeGestor: string
  nombreCompletoGestor: string
  idTruck: string
  sala: string
  nombre: string
  rut: string
  cargo: string
  valPrev: number
  dailyVisits: number[]
  sem1: { cob: number; real: number; pct: number }
  sem2: { cob: number; real: number; pct: number }
  sem3: { cob: number; real: number; pct: number }
  sem4: { cob: number; real: number; pct: number }
  sem5: { cob: number; real: number; pct: number }
  totalCob: number
  totalReal: number
  cumplimientoMensual: number
  updatedAt?: string
}

export interface MercaderistasAuditTable {
  daysMeta: GestorDayDetail[]
  prevMonthDay: GestorDayDetail | null
  monthDays: GestorDayDetail[]
  workingFlags: number[] // 1 = Lun-Sáb, 0 = Dom (equivalente a Fila 1 de hoja Mercaderistas)
  prevDayFlag: number
  rows: MercaderistaAuditRow[]
  totalMercaderistas: number
  avgCumplimientoMensual: number
  totalRealizadas: number
  totalMeta: number
  avgSem1Pct: number
  avgSem2Pct: number
  avgSem3Pct: number
  avgSem4Pct: number
  avgSem5Pct: number
  zonasDisponibles: string[]
  gestoresDisponibles: string[]
}

export interface TdMerGestorRow {
  gestor: string
  zona: string
  count: number
  avgSem1Pct: number
  avgSem2Pct: number
  avgSem3Pct: number
  avgSem4Pct: number
  avgSem5Pct: number
  avgCumplimientoMensual: number
}

export interface TdMerGroup {
  zona: string
  gestores: TdMerGestorRow[]
  totalMercaderistas: number
  avgSem1Pct: number
  avgSem2Pct: number
  avgSem3Pct: number
  avgSem4Pct: number
  avgSem5Pct: number
  avgCumplimientoMensual: number
}

export interface TdMerTable {
  zonaFilter: string
  gestorFilter: string
  semaforoFilter: string
  groups: TdMerGroup[]
  grandTotal: {
    totalMercaderistas: number
    totalGestores: number
    avgSem1Pct: number
    avgSem2Pct: number
    avgSem3Pct: number
    avgSem4Pct: number
    avgSem5Pct: number
    avgCumplimientoMensual: number
  }
}

const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const MONTH_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const DAY_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export function useTeamCoreMercaderistas() {
  const calculateMercaderistasAudit = (
    transformedTable: TeamCoreTransformedTable,
    masterCatalog?: MercaderistaMasterItem[]
  ): MercaderistasAuditTable => {
    const datesRaw = transformedTable.datesRaw
    if (!datesRaw || datesRaw.length === 0) {
      return {
        daysMeta: [],
        prevMonthDay: null,
        monthDays: [],
        workingFlags: [],
        prevDayFlag: 0,
        rows: [],
        totalMercaderistas: 0,
        avgCumplimientoMensual: 0,
        totalRealizadas: 0,
        totalMeta: 0,
        avgSem1Pct: 0,
        avgSem2Pct: 0,
        avgSem3Pct: 0,
        avgSem4Pct: 0,
        avgSem5Pct: 0,
        zonasDisponibles: [],
        gestoresDisponibles: []
      }
    }

    const firstParts = datesRaw[0].split('-').map(Number)
    const year = firstParts[0]
    const month = firstParts[1]
    const firstDateObj = new Date(year, month - 1, firstParts[2])
    const dayOfWeekStart = firstDateObj.getDay()

    // Si el mes empieza en martes, agregamos el lunes previo (ej. Lun 30 Nov en Dic 2026)
    let prevMonthDay: GestorDayDetail | null = null
    let prevDayFlag = 0
    if (dayOfWeekStart === 2) {
      const prevDate = new Date(year, month - 1, 0)
      const pmIdx = prevDate.getMonth()
      prevDayFlag = 1
      prevMonthDay = {
        isoDate: `${prevDate.getFullYear()}-${String(pmIdx + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`,
        dayNumber: prevDate.getDate(),
        dayName: 'Lun',
        monthShort: MONTH_SHORT[pmIdx],
        isWeekend: false,
        isPrevMonth: true,
        label: `Lun ${prevDate.getDate()} ${MONTH_SHORT[pmIdx]}`,
        fullDateLabel: `Lunes ${prevDate.getDate()} de ${MONTH_NAMES[pmIdx]} de ${prevDate.getFullYear()}`,
        weekNumber: 1
      }
    }

    const monthDays: GestorDayDetail[] = datesRaw.map((isoStr, idx) => {
      const p = isoStr.split('-').map(Number)
      const y = p[0] > 1000 ? p[0] : year
      const m = p[1] || month
      const dNum = p[0] > 1000 ? p[2] : (p[0] || idx + 1)
      const dObj = new Date(y, m - 1, dNum)
      const dow = isNaN(dObj.getDay()) ? 1 : dObj.getDay()
      let weekNumber: 1 | 2 | 3 | 4 | 5 = 1
      if (dNum >= 1 && dNum <= 6) weekNumber = 1
      else if (dNum >= 7 && dNum <= 13) weekNumber = 2
      else if (dNum >= 14 && dNum <= 20) weekNumber = 3
      else if (dNum >= 21 && dNum <= 27) weekNumber = 4
      else weekNumber = 5
      return {
        isoDate: `${y}-${String(m).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`,
        dayNumber: dNum,
        dayName: DAY_SHORT[dow],
        monthShort: MONTH_SHORT[(m - 1) % 12],
        isWeekend: dow === 0 || dow === 6,
        isPrevMonth: false,
        label: `${DAY_SHORT[dow]} ${String(dNum).padStart(2, '0')}`,
        fullDateLabel: `${DAY_FULL[dow]} ${dNum} de ${MONTH_NAMES[(m - 1) % 12]} de ${y}`,
        weekNumber
      }
    })

    // Regla exacta Fila 1 hoja Mercaderistas: 1 para Lun–Sáb, 0 para Domingo
    const workingFlags = monthDays.map(d => (d.dayName === 'Dom' ? 0 : 1))
    const allDaysMeta = prevMonthDay ? [prevMonthDay, ...monthDays] : [...monthDays]

    // Coberturas semanales exactas según Excel hoja "Mercaderistas"
    // Sem 1 incluye columna P (día previo, si aplica) + días 1..6 (Q..V)
    // Sem 2..5 incluyen solo días del mes (W..AC, AD..AJ, AK..AQ, AR..AU)
    // Total Mensual (BL/BM/BN en Excel) EXCLUYE columna P (solo Q..AU)
    const cobForWeek = (wk: number) => {
      let c = wk === 1 ? prevDayFlag : 0
      monthDays.forEach((d, idx) => {
        if (d.weekNumber === wk) c += workingFlags[idx]
      })
      return c
    }
    const cobSem1 = cobForWeek(1)
    const cobSem2 = cobForWeek(2)
    const cobSem3 = cobForWeek(3)
    const cobSem4 = cobForWeek(4)
    const cobSem5 = cobForWeek(5)
    const totalCobMes = workingFlags.reduce((a, b) => a + b, 0)

    // Índice normalizado del CSV (O(1)) con variantes robustas (sin dominio @, compacto)
    const compactKey = (k: string) => k.replace(/[^a-z0-9]/g, '')
    const dataMap = new Map<string, number[]>()
    const dataCompactMap = new Map<string, number[]>()
    transformedTable.rows.forEach(r => {
      const k = normalizePersonKey(r.nombre)
      if (!k) return
      dataMap.set(k, r.values)
      if (k.includes('@')) {
        const prefix = k.split('@')[0].trim()
        if (prefix) dataMap.set(prefix, r.values)
      }
      const ck = compactKey(k)
      if (ck) dataCompactMap.set(ck, r.values)
    })

    const lookupVisits = (m: MercaderistaMasterItem): number[] => {
      const candidates = [m.usuario, m.nombre, m.rut]
      for (const raw of candidates) {
        const k = normalizePersonKey(raw || '')
        if (!k) continue
        const hit = dataMap.get(k) || (k.includes('@') ? dataMap.get(k.split('@')[0].trim()) : undefined)
        if (hit) return hit
        const cHit = dataCompactMap.get(compactKey(k))
        if (cHit) return cHit
      }
      return new Array(monthDays.length).fill(0)
    }

    const activeCatalog = ((masterCatalog && masterCatalog.length > 0)
      ? masterCatalog
      : MERCADERISTAS_MASTER_CATALOG
    ).filter(m => m.active !== false)

    const zonasSet = new Set<string>()
    const gestoresSet = new Set<string>()

    const rows: MercaderistaAuditRow[] = activeCatalog.map(m => {
      const zonaClean = (m.zona || 'SIN ZONA').trim().toUpperCase().replace(/\s+/g, ' ')
      const gestorRaw = (m.nombreCompletoGestor || m.userJefeGestor || 'SIN GESTOR').trim().toUpperCase().replace(/\s+/g, ' ')
      const gestorClean = gestorRaw || 'SIN GESTOR'
      zonasSet.add(zonaClean)
      gestoresSet.add(gestorClean)

      const visits = lookupVisits(m)

      const valPrev = Number(m.valPrev) || 0
      let r1 = prevMonthDay ? valPrev : 0
      let r1MonthOnly = 0
      let r2 = 0
      let r3 = 0
      let r4 = 0
      let r5 = 0

      monthDays.forEach((d, idx) => {
        const v = Number(visits[idx]) || 0
        if (d.weekNumber === 1) {
          r1 += v
          r1MonthOnly += v
        } else if (d.weekNumber === 2) r2 += v
        else if (d.weekNumber === 3) r3 += v
        else if (d.weekNumber === 4) r4 += v
        else r5 += v
      })

      // Total Mensual replica BL/BM/BN del Excel: solo días del mes (excluye día previo P)
      const totalReal = r1MonthOnly + r2 + r3 + r4 + r5
      const pct = (real: number, cob: number) => (cob > 0 ? real / cob : 0)

      return {
        usuario: m.usuario,
        zona: zonaClean,
        subgerente: (m.subgerente || '').trim().toUpperCase(),
        sucursal: m.sucursal || '',
        cadena: m.cadena || '',
        userJefeGestor: m.userJefeGestor || '',
        nombreCompletoGestor: gestorClean,
        idTruck: m.idTruck || '',
        sala: m.sala || '',
        nombre: m.nombre || m.usuario,
        rut: m.rut || '',
        cargo: m.cargo || 'MERCADERISTA',
        valPrev,
        dailyVisits: visits,
        sem1: { cob: cobSem1, real: r1, pct: pct(r1, cobSem1) },
        sem2: { cob: cobSem2, real: r2, pct: pct(r2, cobSem2) },
        sem3: { cob: cobSem3, real: r3, pct: pct(r3, cobSem3) },
        sem4: { cob: cobSem4, real: r4, pct: pct(r4, cobSem4) },
        sem5: { cob: cobSem5, real: r5, pct: pct(r5, cobSem5) },
        totalCob: totalCobMes,
        totalReal,
        cumplimientoMensual: pct(totalReal, totalCobMes),
        updatedAt: (m as MercaderistaMasterItem & { updatedAt?: string }).updatedAt
      }
    })

    const n = rows.length
    const avg = (fn: (r: MercaderistaAuditRow) => number) => (n > 0 ? rows.reduce((a, r) => a + fn(r), 0) / n : 0)

    return {
      daysMeta: allDaysMeta,
      prevMonthDay,
      monthDays,
      workingFlags,
      prevDayFlag,
      rows,
      totalMercaderistas: n,
      avgCumplimientoMensual: avg(r => r.cumplimientoMensual),
      totalRealizadas: rows.reduce((a, r) => a + r.totalReal, 0),
      totalMeta: rows.reduce((a, r) => a + r.totalCob, 0),
      avgSem1Pct: avg(r => r.sem1.pct),
      avgSem2Pct: avg(r => r.sem2.pct),
      avgSem3Pct: avg(r => r.sem3.pct),
      avgSem4Pct: avg(r => r.sem4.pct),
      avgSem5Pct: avg(r => r.sem5.pct),
      zonasDisponibles: Array.from(zonasSet).sort(),
      gestoresDisponibles: Array.from(gestoresSet).sort()
    }
  }

  const calculateTdMercaderistas = (
    auditRows: MercaderistaAuditRow[],
    zonaFilter = 'Todas',
    gestorFilter = '',
    semaforoFilter = 'todos'
  ): TdMerTable => {
    let filtered = [...auditRows]
    if (zonaFilter !== 'Todas') {
      filtered = filtered.filter(r => r.zona === zonaFilter.toUpperCase())
    }
    if (gestorFilter.trim()) {
      const q = normalizePersonKey(gestorFilter)
      filtered = filtered.filter(
        r =>
          normalizePersonKey(r.nombreCompletoGestor).includes(q) ||
          normalizePersonKey(r.nombre).includes(q) ||
          normalizePersonKey(r.usuario).includes(q)
      )
    }

    const ZONA_ORDER = ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR']
    const zoneMap = new Map<string, Map<string, { display: string; rows: MercaderistaAuditRow[] }>>()

    filtered.forEach(r => {
      const zonaKey = (r.zona || 'SIN ZONA').trim().toUpperCase().replace(/\s+/g, ' ')
      if (!zoneMap.has(zonaKey)) zoneMap.set(zonaKey, new Map())
      const gMap = zoneMap.get(zonaKey)!
      const rawGestor = (r.nombreCompletoGestor || r.userJefeGestor || 'SIN GESTOR').trim().toUpperCase().replace(/\s+/g, ' ')
      const gNorm = normalizePersonKey(rawGestor) || 'sin gestor'
      if (!gMap.has(gNorm)) gMap.set(gNorm, { display: rawGestor, rows: [] })
      gMap.get(gNorm)!.rows.push(r)
    })

    const sortedZones = Array.from(zoneMap.keys()).sort((a, b) => {
      const iA = ZONA_ORDER.indexOf(a)
      const iB = ZONA_ORDER.indexOf(b)
      if (iA !== -1 && iB !== -1) return iA - iB
      if (iA !== -1) return -1
      if (iB !== -1) return 1
      return a.localeCompare(b, 'es')
    })

    // Excluye valores no finitos (#N/A, #REF!, NaN) igual que Excel
    const avgRows = (list: MercaderistaAuditRow[], fn: (r: MercaderistaAuditRow) => number) => {
      let sum = 0
      let count = 0
      for (let i = 0; i < list.length; i++) {
        const val = fn(list[i])
        if (Number.isFinite(val)) {
          sum += val
          count++
        }
      }
      return count > 0 ? sum / count : 0
    }

    const groups: TdMerGroup[] = []
    let keptGestores = 0
    const allKeptRows: MercaderistaAuditRow[] = []

    sortedZones.forEach(zona => {
      const gMap = zoneMap.get(zona)!
      let gestores: TdMerGestorRow[] = Array.from(gMap.entries()).map(([, entry]) => {
        const list = entry.rows
        return {
          gestor: entry.display,
          zona,
          count: list.length,
          avgSem1Pct: avgRows(list, r => r.sem1.pct),
          avgSem2Pct: avgRows(list, r => r.sem2.pct),
          avgSem3Pct: avgRows(list, r => r.sem3.pct),
          avgSem4Pct: avgRows(list, r => r.sem4.pct),
          avgSem5Pct: avgRows(list, r => r.sem5.pct),
          avgCumplimientoMensual: avgRows(list, r => r.cumplimientoMensual)
        }
      })

      if (semaforoFilter === 'optimo') {
        gestores = gestores.filter(g => g.avgCumplimientoMensual >= 0.83)
      } else if (semaforoFilter === 'alerta') {
        gestores = gestores.filter(g => g.avgCumplimientoMensual >= 0.73 && g.avgCumplimientoMensual < 0.83)
      } else if (semaforoFilter === 'critico') {
        gestores = gestores.filter(g => g.avgCumplimientoMensual < 0.73)
      }

      if (gestores.length === 0) return

      gestores.sort((a, b) => b.avgCumplimientoMensual - a.avgCumplimientoMensual)
      const zoneRows = gestores.flatMap(g => gMap.get(normalizePersonKey(g.gestor) || 'sin gestor')?.rows || [])
      allKeptRows.push(...zoneRows)
      keptGestores += gestores.length

      groups.push({
        zona,
        gestores,
        totalMercaderistas: zoneRows.length,
        avgSem1Pct: avgRows(zoneRows, r => r.sem1.pct),
        avgSem2Pct: avgRows(zoneRows, r => r.sem2.pct),
        avgSem3Pct: avgRows(zoneRows, r => r.sem3.pct),
        avgSem4Pct: avgRows(zoneRows, r => r.sem4.pct),
        avgSem5Pct: avgRows(zoneRows, r => r.sem5.pct),
        avgCumplimientoMensual: avgRows(zoneRows, r => r.cumplimientoMensual)
      })
    })

    return {
      zonaFilter,
      gestorFilter,
      semaforoFilter,
      groups,
      grandTotal: {
        totalMercaderistas: allKeptRows.length,
        totalGestores: keptGestores,
        avgSem1Pct: avgRows(allKeptRows, r => r.sem1.pct),
        avgSem2Pct: avgRows(allKeptRows, r => r.sem2.pct),
        avgSem3Pct: avgRows(allKeptRows, r => r.sem3.pct),
        avgSem4Pct: avgRows(allKeptRows, r => r.sem4.pct),
        avgSem5Pct: avgRows(allKeptRows, r => r.sem5.pct),
        avgCumplimientoMensual: avgRows(allKeptRows, r => r.cumplimientoMensual)
      }
    }
  }

  const exportFullMercaderistasWorkbook = async (
    transformedTable: TeamCoreTransformedTable,
    auditTable: MercaderistasAuditTable,
    tdTable: TdMerTable,
    customFilename?: string
  ) => {
    const wb = new ExcelJS.Workbook()
    wb.creator = 'SmartReport AI'
    wb.created = new Date()

    const borderThin = {
      top: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
      bottom: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
      left: { style: 'thin' as const, color: { argb: 'CBD5E1' } },
      right: { style: 'thin' as const, color: { argb: 'CBD5E1' } }
    }

    const colorForPct = (val: number) => (val >= 0.83 ? '047857' : val >= 0.73 ? 'B45309' : 'BE123C')
    const symbolForPct = (val: number) => (val >= 0.83 ? '✓ ' : val >= 0.73 ? '! ' : '✕ ')

    // HOJA 1: Data Mercaderistas
    const wsData = wb.addWorksheet('Data Mercaderistas', {
      views: [{ state: 'frozen', xSplit: 1, ySplit: 2 }]
    })
    const r1D = wsData.addRow(transformedTable.headerRow1)
    r1D.font = { bold: true, color: { argb: 'FFFFFF' }, size: 10 }
    r1D.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } }
    const r2D = wsData.addRow(transformedTable.headerRow2)
    r2D.font = { bold: true, color: { argb: '334155' }, size: 9 }
    r2D.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } }
    transformedTable.rows.forEach(r => {
      const row = wsData.addRow([r.nombre, ...r.values])
      row.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.border = borderThin
        cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center' }
      })
    })
    wsData.getColumn(1).width = 28

    // HOJA 2: Mercaderistas (Fila 1 flags, Fila 2 headers, Fila 3+ datos y fórmulas)
    const wsM = wb.addWorksheet('Mercaderistas', {
      views: [{ state: 'frozen', xSplit: 6, ySplit: 2 }]
    })
    const metaHeaders = ['Zona', 'Subgerente', 'Sucursal', 'Cadena', 'USER JEFE GESTOR', 'Nombre Completo Gestor', 'ID Truck', 'Sala', 'NOMBRE', 'RUT', 'Usuario']
    const dayHeaders = [
      ...(auditTable.prevMonthDay ? [String(auditTable.prevMonthDay.dayNumber)] : []),
      ...auditTable.monthDays.map(d => String(d.dayNumber))
    ]
    const tailHeaders = [
      'Cob Sem 1', 'Enc Real Sem 1', '% Cump sem 1',
      'Cob Sem 2', 'Enc Real Sem 2', '% Cump sem 2',
      'Cob Sem 3', 'Enc Real Sem 3', '% Cump sem 3',
      'Cob Sem 4', 'Enc Real Sem 4', '% Cump sem 4',
      'Cob Sem 5', 'Enc Real Sem 5', '% Cump sem 5',
      'Total Cobertura', 'Encuestas Realizadas', '% Cump Mensual'
    ]
    const weightRow = wsM.addRow([
      ...new Array(metaHeaders.length).fill(null),
      ...(auditTable.prevMonthDay ? [auditTable.prevDayFlag] : []),
      ...auditTable.workingFlags,
      ...new Array(tailHeaders.length).fill(null)
    ])
    weightRow.font = { size: 9, bold: true, color: { argb: '475569' } }

    const hRow = wsM.addRow([...metaHeaders, ...dayHeaders, ...tailHeaders])
    hRow.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 }
    hRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '3B0764' } }
    hRow.height = 24

    const baseCol = metaHeaders.length + dayHeaders.length
    const pctCols = [baseCol + 3, baseCol + 6, baseCol + 9, baseCol + 12, baseCol + 15, baseCol + 18]

    auditTable.rows.forEach(r => {
      const vals = [
        r.zona, r.subgerente, r.sucursal, r.cadena, r.userJefeGestor, r.nombreCompletoGestor, r.idTruck, r.sala, r.nombre, r.rut, r.usuario,
        ...(auditTable.prevMonthDay ? [r.valPrev] : []),
        ...r.dailyVisits,
        r.sem1.cob, r.sem1.real, r.sem1.pct,
        r.sem2.cob, r.sem2.real, r.sem2.pct,
        r.sem3.cob, r.sem3.real, r.sem3.pct,
        r.sem4.cob, r.sem4.real, r.sem4.pct,
        r.sem5.cob, r.sem5.real, r.sem5.pct,
        r.totalCob, r.totalReal, r.cumplimientoMensual
      ]
      const exRow = wsM.addRow(vals)
      exRow.font = { name: 'Calibri', size: 10 }
      exRow.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.border = borderThin
        cell.alignment = { vertical: 'middle', horizontal: c <= metaHeaders.length ? 'left' : 'center' }
        if (pctCols.includes(c)) {
          const v = Number(cell.value || 0)
          cell.numFmt = '0.0%'
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: colorForPct(v) } }
        }
      })
    })
    wsM.getColumn(1).width = 14
    wsM.getColumn(6).width = 32
    wsM.getColumn(9).width = 28
    wsM.getColumn(11).width = 18

    // HOJA 3: TD Mer
    const wsTD = wb.addWorksheet('TD Mer', {
      views: [{ state: 'frozen', xSplit: 2, ySplit: 2 }]
    })
    const tdHeader = wsTD.addRow([
      'Zona', 'Nombre Completo Gestor',
      'cumpl de % Cump sem 1', 'cump de % Cump sem 2', 'cump de % Cump sem 3',
      'cump de % Cump sem 4', 'cump de % Cump sem 5', 'cump de % Cump Mensual'
    ])
    tdHeader.height = 28
    tdHeader.eachCell(cell => {
      cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '581C87' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = borderThin
    })

    tdTable.groups.forEach(g => {
      g.gestores.forEach((gr, idx) => {
        const row = wsTD.addRow([
          idx === 0 ? g.zona : '',
          gr.gestor,
          gr.avgSem1Pct, gr.avgSem2Pct, gr.avgSem3Pct, gr.avgSem4Pct, gr.avgSem5Pct, gr.avgCumplimientoMensual
        ])
        row.eachCell({ includeEmpty: true }, (cell, c) => {
          cell.border = borderThin
          if (c === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E9D5FF' } }
            cell.font = { bold: true, color: { argb: '3B0764' } }
          } else if (c >= 3 && c <= 8) {
            const v = Number(cell.value || 0)
            cell.numFmt = `"${symbolForPct(v)}"0.0%`
            cell.font = { bold: c === 8, color: { argb: colorForPct(v) } }
            cell.alignment = { vertical: 'middle', horizontal: 'center' }
          }
        })
      })
      const subRow = wsTD.addRow([
        `Total ${g.zona}`, '',
        g.avgSem1Pct, g.avgSem2Pct, g.avgSem3Pct, g.avgSem4Pct, g.avgSem5Pct, g.avgCumplimientoMensual
      ])
      subRow.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DDD6FE' } }
        cell.font = { bold: true }
        cell.border = borderThin
        if (c >= 3 && c <= 8) {
          const v = Number(cell.value || 0)
          cell.numFmt = `"${symbolForPct(v)}"0.0%`
          cell.font = { bold: true, color: { argb: colorForPct(v) } }
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        }
      })
    })
    const grandRow = wsTD.addRow([
      'Total general', '',
      tdTable.grandTotal.avgSem1Pct, tdTable.grandTotal.avgSem2Pct, tdTable.grandTotal.avgSem3Pct,
      tdTable.grandTotal.avgSem4Pct, tdTable.grandTotal.avgSem5Pct, tdTable.grandTotal.avgCumplimientoMensual
    ])
    grandRow.eachCell({ includeEmpty: true }, (cell, c) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F3E8FF' } }
      cell.border = borderThin
      cell.font = { bold: true, size: 11 }
      if (c >= 3 && c <= 8) {
        const v = Number(cell.value || 0)
        cell.numFmt = `"${symbolForPct(v)}"0.0%`
        cell.font = { bold: true, size: 11, color: { argb: colorForPct(v) } }
        cell.alignment = { vertical: 'middle', horizontal: 'center' }
      }
    })
    wsTD.getColumn(1).width = 18
    wsTD.getColumn(2).width = 36
    for (let c = 3; c <= 8; c++) wsTD.getColumn(c).width = 16

    // HOJA 4: Criticos y Dotacion (Ranking ejecutivo para correo)
    const wsCrit = wb.addWorksheet('Criticos y Dotacion', {
      views: [{ state: 'frozen', ySplit: 2 }]
    })
    const cTitle = wsCrit.addRow(['Ranking Top Críticos — Mercaderistas (Menor Cumplimiento Mensual)'])
    cTitle.font = { name: 'Calibri', bold: true, size: 12, color: { argb: '9F1239' } }
    wsCrit.mergeCells('A1:J1')

    const cHdr = wsCrit.addRow([
      'Prioridad', 'Zona', 'Gestor a Cargo', 'Mercaderista', 'Usuario',
      'Sala', 'Cadena', 'Sucursal', 'Visitas / Meta', '% Mensual'
    ])
    cHdr.height = 24
    cHdr.eachCell(cell => {
      cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '881337' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
      cell.border = borderThin
    })

    const criticos = [...auditTable.rows]
      .sort((a, b) => a.cumplimientoMensual - b.cumplimientoMensual)
      .slice(0, 60)

    criticos.forEach((r, idx) => {
      const row = wsCrit.addRow([
        idx + 1, r.zona, r.nombreCompletoGestor, r.nombre, r.usuario,
        r.sala, r.cadena, r.sucursal, `${r.totalReal} / ${r.totalCob}`, r.cumplimientoMensual
      ])
      row.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.border = borderThin
        cell.alignment = { vertical: 'middle', horizontal: c === 1 || c >= 9 ? 'center' : 'left' }
        if (c === 10) {
          const v = Number(cell.value || 0)
          cell.numFmt = `"${symbolForPct(v)}"0.0%`
          cell.font = { bold: true, color: { argb: colorForPct(v) } }
        }
      })
    })
    wsCrit.getColumn(1).width = 10
    wsCrit.getColumn(2).width = 14
    wsCrit.getColumn(3).width = 30
    wsCrit.getColumn(4).width = 28
    wsCrit.getColumn(5).width = 18
    wsCrit.getColumn(6).width = 22
    wsCrit.getColumn(7).width = 16
    wsCrit.getColumn(8).width = 20
    wsCrit.getColumn(9).width = 14
    wsCrit.getColumn(10).width = 14

    const startD = transformedTable.datesFormatted[0] || 'inicio'
    const endD = transformedTable.datesFormatted[transformedTable.datesFormatted.length - 1] || 'fin'
    const buffer = await wb.xlsx.writeBuffer()
    saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      customFilename || `TeamCore_Mercaderistas_${startD}_al_${endD}.xlsx`
    )
  }

  return {
    calculateMercaderistasAudit,
    calculateTdMercaderistas,
    exportFullMercaderistasWorkbook,
    getTrafficLightStatus
  }
}
