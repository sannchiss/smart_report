import type { ExcelColumnDefinition, ExcelKpiItem } from './useExcelExport'

// 1. Reporte de Jornadas Abiertas
export interface JornadaAbiertaRecord {
  id: string
  colaborador: string
  rut: string
  local: string
  cadena: string
  horaEntrada: string
  horasTranscurridas: number
  limiteHoras: number
  estado: 'Abierta Normal' | 'Alerta Desfase' | 'Exceso Jornada' | 'Cierre Pendiente'
  supervisor: string
}

// 2. Reporte TeamCore
export interface TeamCoreRecord {
  id: string
  localId: string
  nombreLocal: string
  cadena: string
  comuna: string
  tareasAsignadas: number
  tareasCompletadas: number
  cumplimiento: number
  quiebresReportados: number
  puntajeEjecucion: number
  estado: 'Óptimo' | 'En Alerta' | 'Crítico'
}

// 3. Reporte SMU
export interface SmuRecord {
  id: string
  formato: 'Unimarc' | 'Mayorista 10' | 'Alvi'
  sucursal: string
  region: string
  cobertura: number
  quiebresDetectados: number
  valorQuiebre: number
  cumplimientoPlanograma: number
  estado: 'Conforme' | 'Revisión Requerida' | 'Quiebre Crítico'
}

// 4. Reporte Locales Pendientes
export interface LocalPendienteRecord {
  id: string
  codigoLocal: string
  nombre: string
  cadena: string
  region: string
  diasSinVisita: number
  prioridad: 'Crítica' | 'Alta' | 'Media' | 'Baja'
  motivoPendiente: string
  gestorAsignado: string
  estado: 'Pendiente Visita' | 'En Ruta' | 'Reagendado'
}

// 5. Reporte Walmart
export interface WalmartRecord {
  id: string
  formato: 'Lider Hiper' | 'Express de Lider' | 'SuperBodega aCuenta'
  numeroLocal: string
  nombreLocal: string
  region: string
  fillRate: number
  pedidosEsperados: number
  pedidosRecibidos: number
  diferenciaUnidades: number
  estado: 'Cumplimiento Alto' | 'En Rango' | 'Bajo Nivel Servicio'
}

