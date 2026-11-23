<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Header de la Sección -->
    <div class="inspira-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-transparent border-amber-500/20">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-0.5">
          <Store class="w-3.5 h-3.5" />
          <span>Focos Rojos en Puntos de Venta</span>
        </div>
        <h3 class="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
          Top Sucursales Críticas & Principio de Pareto 80/20
        </h3>
        <p class="text-xs text-zinc-500 max-w-2xl mt-0.5">
          El 80% de las omisiones de marca suele originarse en un reducido grupo de locales. Esta tabla aísla los puntos de venta prioritarios para auditoría en terreno o revisión de huelleros.
        </p>
      </div>

      <!-- Buscador -->
      <div class="relative w-full sm:w-64">
        <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar sucursal o zona..."
          class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
        />
      </div>
    </div>

    <!-- Resumen de Métricas Pareto -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="inspira-card p-4">
        <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Locales con Desviación</span>
        <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
          {{ localesConFallasCount }}
        </p>
        <span class="text-xs text-zinc-500">De {{ data.length }} sucursales analizadas</span>
      </div>

      <div class="inspira-card p-4">
        <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Foco Crítico (Pareto 80%)</span>
        <p class="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
          {{ pareto80Count }} locales
        </p>
        <span class="text-xs text-zinc-500">Concentran el 80% de las fallas del país</span>
      </div>

      <div class="inspira-card p-4">
        <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Top 1 Local Más Crítico</span>
        <p class="text-base font-extrabold text-rose-600 dark:text-rose-400 mt-1 truncate">
          {{ topLocal?.sucursal || '-' }}
        </p>
        <span class="text-xs text-zinc-500">
          {{ topLocal?.casosJA || 0 }} casos ({{ topLocal?.pctAporte.toFixed(1) || 0 }}% del total)
        </span>
      </div>
    </div>

    <!-- Tabla Analítica de Locales -->
    <div class="inspira-card overflow-hidden">
      <div class="px-4 py-3 bg-[#2d1b0f] text-white font-bold text-xs flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Store class="w-4 h-4 text-amber-400" />
          <span>Ranking de Puntos de Venta ({{ filteredList.length }} locales)</span>
        </div>
        <span class="font-mono text-amber-200 text-xs">
          Umbral Pareto: 80% Acumulado
        </span>
      </div>

      <div class="overflow-auto max-h-[440px] relative">
        <table class="w-full text-xs border-separate border-spacing-0">
          <thead class="sticky top-0 z-20 shadow-md">
            <tr class="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[10px]">
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Rank</th>
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Sucursal</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Zona</th>
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Gestor / Supervisor a Cargo</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Dotación</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Turnos Totales</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Casos JA</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Tasa Local %</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">% Aporte País</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">% Acumulado (Pareto)</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Criticidad</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
            <tr
              v-for="row in filteredList"
              :key="row.ranking"
              @click="handleLocalClick(row)"
              class="hover:bg-amber-50/60 dark:hover:bg-amber-950/30 transition-all cursor-pointer group"
              :class="row.pctAcumulado <= 80 && row.casosJA > 0 ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''"
              :title="`Clic para auditar cálculo y ver colaboradores de ${row.sucursal}`"
            >
              <td class="py-2 px-3 text-center font-bold text-zinc-500">
                #{{ row.ranking }}
              </td>
              <td class="py-2 px-3 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap group-hover:text-amber-600 dark:group-hover:text-amber-400">
                <div class="flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-amber-500 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  <span>{{ row.sucursal }}</span>
                </div>
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="getZonaBadge(row.zona)">
                  {{ row.zona }}
                </span>
              </td>
              <td class="py-2 px-3 text-left font-sans whitespace-nowrap">
                <div class="flex items-center gap-1.5" :title="row.supervisoresResumen || row.supervisorPrincipal">
                  <UserCheck class="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span class="font-semibold text-zinc-800 dark:text-zinc-200 text-xs">
                    {{ row.supervisorPrincipal }}
                  </span>
                  <span
                    v-if="row.supervisoresDetalle && row.supervisoresDetalle.filter(s => s.casosJA > 0).length > 1"
                    class="ml-1 px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 cursor-help"
                    :title="row.supervisoresResumen"
                  >
                    +{{ row.supervisoresDetalle.filter(s => s.casosJA > 0).length - 1 }}
                  </span>
                </div>
              </td>
              <td class="py-2 px-3 text-center text-zinc-600 dark:text-zinc-400">
                {{ row.dotacion }}
              </td>
              <td class="py-2 px-3 text-center text-zinc-500 font-mono">
                {{ row.marcas.toLocaleString('es-CL') }}
              </td>
              <td class="py-2 px-3 text-center font-bold" :class="row.casosJA > 0 ? 'text-rose-600 dark:text-rose-400 font-extrabold' : 'text-zinc-400'">
                <span class="px-2 py-0.5 rounded-md group-hover:bg-rose-500/10">
                  {{ row.casosJA }}
                </span>
              </td>
              <td class="py-2 px-3 text-center font-bold" :class="row.tasaIncidencia >= 0.02 ? 'text-rose-600' : 'text-zinc-600 dark:text-zinc-400'">
                {{ (row.tasaIncidencia * 100).toFixed(2) }}%
              </td>
              <td class="py-2 px-3 text-center font-semibold text-brand-600 dark:text-brand-400">
                {{ row.pctAporte.toFixed(1) }}%
              </td>
              <td class="py-2 px-3 text-center font-bold" :class="row.pctAcumulado <= 80 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-500'">
                {{ row.pctAcumulado.toFixed(1) }}%
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span
                  v-if="row.casosJA === 0"
                  class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-zinc-100 text-zinc-500"
                >
                  Sin Incidencias
                </span>
                <span
                  v-else-if="row.pctAcumulado <= 80"
                  class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20 animate-pulse"
                >
                  🔴 Foco 80/20
                </span>
                <span
                  v-else
                  class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20"
                >
                  🟡 Disperso
                </span>
              </td>
            </tr>
            <tr v-if="filteredList.length === 0">
              <td colspan="11" class="py-10 text-center text-xs text-zinc-400 font-sans">
                No se encontraron sucursales para "{{ searchQuery }}".
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Gráfico ECharts de Curva de Pareto 80/20 -->
    <div class="inspira-card p-5">
      <ReportChart
        title="Curva de Pareto 80/20: Concentración de Casos por Sucursal"
        subtitle="Barras azules indican casos individuales; línea naranja indica el porcentaje acumulado (80% umbral)"
        :option="chartOption"
        height="380px"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Store, Search, UserCheck } from 'lucide-vue-next'
