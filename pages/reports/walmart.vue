<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado del Reporte -->
    <ReportHeader
      title="Reporte Walmart - Fill-Rate & Nivel de Servicio"
      description="Monitoreo logístico y operacional para Walmart Chile (Lider, Express y SuperBodega aCuenta). Control de entregas, fill-rate vs meta y brechas de unidades."
      category="Cadena Walmart Chile"
      badge="Logística & Fill-Rate"
      :is-exporting="isExporting"
      @refresh="loadData"
      @export="handleExportExcel"
    />

    <!-- KPIs del Módulo -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard
        title="Fill-Rate Promedio"
        :value="formatPercent(avgFillRate)"
        subtitle="Meta corporativa: 95.0%"
        trend="+0.6% vs mes ant."
        trendType="positive"
        :icon="Building2"
        color="brand"
      />
      <KpiCard
        title="Unidades Recibidas"
        :value="totalRecibidas.toLocaleString('es-CL')"
        unit="un."
        subtitle="Despachos efectivos en sala"
        trend="93% cumplimiento"
        trendType="positive"
        :icon="Truck"
        color="emerald"
      />
      <KpiCard
        title="Brecha / Faltantes"
        :value="totalDiferencia.toLocaleString('es-CL')"
        unit="un."
        subtitle="Diferencia vs pedido ordenado"
        trend="Merma de entrega"
        trendType="negative"
        :icon="TrendingDown"
        color="rose"
      />
      <KpiCard
        title="Locales Bajo Meta (<95%)"
        :value="localesBajoMetaCount"
        unit="salas"
        subtitle="SuperBodega aCuenta mayor impacto"
        trend="Atención logística"
        trendType="negative"
        :icon="AlertCircle"
        color="amber"
      />
    </div>

    <!-- Filtros Interactivos -->
    <div class="inspira-card p-4 flex flex-wrap items-center gap-4 text-xs">
      <div class="flex items-center gap-2">
        <Filter class="w-3.5 h-3.5 text-zinc-400" />
        <span class="font-semibold text-zinc-700 dark:text-zinc-300">Filtros:</span>
      </div>

      <div class="flex items-center gap-2">
        <label class="text-zinc-500">Formato:</label>
        <select
          v-model="selectedFormato"
          class="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
        >
          <option value="TODOS">Todos los formatos</option>
          <option value="Lider Hiper">Lider Hiper</option>
          <option value="Express de Lider">Express de Lider</option>
          <option value="SuperBodega aCuenta">SuperBodega aCuenta</option>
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
      title="Fill-Rate (%) por Tienda Walmart vs Umbral Objetivo del 95%"
      subtitle="Control de nivel de servicio por local: en verde sobre la meta, en rojo por debajo del SLA acordado"
      :option="chartOption"
      height="350px"
    />

    <!-- Tabla Detallada de Datos -->
    <DataTable
      title="Desglose Logístico Walmart Chile"
      :columns="tableColumns"
      :data="filteredList"
      :page-size="8"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Building2,
  Truck,
  TrendingDown,
  AlertCircle,
  Filter
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import KpiCard from '~/components/ui/KpiCard.vue'
import ReportChart from '~/components/charts/ReportChart.vue'
import DataTable from '~/components/ui/DataTable.vue'
import { useReportData, type WalmartRecord } from '~/composables/useReportData'
import { useExcelExport, type ExcelColumnDefinition } from '~/composables/useExcelExport'

const { getWalmartData } = useReportData()
const { exportReport, isExporting } = useExcelExport()

const rawData = ref<WalmartRecord[]>([])
const chartRef = ref<any>(null)

const selectedFormato = ref('TODOS')
const selectedRegion = ref('TODAS')

