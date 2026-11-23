<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Header de la Sección -->
    <div class="inspira-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border-indigo-500/20">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-0.5">
          <UserCheck class="w-3.5 h-3.5" />
          <span>Auditoría de Liderazgo & Desempeño Operacional</span>
        </div>
        <h3 class="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
          Ranking de Supervisores y Gestores de Dotación
        </h3>
        <p class="text-xs text-zinc-500 max-w-2xl mt-0.5">
          Monitorea la rigurosidad de cada supervisor en el cierre de turnos y validación de marcas de su equipo frente a la meta corporativa de &lt; 1.0% de incidencia.
        </p>
      </div>

      <!-- Buscador -->
      <div class="relative w-full sm:w-64">
        <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar supervisor o zona..."
          class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all"
        />
      </div>
    </div>

    <!-- Tabla Analítica de Supervisores -->
    <div class="inspira-card overflow-hidden">
      <div class="px-4 py-3 bg-[#1e1e38] text-white font-bold text-xs flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Users class="w-4 h-4 text-indigo-400" />
          <span>Matriz de Gestión por Supervisor ({{ filteredList.length }} evaluados)</span>
        </div>
        <span class="font-mono text-indigo-200 text-xs">
          Total Casos: {{ totalCasosJA }}
        </span>
      </div>

      <div class="overflow-auto max-h-[460px] relative">
        <table class="w-full text-xs border-separate border-spacing-0">
          <thead class="sticky top-0 z-20 shadow-md">
            <tr class="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[10px]">
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Supervisor / Gestor</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Zona</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Dotación</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Marcas Totales</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Casos JA</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Tasa Incidencia %</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Semáforo Meta</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
            <tr
              v-for="(row, idx) in filteredList"
              :key="idx"
              @click="handleSupervisorClick(row)"
              class="hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30 transition-all cursor-pointer group"
              :title="`Clic para auditar cálculo y ver colaboradores de ${row.supervisor}`"
            >
              <td class="py-2 px-3 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                <div class="flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>{{ row.supervisor }}</span>
                </div>
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="getZonaBadge(row.zona)">
                  {{ row.zona }}
                </span>
              </td>
              <td class="py-2 px-3 text-center text-zinc-600 dark:text-zinc-400 font-semibold">
                {{ row.dotacion.toLocaleString('es-CL') }}
              </td>
              <td class="py-2 px-3 text-center text-zinc-500">
                {{ row.marcas.toLocaleString('es-CL') }}
              </td>
              <td class="py-2 px-3 text-center font-bold" :class="row.casosJA > 0 ? 'text-rose-600 dark:text-rose-400 font-extrabold' : 'text-zinc-400'">
                <span class="px-2 py-0.5 rounded-md group-hover:bg-rose-500/10">
                  {{ row.casosJA }}
                </span>
              </td>
              <td class="py-2 px-3 text-center font-bold" :class="getPctColor(row.tasaIncidencia)">
                {{ (row.tasaIncidencia * 100).toFixed(2) }}%
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold"
                  :class="getSemaforoBadge(row.semaforo)"
                >
                  {{ row.semaforo === 'red' ? '🔴 Crítico (>2.5%)' : row.semaforo === 'yellow' ? '🟡 Alerta (1-2.5%)' : '🟢 Cumple (<1.0%)' }}
                </span>
              </td>
            </tr>
            <tr v-if="filteredList.length === 0">
              <td colspan="7" class="py-10 text-center text-xs text-zinc-400 font-sans">
                No se encontraron supervisores para "{{ searchQuery }}".
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Gráfico ECharts de Ranking de Supervisores vs Meta 1.0% -->
    <div class="inspira-card p-5">
      <ReportChart
        title="Ranking de Incidencia de Supervisores vs Meta Corporativa (Línea 1.0%)"
        subtitle="Supervisores con mayor porcentaje de jornadas abiertas a la derecha (requieren auditoría)"
        :option="chartOption"
        height="380px"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { UserCheck, Users, Search } from 'lucide-vue-next'
import ReportChart from '~/components/charts/ReportChart.vue'
import type {
  SupervisorAnalytics,
  AsistenciaRecord,
  DotacionCleanRecord
} from '~/composables/useJornadasAbiertasProcessor'
import type { AuditContext } from '~/components/reports/jornadas/analytics/DrillDownAuditModal.vue'

const props = defineProps<{
  data: SupervisorAnalytics[]
  asistenciaList?: AsistenciaRecord[]
  dotacionList?: DotacionCleanRecord[]
}>()

const emit = defineEmits<{
  (e: 'inspect', ctx: AuditContext): void
}>()

const searchQuery = ref('')