import ReportChart from '~/components/charts/ReportChart.vue'
import type {
  LocalCriticoAnalytics,
  AsistenciaRecord,
  DotacionCleanRecord
} from '~/composables/useJornadasAbiertasProcessor'
import type { AuditContext } from '~/components/reports/jornadas/analytics/DrillDownAuditModal.vue'

const props = defineProps<{
  data: LocalCriticoAnalytics[]
  asistenciaList?: AsistenciaRecord[]
  dotacionList?: DotacionCleanRecord[]
}>()

const emit = defineEmits<{
  (e: 'inspect', ctx: AuditContext): void
}>()

const searchQuery = ref('')

const handleLocalClick = (row: LocalCriticoAnalytics) => {
  const sucName = row.sucursal.trim().toUpperCase()
  const localAsistencia = (props.asistenciaList || []).filter(a => {
    const s = (a.sucursal || '').trim().toUpperCase()
    return s === sucName || (sucName === 'LOS ÁNGELES' && s === 'LOS ANGELES')
  })
  const openCases = localAsistencia.filter(a => a.esJornadaAbierta)
  const totalJA = props.data.reduce((acc, curr) => acc + curr.casosJA, 0) || 1
  const totalBase = row.marcas || localAsistencia.length || row.dotacion || 1

  emit('inspect', {
    title: `Auditoría Local: ${row.sucursal}`,
    subtitle: `Gestor Responsable: ${row.supervisorPrincipal} | Zona: ${row.zona}`,
    scopeBadges: [
      { label: 'Ranking', value: `#${row.ranking}` },
      { label: 'Sucursal', value: row.sucursal },
      { label: 'Zona', value: row.zona },
      { label: 'Gestor a Cargo', value: row.supervisorPrincipal },
      { label: 'Pareto Acum.', value: `${row.pctAcumulado.toFixed(1)}%` }
    ],
    metricValue: `${row.casosJA} casos (${row.pctAporte.toFixed(1)}% aporte nacional)`,
    formulaExplanation: `La sucursal ${row.sucursal} (${row.zona}), bajo la supervisión de ${row.supervisoresResumen || row.supervisorPrincipal}, registra ${row.casosJA} casos de jornada abierta sobre ${row.marcas.toLocaleString('es-CL')} turnos evaluados (tasa local de ${(row.tasaIncidencia * 100).toFixed(2)}%), aportando el ${row.pctAporte.toFixed(1)}% del total nacional de fallas (Pareto Acumulado: ${row.pctAcumulado.toFixed(1)}%).`,
    mathematicalBreakdown: {
      formula: `(${row.casosJA} casos del local / ${totalBase.toLocaleString('es-CL')} turnos evaluados) × 100`,
      numeratorLabel: 'Casos del Local',
      numeratorValue: row.casosJA,
      denominatorLabel: 'Turnos Evaluados en el Local',
      denominatorValue: totalBase,
      result: `${(row.tasaIncidencia * 100).toFixed(2)}% local`
    },
    primaryRecords: openCases.length > 0 ? openCases : localAsistencia,
    primaryLabel: openCases.length > 0 ? `Casos de Jornada Abierta (${openCases.length})` : `Todos los Turnos (${localAsistencia.length})`,
    secondaryRecords: localAsistencia,
    secondaryLabel: `Todos los Turnos del Local (${localAsistencia.length})`
  })
}