const loadData = () => {
  rawData.value = getWalmartData()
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
const avgFillRate = computed(() => {
  if (filteredList.value.length === 0) return 0
  return filteredList.value.reduce((acc, curr) => acc + curr.fillRate, 0) / filteredList.value.length
})
const totalRecibidas = computed(() => filteredList.value.reduce((acc, curr) => acc + curr.pedidosRecibidos, 0))
const totalDiferencia = computed(() => filteredList.value.reduce((acc, curr) => acc + curr.diferenciaUnidades, 0))
const localesBajoMetaCount = computed(() => filteredList.value.filter(i => i.fillRate < 0.95).length)

// Columnas para DataTable y ExcelJS
const tableColumns: ExcelColumnDefinition[] = [
  { header: 'N° Local', key: 'numeroLocal', width: 12, align: 'center' },
  { header: 'Formato', key: 'formato', width: 22 },
  { header: 'Nombre Local', key: 'nombreLocal', width: 26 },
  { header: 'Región', key: 'region', width: 14, align: 'center' },
  { header: 'Fill-Rate', key: 'fillRate', width: 14, align: 'right', format: 'percentage' },
  { header: 'Esperadas (un)', key: 'pedidosEsperados', width: 16, align: 'right', format: 'number' },
  { header: 'Recibidas (un)', key: 'pedidosRecibidos', width: 16, align: 'right', format: 'number' },
  { header: 'Diferencia', key: 'diferenciaUnidades', width: 14, align: 'right', format: 'number' },
  { header: 'Estado SLA', key: 'estado', width: 20, align: 'center' }
]

// Opciones ECharts
const chartOption = computed(() => {
  const storeLabels = filteredList.value.map(i => `${i.formato.replace('SuperBodega ', 'SB ')} #${i.numeroLocal}`)
  const rates = filteredList.value.map(i => +(i.fillRate * 100).toFixed(1))
  const targetThreshold = Array(storeLabels.length).fill(95)

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['Fill-Rate Real (%)', 'Meta SLA (95%)'],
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
      data: storeLabels,
      axisLine: { lineStyle: { color: '#64748b' } },
      axisLabel: { color: '#94a3b8', rotate: 20, fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      min: 75,
      max: 100,
      axisLabel: { formatter: '{value}%', color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)', type: 'dashed' } }
    },
    series: [
      {
        name: 'Fill-Rate Real (%)',
        type: 'bar',
        data: rates.map((val) => {
          const color = val >= 95 ? '#10b981' : val >= 90 ? '#f59e0b' : '#ef4444'
          return { value: val, itemStyle: { color, borderRadius: [4, 4, 0, 0] } }
        }),
        barMaxWidth: 26
      },
      {
        name: 'Meta SLA (95%)',
        type: 'line',
        data: targetThreshold,
        itemStyle: { color: '#3b82f6' },
        lineStyle: { type: 'dashed', width: 2 }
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
    fileName: `Reporte_Walmart_FillRate_${new Date().toISOString().slice(0, 10)}.xlsx`,
    sheetName: 'Walmart Fill-Rate',
    reportTitle: 'Reporte Walmart - Cumplimiento de Fill-Rate & Nivel de Servicio',
    subtitle: 'Auditoría logística por formato: Lider Hiper, Express de Lider y SuperBodega aCuenta',
    filtersSummary: {
      Formato: selectedFormato.value,
      Región: selectedRegion.value,
      Fecha: new Date().toLocaleDateString('es-CL')
    },
    kpis: [
      { label: 'Fill-Rate Global', value: formatPercent(avgFillRate.value) },
      { label: 'Unidades Recibidas', value: totalRecibidas.value.toLocaleString('es-CL') },
      { label: 'Brecha de Entrega', value: totalDiferencia.value.toLocaleString('es-CL') },
      { label: 'Locales Bajo Meta', value: localesBajoMetaCount.value }
    ],
    columns: tableColumns,
    data: filteredList.value,
    chartBase64,
    chartTitle: 'Nivel de Fill-Rate por Tienda vs SLA Objetivo'
  })
}
</script>
