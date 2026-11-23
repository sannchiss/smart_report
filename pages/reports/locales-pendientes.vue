<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado del Reporte -->
    <ReportHeader
      title="Reporte de Locales Pendientes"
      description="Identificación y priorización del backlog de locales sin visita o con auditorías atrasadas. Semaforización por días sin cobertura y reasignación de rutas."
      category="Planificación & Cobertura"
      badge="Atención de Rutas"
      :is-exporting="isExporting"
      @refresh="loadData"
      @export="handleExportExcel"
    />

    <!-- KPIs del Módulo -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard
        title="Locales Pendientes"
        :value="totalPendientes"
        unit="salas"
        subtitle="Sin visita completada"
        trend="Requiere gestión"
        trendType="negative"
        :icon="Store"
        color="sky"
      />
      <KpiCard
        title="Atraso Crítico (>7 días)"
        :value="criticosCount"
        unit="locales"
        subtitle="Riesgo de pérdida de visibilidad"
        trend="Urgente"
        trendType="negative"
        :icon="AlertTriangle"
        color="rose"
      />
      <KpiCard
        title="Días de Atraso Promedio"
        :value="avgDelayDays.toFixed(1)"
        unit="días"
        subtitle="Tiempo medio sin supervisión"
        trend="-1.2 días vs sem. ant."
        trendType="positive"
        :icon="Clock"
        color="amber"
      />
      <KpiCard
        title="En Ruta / Reagendados"
        :value="enRutaCount"
        unit="locales"
        subtitle="Con resolución en curso hoy"
        trend="Mitigación activa"
        trendType="positive"
        :icon="MapPin"
        color="emerald"
      />
    </div>

    <!-- Filtros Interactivos -->
    <div class="inspira-card p-4 flex flex-wrap items-center gap-4 text-xs">
      <div class="flex items-center gap-2">
        <Filter class="w-3.5 h-3.5 text-zinc-400" />
        <span class="font-semibold text-zinc-700 dark:text-zinc-300">Filtros:</span>
      </div>

      <div class="flex items-center gap-2">
        <label class="text-zinc-500">Cadena:</label>
        <select
          v-model="selectedCadena"
          class="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
        >
          <option value="TODAS">Todas las cadenas</option>
          <option value="Walmart">Walmart</option>
          <option value="SMU">SMU</option>
        </select>
      </div>

      <div class="flex items-center gap-2">
        <label class="text-zinc-500">Prioridad:</label>
        <select
          v-model="selectedPrioridad"
          class="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
        >
          <option value="TODAS">Todas las prioridades</option>
          <option value="Crítica">Crítica (> 7 días)</option>
          <option value="Alta">Alta (4 - 6 días)</option>
          <option value="Media">Media (3 días)</option>
          <option value="Baja">Baja (1 - 2 días)</option>
        </select>
      </div>

      <button
        v-if="selectedCadena !== 'TODAS' || selectedPrioridad !== 'TODAS'"
        @click="resetFilters"
        class="text-brand-600 dark:text-brand-400 hover:underline font-medium"
      >
        Limpiar filtros
      </button>
    </div>

    <!-- Previsualización Gráfica Interactiva (ECharts) -->
    <ReportChart
      ref="chartRef"
      title="Días sin Visita por Local y Nivel de Urgencia Operativa"
      subtitle="Priorización de reasignación según tiempo transcurrido desde el último chequeo"
      :option="chartOption"
      height="350px"
    />

    <!-- Tabla Detallada de Datos -->
    <DataTable
      title="Backlog de Locales Pendientes"
      :columns="tableColumns"
      :data="filteredList"
      :page-size="8"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Store,
  AlertTriangle,
  Clock,
  MapPin,
  Filter
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import KpiCard from '~/components/ui/KpiCard.vue'
import ReportChart from '~/components/charts/ReportChart.vue'
import DataTable from '~/components/ui/DataTable.vue'
import { useReportData, type LocalPendienteRecord } from '~/composables/useReportData'
import { useExcelExport, type ExcelColumnDefinition } from '~/composables/useExcelExport'

const { getLocalesPendientesData } = useReportData()
const { exportReport, isExporting } = useExcelExport()

const rawData = ref<LocalPendienteRecord[]>([])
const chartRef = ref<any>(null)

const selectedCadena = ref('TODAS')
const selectedPrioridad = ref('TODAS')

const loadData = () => {
  rawData.value = getLocalesPendientesData()
}
loadData()

