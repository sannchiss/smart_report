<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado del Reporte -->
    <ReportHeader
      title="Reporte SMU - Unimarc / Mayorista 10 / Alvi"
      description="Control y seguimiento específico de la cadena SMU. Auditoría de presencia de surtido, acuerdos de planograma y detección de quiebres de inventario."
      category="Canal Supermercados SMU"
      badge="Multiformato"
      :is-exporting="isExporting"
      @refresh="loadData"
      @export="handleExportExcel"
    />

    <!-- KPIs del Módulo -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard
        title="Cobertura Promedio"
        :value="formatPercent(avgCoverage)"
        subtitle="Presencia de portafolio"
        trend="+1.2%"
        trendType="positive"
        :icon="ShoppingBag"
        color="rose"
      />
      <KpiCard
        title="Quiebres de Góndola"
        :value="totalQuiebres"
        unit="ocurrencias"
        subtitle="Productos sin stock en sala"
        trend="M10 con mayor tasa"
        trendType="negative"
        :icon="AlertOctagon"
        color="amber"
      />
      <KpiCard
        title="Pérdida Estimada"
        :value="`$${totalValorQuiebre.toLocaleString('es-CL')}`"
        subtitle="Venta potencial no realizada"
        trend="Impacto diario"
        trendType="negative"
        :icon="DollarSign"
        color="rose"
      />
      <KpiCard
        title="Cumplimiento Planograma"
        :value="formatPercent(avgPlanogram)"
        subtitle="Fidelidad al lay-out acordado"
        trend="90% meta mínima"
        trendType="positive"
        :icon="CheckCircle2"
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
        <label class="text-zinc-500">Formato SMU:</label>
        <select
          v-model="selectedFormato"
          class="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
        >
          <option value="TODOS">Todos los formatos</option>
          <option value="Unimarc">Unimarc</option>
          <option value="Mayorista 10">Mayorista 10</option>
          <option value="Alvi">Alvi</option>
        </select>
      </div>

      <div class="flex items-center gap-2">
        <label class="text-zinc-500">Región:</label>
        <select
          v-model="selectedRegion"
          class="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
        >
          <option value="TODAS">Todas las regiones</option>
          <option value="RM">Metropolitana</option>
          <option value="Valparaíso">Valparaíso</option>
          <option value="O'Higgins">O'Higgins</option>
          <option value="Biobío">Biobío</option>
        </select>
      </div>

      <button
        v-if="selectedFormato !== 'TODOS' || selectedRegion !== 'TODAS'"
        @click="resetFilters"
        class="text-brand-600 dark:text-brand-400 hover:underline font-medium"
      >
        Limpiar filtros
      </button>
    </div>

    <!-- Previsualización Gráfica Interactiva (ECharts) -->
    <ReportChart
      ref="chartRef"
      title="Quiebres Detectados y Pérdida Estimada ($CLP) por Sucursal SMU"
      subtitle="Evaluación del impacto financiero derivado del desabastecimiento de góndola"
      :option="chartOption"
      height="350px"
    />

    <!-- Tabla Detallada de Datos -->
    <DataTable
      title="Detalle de Auditoría SMU"
      :columns="tableColumns"
      :data="filteredList"
      :page-size="8"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  ShoppingBag,
  AlertOctagon,
  DollarSign,
  CheckCircle2,
  Filter
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import KpiCard from '~/components/ui/KpiCard.vue'
import ReportChart from '~/components/charts/ReportChart.vue'
import DataTable from '~/components/ui/DataTable.vue'
import { useReportData, type SmuRecord } from '~/composables/useReportData'
import { useExcelExport, type ExcelColumnDefinition } from '~/composables/useExcelExport'

const { getSmuData } = useReportData()
const { exportReport, isExporting } = useExcelExport()

const rawData = ref<SmuRecord[]>([])
const chartRef = ref<any>(null)

const selectedFormato = ref('TODOS')
const selectedRegion = ref('TODAS')

const loadData = () => {
  rawData.value = getSmuData()
}
loadData()

const resetFilters = () => {
  selectedFormato.value = 'TODOS'
  selectedRegion.value = 'TODAS'
}

const formatPercent = (val: number) => `${(val * 100).toFixed(1)}%`

