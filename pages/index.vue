<template>
  <div class="space-y-8 animate-fade-in">
    <!-- Hero Banner Minimalista Inspira -->
    <div class="inspira-card p-6 sm:p-8 relative overflow-hidden bg-gradient-to-br from-white/90 via-white/70 to-brand-50/40 dark:from-zinc-900/90 dark:via-zinc-900/70 dark:to-brand-950/20">
      <div class="absolute -right-10 -top-10 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div class="max-w-3xl space-y-3 relative z-10">
        <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200/60 dark:border-brand-800/40 text-xs font-semibold text-brand-700 dark:text-brand-300">
          <Sparkles class="w-3.5 h-3.5" />
          <span>Plataforma Corporativa de Analítica</span>
        </div>
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          Centro de Inteligencia y Generación de Reportes
        </h1>
        <p class="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
          Supervisa en tiempo real la operación en punto de venta, jornadas laborales, auditorías de retail y descarga reportes en Excel de alta fidelidad con gráficos incrustados.
        </p>
      </div>

      <!-- Métricas rápidas de cabecera -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-zinc-200/70 dark:border-zinc-800/70">
        <div>
          <span class="text-xs text-zinc-400 font-medium uppercase">Módulos Activos</span>
          <p class="text-xl font-bold font-mono text-zinc-800 dark:text-zinc-200">6 Reportes</p>
        </div>
        <div>
          <span class="text-xs text-zinc-400 font-medium uppercase">Jornadas En Curso</span>
          <p class="text-xl font-bold font-mono text-amber-500">12 Turnos</p>
        </div>
        <div>
          <span class="text-xs text-zinc-400 font-medium uppercase">Fill-Rate Walmart</span>
          <p class="text-xl font-bold font-mono text-emerald-500">95.4%</p>
        </div>
        <div>
          <span class="text-xs text-zinc-400 font-medium uppercase">Formato Exportación</span>
          <p class="text-xl font-bold font-mono text-indigo-500">Excel (.xlsx)</p>
        </div>
      </div>
    </div>

    <!-- KPIs Principales del Sistema -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard
        title="Jornadas Abiertas"
        value="12"
        unit="colaboradores"
        subtitle="3 con alerta de jornada"
        trend="89% asist."
        trendType="positive"
        :icon="Clock"
        color="amber"
      />
      <KpiCard
        title="OSA TeamCore"
        value="92.8%"
        subtitle="Cumplimiento en sala"
        trend="+2.1%"
        trendType="positive"
        :icon="Target"
        color="brand"
      />
      <KpiCard
        title="Quiebres SMU"
        value="42"
        unit="SKUs"
        subtitle="Unimarc / M10 / Alvi"
        trend="-15% quiebres"
        trendType="positive"
        :icon="ShoppingBag"
        color="rose"
      />
      <KpiCard
        title="Locales Pendientes"
        value="7"
        unit="locales"
        subtitle="2 prioridad crítica"
        trend="Ruta RM"
        trendType="negative"
        :icon="Store"
        color="sky"
      />
    </div>

    <!-- Gráfico Comparativo Central y Resumen Operacional -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2">
        <ReportChart
          title="Desempeño Comparativo de Cadenas (Cumplimiento vs Fill-Rate)"
          subtitle="Monitoreo consolidado de nivel de servicio en retail"
          :option="overviewChartOption"
          height="370px"
        />
      </div>

      <!-- Tarjeta de Accesos Directos a Reportes -->
      <div class="inspira-card p-5 flex flex-col justify-between">
        <div>
          <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 mb-3">
            <Layers class="w-4 h-4 text-brand-500" />
            Acceso Rápido a Reportes
          </h3>
          <p class="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
            Selecciona el módulo para ver filtros, previsualización gráfica y descargar en Excel:
          </p>

          <div class="space-y-2">
            <NuxtLink
              v-for="rep in quickReports"
              :key="rep.to"
              :to="rep.to"
              class="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 hover:bg-white dark:hover:bg-zinc-800/80 hover:border-brand-500/40 transition-all group"
            >
              <div class="flex items-center gap-2.5">
                <component :is="rep.icon" class="w-4 h-4" :class="rep.color" />
                <span class="text-xs font-semibold text-zinc-800 dark:text-zinc-200 group-hover:text-brand-500 transition-colors">
                  {{ rep.title }}
                </span>
              </div>
              <ArrowUpRight class="w-3.5 h-3.5 text-zinc-400 group-hover:text-brand-500 transition-colors" />
            </NuxtLink>
          </div>
        </div>

        <div class="mt-4 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/70 text-center">
          <span class="text-[11px] text-zinc-400 font-mono">
            Sincronización de datos activa cada 15 min
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  Sparkles,
  Clock,
  Target,
  ShoppingBag,
  Store,
  Building2,
  AlertTriangle,
  Layers,
  ArrowUpRight
} from 'lucide-vue-next'
import KpiCard from '~/components/ui/KpiCard.vue'
import ReportChart from '~/components/charts/ReportChart.vue'

const quickReports = [
  { to: '/reports/jornadas-abiertas', title: 'Jornadas Abiertas', icon: Clock, color: 'text-amber-500' },
  { to: '/reports/fuera-rango', title: 'Marcas Fuera de Rango', icon: AlertTriangle, color: 'text-amber-600' },
  { to: '/reports/teamcore', title: 'Reporte TeamCore', icon: Target, color: 'text-brand-500' },
  { to: '/reports/smu', title: 'Reporte SMU (Unimarc)', icon: ShoppingBag, color: 'text-rose-500' },
  { to: '/reports/locales-pendientes', title: 'Locales Pendientes', icon: Store, color: 'text-sky-500' },
  { to: '/reports/walmart', title: 'Reporte Walmart', icon: Building2, color: 'text-blue-500' }
]

// Opción ECharts para el resumen consolidado
const overviewChartOption = computed(() => {
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['Cumplimiento Tareas (%)', 'Nivel de Servicio / Fill-Rate (%)'],
      top: '0%',
      textStyle: { color: '#94a3b8', fontSize: 11 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '16%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: ['Lider Hiper', 'Express Lider', 'Unimarc', 'Mayorista 10', 'Alvi', 'SuperBodega aCuenta'],
      axisLine: { lineStyle: { color: '#64748b' } },
      axisLabel: { color: '#94a3b8', fontSize: 11, interval: 0 }
    },
    yAxis: {
      type: 'value',
      min: 60,
      max: 100,
      axisLabel: {
        formatter: '{value}%',
        color: '#94a3b8'
      },
      splitLine: {
        lineStyle: { color: 'rgba(148, 163, 184, 0.1)', type: 'dashed' }
      }
    },
    series: [
      {
        name: 'Cumplimiento Tareas (%)',
        type: 'bar',
        data: [94.5, 98.2, 91.4, 82.5, 89.0, 78.4],
        itemStyle: {
          color: '#6366f1',
          borderRadius: [4, 4, 0, 0]
        },
        barMaxWidth: 26
      },
      {
        name: 'Nivel de Servicio / Fill-Rate (%)',
        type: 'line',
        smooth: true,
        data: [96.2, 98.5, 93.0, 85.0, 91.5, 86.5],
        itemStyle: {
          color: '#10b981'
        },
        lineStyle: {
          width: 3,
          shadowColor: 'rgba(16, 185, 129, 0.4)',
          shadowBlur: 10
        }
      }
    ]
  }
})
</script>