const resetFilters = () => {
  selectedCadena.value = 'TODAS'
  selectedPrioridad.value = 'TODAS'
}

const filteredList = computed(() => {
  return rawData.value.filter((item) => {
    const matchCadena = selectedCadena.value === 'TODAS' || item.cadena === selectedCadena.value
    const matchPrioridad = selectedPrioridad.value === 'TODAS' || item.prioridad === selectedPrioridad.value
    return matchCadena && matchPrioridad
  })
})

// Métricas KPI
const totalPendientes = computed(() => filteredList.value.length)
const criticosCount = computed(() => filteredList.value.filter(i => i.prioridad === 'Crítica').length)
const avgDelayDays = computed(() => {
  if (filteredList.value.length === 0) return 0
  return filteredList.value.reduce((acc, curr) => acc + curr.diasSinVisita, 0) / filteredList.value.length
})
const enRutaCount = computed(() => filteredList.value.filter(i => i.estado === 'En Ruta' || i.estado === 'Reagendado').length)

// Columnas para DataTable y ExcelJS
const tableColumns: ExcelColumnDefinition[] = [
  { header: 'Cód. Local', key: 'codigoLocal', width: 14, align: 'center' },
  { header: 'Nombre Local', key: 'nombre', width: 28 },
  { header: 'Cadena', key: 'cadena', width: 14, align: 'center' },
  { header: 'Región', key: 'region', width: 14, align: 'center' },
  { header: 'Días sin Visita', key: 'diasSinVisita', width: 16, align: 'right', format: 'number' },
  { header: 'Prioridad', key: 'prioridad', width: 14, align: 'center' },
  { header: 'Motivo Causa', key: 'motivoPendiente', width: 32 },
  { header: 'Gestor Asignado', key: 'gestorAsignado', width: 20 },
  { header: 'Estado Ruta', key: 'estado', width: 18, align: 'center' }
]

// Opciones ECharts (Horizontal Bar Chart)
const chartOption = computed(() => {
  const sorted = [...filteredList.value].sort((a, b) => a.diasSinVisita - b.diasSinVisita)
  const storeNames = sorted.map(i => i.nombre.length > 22 ? i.nombre.slice(0, 20) + '...' : i.nombre)
  const days = sorted.map(i => i.diasSinVisita)

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '6%',
      bottom: '3%',
      top: '8%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      name: 'Días',
      axisLabel: { color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)', type: 'dashed' } }
    },
    yAxis: {
      type: 'category',
      data: storeNames,
      axisLine: { lineStyle: { color: '#64748b' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 }
    },
    series: [
      {
        name: 'Días sin Visita',
        type: 'bar',
        data: days.map((val, idx) => {
          const item = sorted[idx]
          let color = '#38bdf8' // sky
          if (item?.prioridad === 'Crítica') color = '#ef4444' // red
          else if (item?.prioridad === 'Alta') color = '#f97316' // orange
          else if (item?.prioridad === 'Media') color = '#f59e0b' // amber
          return { value: val, itemStyle: { color, borderRadius: [0, 4, 4, 0] } }
        }),
        barMaxWidth: 20
      }
    ]
  }
})

// Exportar a Excel
const handleExportExcel = async () => {
  let chartBase64: string | undefined
  if (chartRef.value?.getChartBase64) {
    const img = chartRef.value.getChartBase64()
    if (img) chartBase64 = img
  }

  await exportReport({
    fileName: `Reporte_Locales_Pendientes_${new Date().toISOString().slice(0, 10)}.xlsx`,
    sheetName: 'Locales Pendientes',
    reportTitle: 'Reporte Operativo - Locales Pendientes de Visita y Backlog',
    subtitle: 'Planificación de rutas y semaforización de auditorías en atraso',
    filtersSummary: {
      Cadena: selectedCadena.value,
      Prioridad: selectedPrioridad.value,
      Fecha: new Date().toLocaleDateString('es-CL')
    },
    kpis: [
      { label: 'Total Pendientes', value: totalPendientes.value },
      { label: 'Casos Críticos (>7d)', value: criticosCount.value },
      { label: 'Atraso Promedio', value: `${avgDelayDays.value.toFixed(1)} días` },
      { label: 'En Ruta / Reagendados', value: enRutaCount.value }
    ],
    columns: tableColumns,
    data: filteredList.value,
    chartBase64,
    chartTitle: 'Días de Atraso Acumulados por Local'
  })
}
</script>