const filteredList = computed(() => {
  if (!searchQuery.value.trim()) return props.data
  const q = searchQuery.value.toLowerCase()
  return props.data.filter(l =>
    l.sucursal.toLowerCase().includes(q) ||
    l.zona.toLowerCase().includes(q) ||
    (l.supervisorPrincipal && l.supervisorPrincipal.toLowerCase().includes(q)) ||
    (l.supervisoresResumen && l.supervisoresResumen.toLowerCase().includes(q))
  )
})

const localesConFallasCount = computed(() =>
  props.data.filter(l => l.casosJA > 0).length
)

const pareto80Count = computed(() =>
  props.data.filter(l => l.casosJA > 0 && l.pctAcumulado <= 80).length
)

const topLocal = computed(() =>
  props.data.find(l => l.casosJA > 0)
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

// Gráfico Pareto: Barras + Línea Acumulada con línea de 80%
const chartOption = computed(() => {
  const top12 = props.data.filter(l => l.casosJA > 0).slice(0, 12)
  const names = top12.map(l => l.sucursal)
  const cases = top12.map(l => l.casosJA)
  const accum = top12.map(l => +l.pctAcumulado.toFixed(1))

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    legend: {
      data: ['Casos JA', '% Acumulado'],
      textStyle: { color: '#94a3b8' },
      top: '2%'
    },
    grid: { left: '3%', right: '4%', bottom: '15%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: names,
      axisLabel: { color: '#94a3b8', interval: 0, rotate: 25, fontSize: 10 }
    },
    yAxis: [
      {
        type: 'value',
        name: 'Casos Abiertos',
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } }
      },
      {
        type: 'value',
        name: '% Acumulado',
        min: 0,
        max: 100,
        axisLabel: { formatter: '{value}%', color: '#94a3b8' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: 'Casos JA',
        type: 'bar',
        data: cases,
        barMaxWidth: 30,
        itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] }
      },
      {
        name: '% Acumulado',
        type: 'line',
        yAxisIndex: 1,
        data: accum,
        smooth: true,
        lineStyle: { width: 3, color: '#f59e0b' },
        itemStyle: { color: '#f59e0b' },
        markLine: {
          data: [{ yAxis: 80, name: 'Umbral 80% Pareto' }],
          lineStyle: { color: '#f43f5e', type: 'dashed', width: 2 },
          label: { formatter: '80% Pareto', color: '#f43f5e', position: 'end' }
        }
      }
    ]
  }
})
</script>