const filteredList = computed(() => {
  return rawData.value.filter((item) => {
    const matchFormato = selectedFormato.value === 'TODOS' || item.formato === selectedFormato.value
    const matchRegion = selectedRegion.value === 'TODAS' || item.region === selectedRegion.value
    return matchFormato && matchRegion
  })
})

// Métricas KPI
const avgCoverage = computed(() => {
  if (filteredList.value.length === 0) return 0
  return filteredList.value.reduce((acc, curr) => acc + curr.cobertura, 0) / filteredList.value.length
})
const totalQuiebres = computed(() => filteredList.value.reduce((acc, curr) => acc + curr.quiebresDetectados, 0))
const totalValorQuiebre = computed(() => filteredList.value.reduce((acc, curr) => acc + curr.valorQuiebre, 0))
const avgPlanogram = computed(() => {
  if (filteredList.value.length === 0) return 0
  return filteredList.value.reduce((acc, curr) => acc + curr.cumplimientoPlanograma, 0) / filteredList.value.length
})

// Columnas para DataTable y ExcelJS
const tableColumns: ExcelColumnDefinition[] = [
  { header: 'ID', key: 'id', width: 10, align: 'center' },
  { header: 'Formato', key: 'formato', width: 16, align: 'center' },
  { header: 'Sucursal / Local', key: 'sucursal', width: 28 },
  { header: 'Región', key: 'region', width: 14, align: 'center' },
  { header: 'Cobertura', key: 'cobertura', width: 14, align: 'right', format: 'percentage' },
  { header: 'Quiebres', key: 'quiebresDetectados', width: 12, align: 'right', format: 'number' },
  { header: 'Pérdida ($CLP)', key: 'valorQuiebre', width: 18, align: 'right', format: 'currency' },
  { header: 'Planograma', key: 'cumplimientoPlanograma', width: 16, align: 'right', format: 'percentage' },
  { header: 'Estado', key: 'estado', width: 20, align: 'center' }
]

// Opciones ECharts
const chartOption = computed(() => {
  const branchNames = filteredList.value.map(i => i.sucursal)
  const outages = filteredList.value.map(i => i.quiebresDetectados)
  const losses = filteredList.value.map(i => i.valorQuiebre)

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['Quiebres (Unidades)', 'Pérdida Estimada ($CLP)'],
      top: '2%',
      textStyle: { color: '#94a3b8', fontSize: 11 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '12%',
      top: '16%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: branchNames,
      axisLine: { lineStyle: { color: '#64748b' } },
      axisLabel: { color: '#94a3b8', rotate: 20, fontSize: 10 }
    },
    yAxis: [
      {
        type: 'value',
        name: 'Quiebres',
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)', type: 'dashed' } }
      },
      {
        type: 'value',
        name: 'Pérdida ($)',
        axisLabel: {
          formatter: (v: number) => `$${(v / 1000).toFixed(0)}k`,
          color: '#f43f5e'
        },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: 'Quiebres (Unidades)',
        type: 'bar',
        data: outages,
        itemStyle: {
          color: '#f59e0b',
          borderRadius: [4, 4, 0, 0]
        },
        barMaxWidth: 26
      },
      {
        name: 'Pérdida Estimada ($CLP)',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: losses,
        itemStyle: { color: '#f43f5e' },
        lineStyle: { width: 3 }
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
    fileName: `Reporte_SMU_Quiebres_${new Date().toISOString().slice(0, 10)}.xlsx`,
    sheetName: 'SMU Quiebres',
    reportTitle: 'Reporte SMU - Análisis de Cobertura, Quiebres y Planograma',
    subtitle: 'Auditoría en locales Unimarc, Mayorista 10 y Alvi a nivel nacional',
    filtersSummary: {
      Formato: selectedFormato.value,
      Región: selectedRegion.value,
      Fecha: new Date().toLocaleDateString('es-CL')
    },
    kpis: [
      { label: 'Cobertura Promedio', value: formatPercent(avgCoverage.value) },
      { label: 'Quiebres Detectados', value: totalQuiebres.value },
      { label: 'Pérdida Estimada', value: `$${totalValorQuiebre.value.toLocaleString('es-CL')}` },
      { label: 'Planograma', value: formatPercent(avgPlanogram.value) }
    ],
    columns: tableColumns,
    data: filteredList.value,
    chartBase64,
    chartTitle: 'Impacto de Quiebres y Pérdida Estimada por Sucursal'
  })
}
</script>