const handleSupervisorClick = (row: SupervisorAnalytics) => {
  const supName = row.supervisor.trim().toLowerCase()
  const supAsistencia = (props.asistenciaList || []).filter(a =>
    (a.gestor || '').trim().toLowerCase() === supName
  )
  const openCases = supAsistencia.filter(a => a.esJornadaAbierta)
  const totalBase = row.marcas || supAsistencia.length || row.dotacion || 1

  emit('inspect', {
    title: `Auditoría Supervisor: ${row.supervisor}`,
    subtitle: `Trazabilidad de gestión y control de turnos en Zona ${row.zona}`,
    scopeBadges: [
      { label: 'Supervisor', value: row.supervisor },
      { label: 'Zona', value: row.zona },
      { label: 'Semáforo', value: row.semaforo === 'red' ? 'CRÍTICO (>2.5%)' : row.semaforo === 'yellow' ? 'ALERTA (1.0-2.5%)' : 'CUMPLE (<1.0%)' }
    ],
    metricValue: `${row.casosJA} casos (${(row.tasaIncidencia * 100).toFixed(2)}%)`,
    formulaExplanation: `Auditoría del equipo asignado al supervisor ${row.supervisor} en la Zona ${row.zona}. Registra ${row.casosJA} casos de jornada abierta sobre ${row.marcas.toLocaleString('es-CL')} turnos evaluados (dotación contratada de ${row.dotacion} personas). Su tasa real de incidencia es ${(row.tasaIncidencia * 100).toFixed(2)}% frente a la meta corporativa de < 1.0%.`,
    mathematicalBreakdown: {
      formula: `(${row.casosJA} casos JA / ${totalBase.toLocaleString('es-CL')} turnos evaluados) × 100`,
      numeratorLabel: 'Casos Jornada Abierta',
      numeratorValue: row.casosJA,
      denominatorLabel: 'Turnos Evaluados (Marcas)',
      denominatorValue: totalBase,
      result: `${(row.tasaIncidencia * 100).toFixed(2)}%`
    },
    primaryRecords: openCases.length > 0 ? openCases : supAsistencia,
    primaryLabel: openCases.length > 0 ? `Casos de Falla (${openCases.length})` : `Todos los Turnos (${supAsistencia.length})`,
    secondaryRecords: supAsistencia,
    secondaryLabel: `Todos los Turnos Registrados (${supAsistencia.length})`
  })
}

const filteredList = computed(() => {
  if (!searchQuery.value.trim()) return props.data
  const q = searchQuery.value.toLowerCase()
  return props.data.filter(s =>
    s.supervisor.toLowerCase().includes(q) || s.zona.toLowerCase().includes(q)
  )
})

const totalCasosJA = computed(() =>
  props.data.reduce((acc, curr) => acc + curr.casosJA, 0)
)

const getZonaBadge = (zona: string) => {
  const map: Record<string, string> = {
    'NORTE': 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    'SANTIAGO': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    'CENTRO SUR': 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    'SUR': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
  }
  return map[zona] || 'bg-zinc-100 text-zinc-600'
}

const getPctColor = (tasa: number) => {
  if (tasa >= 0.025) return 'text-rose-600 dark:text-rose-400'
  if (tasa >= 0.01) return 'text-amber-600 dark:text-amber-400'
  return 'text-emerald-600 dark:text-emerald-400'
}

const getSemaforoBadge = (semaforo: string) => {
  if (semaforo === 'red') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
  if (semaforo === 'yellow') return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
  return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
}

// Opciones de Gráfico ECharts de Barras con Línea de Meta
const chartOption = computed(() => {
  // Tomar los 15 supervisores más representativos
  const sample = [...props.data].slice(0, 15).reverse()
  const names = sample.map(s => s.supervisor)

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const item = sample.find(s => s.supervisor === params[0].name)
        if (!item) return ''
        return `<strong>${item.supervisor} (${item.zona})</strong><br/>` +
               `Casos JA: <b>${item.casosJA}</b><br/>` +
               `Tasa: <b>${(item.tasaIncidencia * 100).toFixed(2)}%</b><br/>` +
               `Dotación: ${item.dotacion}`
      }
    },
    grid: { left: '3%', right: '8%', bottom: '4%', top: '6%', containLabel: true },
    xAxis: {
      type: 'value',
      name: 'Tasa Incidencia %',
      axisLabel: { formatter: '{value}%', color: '#94a3b8' },
      splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } }
    },
    yAxis: {
      type: 'category',
      data: names,
      axisLabel: { color: '#94a3b8', fontSize: 10 }
    },
    series: [
      {
        name: 'Tasa Incidencia %',
        type: 'bar',
        barMaxWidth: 18,
        data: sample.map(s => ({
          value: +(s.tasaIncidencia * 100).toFixed(2),
          itemStyle: {
            color: s.semaforo === 'red' ? '#f43f5e' : s.semaforo === 'yellow' ? '#f59e0b' : '#10b981',
            borderRadius: [0, 4, 4, 0]
          }
        })),
        markLine: {
          data: [{ xAxis: 1.0, name: 'Meta 1.0%' }],
          lineStyle: { color: '#10b981', type: 'dashed', width: 2 },
          label: { formatter: 'Meta Máx 1.0%', color: '#10b981', position: 'end' }
        }
      }
    ]
  }
})
</script>