export function useReportData() {
  // Datos simulados: Jornadas Abiertas
  const getJornadasAbiertasData = (): JornadaAbiertaRecord[] => [
    { id: 'J-101', colaborador: 'Matías González', rut: '18.432.109-2', local: 'Lider Buenaventura', cadena: 'Walmart', horaEntrada: '08:00', horasTranscurridas: 6.5, limiteHoras: 9, estado: 'Abierta Normal', supervisor: 'Carlos Peña' },
    { id: 'J-102', colaborador: 'Camila Morales', rut: '19.231.844-5', local: 'Unimarc Manquehue', cadena: 'SMU', horaEntrada: '07:30', horasTranscurridas: 9.8, limiteHoras: 9, estado: 'Exceso Jornada', supervisor: 'Ana Sepúlveda' },
    { id: 'J-103', colaborador: 'Sebastián Vera', rut: '17.899.412-K', local: 'Mayorista 10 La Florida', cadena: 'SMU', horaEntrada: '08:15', horasTranscurridas: 7.2, limiteHoras: 8, estado: 'Alerta Desfase', supervisor: 'Ana Sepúlveda' },
    { id: 'J-104', colaborador: 'Fernanda Ortiz', rut: '20.102.341-8', local: 'Express Lider Los Leones', cadena: 'Walmart', horaEntrada: '09:00', horasTranscurridas: 5.5, limiteHoras: 9, estado: 'Abierta Normal', supervisor: 'Carlos Peña' },
    { id: 'J-105', colaborador: 'Diego Araya', rut: '16.745.221-3', local: 'Alvi Maipú', cadena: 'SMU', horaEntrada: '06:45', horasTranscurridas: 10.2, limiteHoras: 9, estado: 'Cierre Pendiente', supervisor: 'Ana Sepúlveda' },
    { id: 'J-106', colaborador: 'Javiera Torres', rut: '19.554.812-7', local: 'Lider Puente Alto', cadena: 'Walmart', horaEntrada: '08:30', horasTranscurridas: 6.0, limiteHoras: 9, estado: 'Abierta Normal', supervisor: 'Rodrigo Fuentes' },
    { id: 'J-107', colaborador: 'Ignacio Silva', rut: '18.112.983-4', local: 'SuperBodega aCuenta Renca', cadena: 'Walmart', horaEntrada: '07:00', horasTranscurridas: 9.3, limiteHoras: 9, estado: 'Exceso Jornada', supervisor: 'Rodrigo Fuentes' },
    { id: 'J-108', colaborador: 'Valentina Díaz', rut: '20.443.210-9', local: 'Unimarc Providencia', cadena: 'SMU', horaEntrada: '08:45', horasTranscurridas: 6.8, limiteHoras: 8, estado: 'Alerta Desfase', supervisor: 'Ana Sepúlveda' },
    { id: 'J-109', colaborador: 'Álvaro Campos', rut: '17.324.901-1', local: 'Lider Quilín', cadena: 'Walmart', horaEntrada: '09:15', horasTranscurridas: 5.2, limiteHoras: 9, estado: 'Abierta Normal', supervisor: 'Carlos Peña' },
    { id: 'J-110', colaborador: 'Paula Carrasco', rut: '19.887.342-6', local: 'Unimarc Apoquindo', cadena: 'SMU', horaEntrada: '08:00', horasTranscurridas: 7.0, limiteHoras: 9, estado: 'Abierta Normal', supervisor: 'Ana Sepúlveda' },
    { id: 'J-111', colaborador: 'Cristóbal Ríos', rut: '18.990.112-8', local: 'Alvi San Bernardo', cadena: 'SMU', horaEntrada: '07:15', horasTranscurridas: 8.9, limiteHoras: 8.5, estado: 'Alerta Desfase', supervisor: 'Rodrigo Fuentes' },
    { id: 'J-112', colaborador: 'Beatriz Leiva', rut: '20.665.431-0', local: 'Express Lider Bilbao', cadena: 'Walmart', horaEntrada: '08:30', horasTranscurridas: 6.1, limiteHoras: 9, estado: 'Abierta Normal', supervisor: 'Carlos Peña' }
  ]

  // Datos simulados: TeamCore
  const getTeamCoreData = (): TeamCoreRecord[] => [
    { id: 'TC-01', localId: 'LOC-540', nombreLocal: 'Lider Buenaventura', cadena: 'Walmart', comuna: 'Quilicura', tareasAsignadas: 45, tareasCompletadas: 43, cumplimiento: 0.955, quiebresReportados: 2, puntajeEjecucion: 98, estado: 'Óptimo' },
    { id: 'TC-02', localId: 'LOC-312', nombreLocal: 'Unimarc Manquehue', cadena: 'SMU', comuna: 'Las Condes', tareasAsignadas: 38, tareasCompletadas: 34, cumplimiento: 0.894, quiebresReportados: 5, puntajeEjecucion: 89, estado: 'En Alerta' },
    { id: 'TC-03', localId: 'LOC-882', nombreLocal: 'Mayorista 10 Florida', cadena: 'SMU', comuna: 'La Florida', tareasAsignadas: 40, tareasCompletadas: 31, cumplimiento: 0.775, quiebresReportados: 9, puntajeEjecucion: 76, estado: 'Crítico' },
    { id: 'TC-04', localId: 'LOC-109', nombreLocal: 'Express Lider Los Leones', cadena: 'Walmart', comuna: 'Providencia', tareasAsignadas: 25, tareasCompletadas: 25, cumplimiento: 1.0, quiebresReportados: 1, puntajeEjecucion: 99, estado: 'Óptimo' },
    { id: 'TC-05', localId: 'LOC-719', nombreLocal: 'Alvi Maipú', cadena: 'SMU', comuna: 'Maipú', tareasAsignadas: 36, tareasCompletadas: 33, cumplimiento: 0.916, quiebresReportados: 3, puntajeEjecucion: 92, estado: 'Óptimo' },
    { id: 'TC-06', localId: 'LOC-994', nombreLocal: 'Lider Puente Alto', cadena: 'Walmart', comuna: 'Puente Alto', tareasAsignadas: 50, tareasCompletadas: 46, cumplimiento: 0.920, quiebresReportados: 4, puntajeEjecucion: 93, estado: 'Óptimo' },
    { id: 'TC-07', localId: 'LOC-243', nombreLocal: 'SuperBodega aCuenta Renca', cadena: 'Walmart', comuna: 'Renca', tareasAsignadas: 30, tareasCompletadas: 22, cumplimiento: 0.733, quiebresReportados: 8, puntajeEjecucion: 71, estado: 'Crítico' },
    { id: 'TC-08', localId: 'LOC-405', nombreLocal: 'Unimarc Providencia', cadena: 'SMU', comuna: 'Providencia', tareasAsignadas: 35, tareasCompletadas: 32, cumplimiento: 0.914, quiebresReportados: 3, puntajeEjecucion: 90, estado: 'Óptimo' }
  ]

  // Datos simulados: SMU
  const getSmuData = (): SmuRecord[] => [
    { id: 'SMU-01', formato: 'Unimarc', sucursal: 'Unimarc Manquehue', region: 'RM', cobertura: 0.96, quiebresDetectados: 4, valorQuiebre: 245000, cumplimientoPlanograma: 0.94, estado: 'Conforme' },
    { id: 'SMU-02', formato: 'Mayorista 10', sucursal: 'M10 La Florida', region: 'RM', cobertura: 0.88, quiebresDetectados: 11, valorQuiebre: 680000, cumplimientoPlanograma: 0.82, estado: 'Quiebre Crítico' },
    { id: 'SMU-03', formato: 'Alvi', sucursal: 'Alvi Maipú Pajaritos', region: 'RM', cobertura: 0.92, quiebresDetectados: 6, valorQuiebre: 390000, cumplimientoPlanograma: 0.89, estado: 'Revisión Requerida' },
    { id: 'SMU-04', formato: 'Unimarc', sucursal: 'Unimarc Viña Miramar', region: 'Valparaíso', cobertura: 0.98, quiebresDetectados: 2, valorQuiebre: 110000, cumplimientoPlanograma: 0.97, estado: 'Conforme' },
    { id: 'SMU-05', formato: 'Mayorista 10', sucursal: 'M10 Valparaíso Bellavista', region: 'Valparaíso', cobertura: 0.85, quiebresDetectados: 14, valorQuiebre: 890000, cumplimientoPlanograma: 0.79, estado: 'Quiebre Crítico' },
    { id: 'SMU-06', formato: 'Alvi', sucursal: 'Alvi Rancagua Central', region: 'O\'Higgins', cobertura: 0.94, quiebresDetectados: 5, valorQuiebre: 310000, cumplimientoPlanograma: 0.91, estado: 'Conforme' },
    { id: 'SMU-07', formato: 'Unimarc', sucursal: 'Unimarc Concepción Centro', region: 'Biobío', cobertura: 0.95, quiebresDetectados: 3, valorQuiebre: 180000, cumplimientoPlanograma: 0.95, estado: 'Conforme' }
  ]

  // Datos simulados: Locales Pendientes
  const getLocalesPendientesData = (): LocalPendienteRecord[] => [
    { id: 'LP-01', codigoLocal: 'WM-084', nombre: 'SuperBodega aCuenta Quilicura', cadena: 'Walmart', region: 'RM', diasSinVisita: 8, prioridad: 'Crítica', motivoPendiente: 'Falta dotación por licencia médica', gestorAsignado: 'Carlos Peña', estado: 'Pendiente Visita' },
    { id: 'LP-02', codigoLocal: 'SMU-219', nombre: 'Mayorista 10 San Ramón', cadena: 'SMU', region: 'RM', diasSinVisita: 7, prioridad: 'Crítica', motivoPendiente: 'Acceso restringido por inventario', gestorAsignado: 'Ana Sepúlveda', estado: 'Reagendado' },
    { id: 'LP-03', codigoLocal: 'WM-412', nombre: 'Express Lider Vitacura', cadena: 'Walmart', region: 'RM', diasSinVisita: 5, prioridad: 'Alta', motivoPendiente: 'Ruta sobrecargada', gestorAsignado: 'Rodrigo Fuentes', estado: 'En Ruta' },
    { id: 'LP-04', codigoLocal: 'SMU-108', nombre: 'Unimarc Puente Alto Plaza', cadena: 'SMU', region: 'RM', diasSinVisita: 4, prioridad: 'Alta', motivoPendiente: 'Turno pendiente de confirmación', gestorAsignado: 'Ana Sepúlveda', estado: 'Pendiente Visita' },
    { id: 'LP-05', codigoLocal: 'WM-551', nombre: 'Lider Melipilla', cadena: 'Walmart', region: 'RM', diasSinVisita: 3, prioridad: 'Media', motivoPendiente: 'Visita programada jueves', gestorAsignado: 'Carlos Peña', estado: 'Pendiente Visita' },
    { id: 'LP-06', codigoLocal: 'SMU-332', nombre: 'Alvi San Bernardo Sur', cadena: 'SMU', region: 'RM', diasSinVisita: 2, prioridad: 'Baja', motivoPendiente: 'Normal en calendario', gestorAsignado: 'Rodrigo Fuentes', estado: 'Pendiente Visita' },
    { id: 'LP-07', codigoLocal: 'WM-701', nombre: 'Lider Coronel', cadena: 'Walmart', region: 'Biobío', diasSinVisita: 6, prioridad: 'Alta', motivoPendiente: 'Incidencia climática', gestorAsignado: 'Carlos Peña', estado: 'Reagendado' }
  ]

  // Datos simulados: Walmart
  const getWalmartData = (): WalmartRecord[] => [
    { id: 'W-01', formato: 'Lider Hiper', numeroLocal: '081', nombreLocal: 'Buenaventura Quilicura', region: 'RM', fillRate: 0.962, pedidosEsperados: 1250, pedidosRecibidos: 1202, diferenciaUnidades: -48, estado: 'Cumplimiento Alto' },
    { id: 'W-02', formato: 'Lider Hiper', numeroLocal: '114', nombreLocal: 'Puente Alto Plaza', region: 'RM', fillRate: 0.941, pedidosEsperados: 1400, pedidosRecibidos: 1317, diferenciaUnidades: -83, estado: 'En Rango' },
    { id: 'W-03', formato: 'Express de Lider', numeroLocal: '502', nombreLocal: 'Los Leones Providencia', region: 'RM', fillRate: 0.985, pedidosEsperados: 600, pedidosRecibidos: 591, diferenciaUnidades: -9, estado: 'Cumplimiento Alto' },
    { id: 'W-04', formato: 'Express de Lider', numeroLocal: '518', nombreLocal: 'Bilbao Las Condes', region: 'RM', fillRate: 0.970, pedidosEsperados: 750, pedidosRecibidos: 728, diferenciaUnidades: -22, estado: 'Cumplimiento Alto' },
    { id: 'W-05', formato: 'SuperBodega aCuenta', numeroLocal: '205', nombreLocal: 'Renca Costanera', region: 'RM', fillRate: 0.865, pedidosEsperados: 980, pedidosRecibidos: 848, diferenciaUnidades: -132, estado: 'Bajo Nivel Servicio' },
    { id: 'W-06', formato: 'SuperBodega aCuenta', numeroLocal: '211', nombreLocal: 'San Bernardo Central', region: 'RM', fillRate: 0.892, pedidosEsperados: 1050, pedidosRecibidos: 937, diferenciaUnidades: -113, estado: 'Bajo Nivel Servicio' },
    { id: 'W-07', formato: 'Lider Hiper', numeroLocal: '042', nombreLocal: 'Viña del Mar 15 Norte', region: 'Valparaíso', fillRate: 0.954, pedidosEsperados: 1600, pedidosRecibidos: 1526, diferenciaUnidades: -74, estado: 'Cumplimiento Alto' }
  ]

  return {
    getJornadasAbiertasData,
    getTeamCoreData,
    getSmuData,
    getLocalesPendientesData,
    getWalmartData
  }
}
