<template>
  <div class="space-y-4">
    <!-- KPIs rápidos del histórico -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="inspira-card p-3.5">
        <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Cortes Registrados</div>
        <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
          {{ entries.length }}
        </div>
        <div class="text-[11px] text-zinc-500">
          Origen: <strong class="uppercase">{{ sourceLabel }}</strong>
        </div>
      </div>

      <div class="inspira-card p-3.5">
        <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Consolidados</div>
        <div class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
          {{ consolidatedCount }}
        </div>
        <div class="text-[11px] text-zinc-500">
          {{ pendingCount }} pendientes de pareo
        </div>
      </div>

      <div class="inspira-card p-3.5">
        <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Prom. Gestores</div>
        <div class="text-2xl font-extrabold font-mono mt-0.5" :class="pctTextClass(avgGestores)">
          {{ avgGestores !== null ? `${(avgGestores * 100).toFixed(1)}%` : '—' }}
        </div>
        <div class="text-[11px] text-zinc-500">Semáforo oficial: ≥83% / ≥73%</div>
      </div>

      <div class="inspira-card p-3.5">
        <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Prom. Mercaderistas</div>
        <div class="text-2xl font-extrabold font-mono mt-0.5" :class="pctTextClass(avgMercaderistas)">
          {{ avgMercaderistas !== null ? `${(avgMercaderistas * 100).toFixed(1)}%` : '—' }}
        </div>
        <div class="text-[11px] text-zinc-500">Semáforo oficial: ≥83% / ≥73%</div>
      </div>
    </div>

    <!-- Barra de filtros y búsqueda -->
    <div class="inspira-card p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="f in filterOptions"
          :key="f.id"
          type="button"
          @click="activeFilter = f.id"
          class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
          :class="activeFilter === f.id ? 'bg-purple-600 text-white shadow-sm' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'"
        >
          {{ f.label }}
        </button>
      </div>

      <div class="flex items-center gap-2">
        <div class="relative flex-1 lg:w-64">
          <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar fecha o archivo..."
            class="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
        </div>
        <button
          type="button"
          @click="fetchHistory"
          class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          title="Recargar historial"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="loading ? 'animate-spin' : ''" />
        </button>
      </div>
    </div>

    <!-- Mensaje de estado -->
    <div
      v-if="feedbackMsg"
      class="px-3.5 py-2 rounded-xl text-xs font-semibold border"
      :class="feedbackError ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'"
    >
      {{ feedbackMsg }}
    </div>

    <!-- Estado cargando / vacío -->
    <div v-if="loading && entries.length === 0" class="inspira-card py-12 text-center text-xs text-zinc-400">
      <Loader2 class="w-5 h-5 animate-spin mx-auto mb-2 text-purple-500" />
      <span>Cargando historial desde Supabase...</span>
    </div>

    <div v-else-if="filteredEntries.length === 0" class="inspira-card p-10 text-center space-y-2">
      <History class="w-8 h-8 text-zinc-400 mx-auto" />
      <h4 class="text-sm font-bold text-zinc-800 dark:text-zinc-200">No hay registros para mostrar</h4>
      <p class="text-xs text-zinc-500 max-w-md mx-auto">
        {{ searchQuery || activeFilter !== 'all' ? 'Ajusta los filtros para ver otros cortes.' : 'Procesa un archivo de Gestor Supervisor o Mercaderista para iniciar el histórico.' }}
      </p>
    </div>

    <!-- Listado de filas históricas -->
    <div v-else class="space-y-3">
      <div
        v-for="item in filteredEntries"
        :key="item.reportDate"
        class="inspira-card p-4 space-y-3 transition-all hover:border-purple-500/40"
      >
        <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <!-- Fecha + Estado de pareo -->
          <div class="space-y-1.5 min-w-[230px]">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 text-sm font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                <Calendar class="w-3.5 h-3.5 text-purple-500" />
                {{ item.reportDate }}
              </span>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide"
                :class="statusBadgeClass(item.status)"
              >
                {{ statusLabel(item.status) }}
              </span>
            </div>
            <div class="text-[11px] text-zinc-500">
              <template v-if="item.status === 'parcial_gestores'">
                Gestor Supervisor cargado · <span class="text-amber-600 dark:text-amber-400 font-semibold">Falta Mercaderista</span>
                <button
                  type="button"
                  @click="emit('load-missing', { date: item.reportDate, module: 'mercaderistas' })"
                  class="ml-1.5 underline text-purple-600 dark:text-purple-400 font-semibold cursor-pointer"
                >
                  Cargar ahora
                </button>
              </template>
              <template v-else-if="item.status === 'parcial_mercaderistas'">
                Mercaderista cargado · <span class="text-amber-600 dark:text-amber-400 font-semibold">Falta Gestor Supervisor</span>
                <button
                  type="button"
                  @click="emit('load-missing', { date: item.reportDate, module: 'gestores' })"
                  class="ml-1.5 underline text-blue-600 dark:text-blue-400 font-semibold cursor-pointer"
                >
                  Cargar ahora
                </button>
              </template>
              <template v-else>
                Ambos reportes cargados y listos para auditoría.
              </template>
            </div>
          </div>

          <!-- Bloque A: Gestor Supervisor -->
          <div
            class="flex-1 p-2.5 rounded-xl border text-xs min-w-[210px]"
            :class="item.gestoresLoadedAt ? 'border-blue-500/30 bg-blue-500/5' : 'border-dashed border-zinc-300 dark:border-zinc-700 opacity-75'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-blue-600 dark:text-blue-400">Gestor Supervisor</span>
              <span v-if="item.gestoresLoadedAt" class="font-mono font-extrabold" :class="pctTextClass(item.gestoresSummary?.avgMensual)">
                {{ formatPct(item.gestoresSummary?.avgMensual) }}
              </span>
              <span v-else class="text-[10px] font-semibold text-amber-500">Pendiente</span>
            </div>
            <div v-if="item.gestoresLoadedAt" class="mt-1 space-y-1">
              <div class="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all"
                  :class="pctBarClass(item.gestoresSummary?.avgMensual)"
                  :style="{ width: `${Math.min(100, Math.max(0, Number(item.gestoresSummary?.avgMensual || 0) * 100))}%` }"
                />
              </div>
              <div class="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                <span>{{ item.gestoresSummary?.total ?? 0 }} gest. · {{ formatNum(item.gestoresSummary?.totalVisitas) }} vis.</span>
                <span>{{ formatTime(item.gestoresLoadedAt) }}</span>
              </div>
            </div>
            <div v-else class="text-[10px] text-zinc-400 mt-1">Sin archivo cargado para esta fecha</div>
          </div>

          <!-- Bloque B: Mercaderista -->
          <div
            class="flex-1 p-2.5 rounded-xl border text-xs min-w-[210px]"
            :class="item.mercaderistasLoadedAt ? 'border-purple-500/30 bg-purple-500/5' : 'border-dashed border-zinc-300 dark:border-zinc-700 opacity-75'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-purple-600 dark:text-purple-400">Mercaderistas</span>
              <span v-if="item.mercaderistasLoadedAt" class="font-mono font-extrabold" :class="pctTextClass(item.mercaderistasSummary?.avgMensual)">
                {{ formatPct(item.mercaderistasSummary?.avgMensual) }}
              </span>
              <span v-else class="text-[10px] font-semibold text-amber-500">Pendiente</span>
            </div>
            <div v-if="item.mercaderistasLoadedAt" class="mt-1 space-y-1">
              <div class="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  class="h-full rounded-full transition-all"
                  :class="pctBarClass(item.mercaderistasSummary?.avgMensual)"
                  :style="{ width: `${Math.min(100, Math.max(0, Number(item.mercaderistasSummary?.avgMensual || 0) * 100))}%` }"
                />
              </div>
              <div class="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                <span>{{ item.mercaderistasSummary?.total ?? 0 }} merc. · {{ formatNum(item.mercaderistasSummary?.totalVisitas) }} vis.</span>
                <span>{{ formatTime(item.mercaderistasLoadedAt) }}</span>
              </div>
            </div>
            <div v-else class="text-[10px] text-zinc-400 mt-1">Sin archivo cargado para esta fecha</div>
          </div>

          <!-- Acciones por fila -->
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              @click="toggleExpand(item.reportDate)"
              class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="Ver Top 3 óptimos y Bottom 3 críticos"
            >
              <TrendingUp class="w-3.5 h-3.5 text-emerald-500" />
              <span>Ranking</span>
            </button>

            <button
              v-if="item.gestoresLoadedAt"
              type="button"
              :disabled="busyKey === `${item.reportDate}-open-gestores`"
              @click="emit('open-report', { date: item.reportDate, module: 'gestores' })"
              class="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              title="Abrir y editar reporte Gestor Supervisor"
            >
              <FolderOpen class="w-3.5 h-3.5" />
              <span>Gestor</span>
            </button>

            <button
              v-if="item.mercaderistasLoadedAt"
              type="button"
              :disabled="busyKey === `${item.reportDate}-open-mercaderistas`"
              @click="emit('open-report', { date: item.reportDate, module: 'mercaderistas' })"
              class="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              title="Abrir y editar reporte Mercaderistas"
            >
              <FolderOpen class="w-3.5 h-3.5" />
              <span>Merc.</span>
            </button>

            <button
              v-if="item.gestoresLoadedAt"
              type="button"
              :disabled="busyKey === `${item.reportDate}-dl-gestores`"
              @click="emit('download-excel', { date: item.reportDate, module: 'gestores' })"
              class="px-2 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              title="Descargar Excel Gestor Supervisor"
            >
              <Download class="w-3.5 h-3.5" />
              <span>G</span>
            </button>

            <button
              v-if="item.mercaderistasLoadedAt"
              type="button"
              :disabled="busyKey === `${item.reportDate}-dl-mercaderistas`"
              @click="emit('download-excel', { date: item.reportDate, module: 'mercaderistas' })"
              class="px-2 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              title="Descargar Excel Mercaderistas"
            >
              <Download class="w-3.5 h-3.5" />
              <span>M</span>
            </button>

            <button
              type="button"
              :disabled="busyKey === `${item.reportDate}-del`"
              @click="handleDelete(item.reportDate, 'all')"
              class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer disabled:opacity-60"
              title="Eliminar registro de esta fecha"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Panel expandible: Ranking Top 3 / Bottom 3 -->
        <div
          v-if="expandedDates.includes(item.reportDate)"
          class="pt-3 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs"
        >
          <!-- Ranking Gestores -->
          <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-blue-600 dark:text-blue-400">Ranking Gestores / Supervisores</span>
              <button
                v-if="item.gestoresLoadedAt && item.mercaderistasLoadedAt"
                type="button"
                @click="handleDelete(item.reportDate, 'gestores')"
                class="text-[10px] text-rose-500 hover:underline cursor-pointer"
              >
                Eliminar solo Gestores
              </button>
            </div>
            <div v-if="!item.gestoresLoadedAt" class="text-[11px] text-zinc-400">Sin datos cargados.</div>
            <div v-else-if="!(item.gestoresSummary?.top3?.length) && !(item.gestoresSummary?.bottom3?.length)" class="text-[11px] text-zinc-400">
              Vuelve a guardar este corte para precalcular el ranking Top/Bottom.
            </div>
            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div class="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 mb-1">Mayor alcance (Top 3)</div>
                <div
                  v-for="(r, idx) in item.gestoresSummary.top3"
                  :key="`gt-${idx}`"
                  class="flex items-center justify-between gap-2 py-1 border-b border-zinc-200/60 dark:border-zinc-800/60 last:border-0"
                >
                  <span class="truncate text-[11px]" :title="`${r.nombre} (${r.zona})`">{{ idx + 1 }}. {{ r.nombre }}</span>
                  <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">{{ formatPct(r.pct) }}</span>
                </div>
              </div>
              <div>
                <div class="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 mb-1">Menor alcance (Críticos)</div>
                <div
                  v-for="(r, idx) in item.gestoresSummary.bottom3"
                  :key="`gb-${idx}`"
                  class="flex items-center justify-between gap-2 py-1 border-b border-zinc-200/60 dark:border-zinc-800/60 last:border-0"
                >
                  <span class="truncate text-[11px]" :title="`${r.nombre} (${r.zona})`">{{ idx + 1 }}. {{ r.nombre }}</span>
                  <span class="font-mono font-bold text-rose-600 dark:text-rose-400 shrink-0">{{ formatPct(r.pct) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Ranking Mercaderistas -->
          <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-purple-600 dark:text-purple-400">Ranking Mercaderistas</span>
              <button
                v-if="item.gestoresLoadedAt && item.mercaderistasLoadedAt"
                type="button"
                @click="handleDelete(item.reportDate, 'mercaderistas')"
                class="text-[10px] text-rose-500 hover:underline cursor-pointer"
              >
                Eliminar solo Mercaderistas
              </button>
            </div>
            <div v-if="!item.mercaderistasLoadedAt" class="text-[11px] text-zinc-400">Sin datos cargados.</div>
            <div v-else-if="!(item.mercaderistasSummary?.top3?.length) && !(item.mercaderistasSummary?.bottom3?.length)" class="text-[11px] text-zinc-400">
              Vuelve a guardar este corte para precalcular el ranking Top/Bottom.
            </div>
            <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div class="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 mb-1">Mayor alcance (Top 3)</div>
                <div
                  v-for="(r, idx) in item.mercaderistasSummary.top3"
                  :key="`mt-${idx}`"
                  class="flex items-center justify-between gap-2 py-1 border-b border-zinc-200/60 dark:border-zinc-800/60 last:border-0"
                >
                  <span class="truncate text-[11px]" :title="`${r.nombre} (${r.zona})`">{{ idx + 1 }}. {{ r.nombre }}</span>
                  <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">{{ formatPct(r.pct) }}</span>
                </div>
              </div>
              <div>
                <div class="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 mb-1">Menor alcance (Críticos)</div>
                <div
                  v-for="(r, idx) in item.mercaderistasSummary.bottom3"
                  :key="`mb-${idx}`"
                  class="flex items-center justify-between gap-2 py-1 border-b border-zinc-200/60 dark:border-zinc-800/60 last:border-0"
                >
                  <span class="truncate text-[11px]" :title="`${r.nombre} (${r.zona})`">{{ idx + 1 }}. {{ r.nombre }}</span>
                  <span class="font-mono font-bold text-rose-600 dark:text-rose-400 shrink-0">{{ formatPct(r.pct) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  Calendar,
  Download,
  FolderOpen,
  History,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp
} from 'lucide-vue-next'

interface RankingItem {
  nombre: string
  zona: string
  pct: number
  real: number
  cob: number
}

interface SummaryBlock {
  total?: number
  totalVisitas?: number
  avgMensual?: number
  top3?: RankingItem[]
  bottom3?: RankingItem[]
}

export interface HistoryEntry {
  reportDate: string
  periodLabel: string
  status: 'parcial_gestores' | 'parcial_mercaderistas' | 'consolidado'
  gestoresLoadedAt: string | null
  gestoresFileName: string
  gestoresSummary: SummaryBlock | null
  mercaderistasLoadedAt: string | null
  mercaderistasFileName: string
  mercaderistasSummary: SummaryBlock | null
  updatedAt: string | null
}

const props = defineProps<{
  busyKey?: string
}>()

const emit = defineEmits<{
  (e: 'open-report', payload: { date: string; module: 'gestores' | 'mercaderistas' }): void
  (e: 'download-excel', payload: { date: string; module: 'gestores' | 'mercaderistas' }): void
  (e: 'load-missing', payload: { date: string; module: 'gestores' | 'mercaderistas' }): void
  (e: 'count-change', count: number): void
}>()

const entries = ref<HistoryEntry[]>([])
const loading = ref(false)
const sourceLabel = ref('supabase')
const activeFilter = ref<'all' | 'consolidado' | 'parcial_gestores' | 'parcial_mercaderistas'>('all')
const searchQuery = ref('')
const expandedDates = ref<string[]>([])
const feedbackMsg = ref('')
const feedbackError = ref(false)

const filterOptions: Array<{ id: typeof activeFilter.value; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'consolidado', label: 'Consolidados' },
  { id: 'parcial_gestores', label: 'Falta Mercaderista' },
  { id: 'parcial_mercaderistas', label: 'Falta Gestor' }
]

const fetchHistory = async () => {
  loading.value = true
  try {
    const res: any = await $fetch('/api/teamcore/daily-report')
    entries.value = Array.isArray(res?.dates) ? res.dates : []
    sourceLabel.value = res?.source || 'supabase'
    emit('count-change', entries.value.length)
  } catch (err: any) {
    feedbackError.value = true
    feedbackMsg.value = `Error cargando historial: ${err?.data?.statusMessage || err.message}`
  } finally {
    loading.value = false
  }
}

const handleDelete = async (date: string, module: 'all' | 'gestores' | 'mercaderistas') => {
  const label =
    module === 'all'
      ? `todo el corte del ${date}`
      : module === 'gestores'
      ? `el bloque Gestor Supervisor del ${date}`
      : `el bloque Mercaderistas del ${date}`
  if (!confirm(`¿Eliminar ${label}?`)) return

  feedbackMsg.value = ''
  feedbackError.value = false
  try {
    await $fetch(`/api/teamcore/daily-report?date=${encodeURIComponent(date)}&module=${module}`, {
      method: 'DELETE'
    })
    feedbackMsg.value = `Eliminado ${label}.`
    await fetchHistory()
  } catch (err: any) {
    feedbackError.value = true
    feedbackMsg.value = `Error al eliminar: ${err?.data?.statusMessage || err.message}`
  }
}

const toggleExpand = (date: string) => {
  const idx = expandedDates.value.indexOf(date)
  if (idx === -1) expandedDates.value.push(date)
  else expandedDates.value.splice(idx, 1)
}

const filteredEntries = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return entries.value.filter((item) => {
    if (activeFilter.value !== 'all' && item.status !== activeFilter.value) return false
    if (!q) return true
    return (
      item.reportDate.toLowerCase().includes(q) ||
      (item.gestoresFileName || '').toLowerCase().includes(q) ||
      (item.mercaderistasFileName || '').toLowerCase().includes(q)
    )
  })
})

const consolidatedCount = computed(() => entries.value.filter((e) => e.status === 'consolidado').length)
const pendingCount = computed(() => entries.value.length - consolidatedCount.value)

const avgGestores = computed(() => {
  const vals = entries.value
    .filter((e) => e.gestoresLoadedAt && Number.isFinite(Number(e.gestoresSummary?.avgMensual)))
    .map((e) => Number(e.gestoresSummary!.avgMensual))
  return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null
})

const avgMercaderistas = computed(() => {
  const vals = entries.value
    .filter((e) => e.mercaderistasLoadedAt && Number.isFinite(Number(e.mercaderistasSummary?.avgMensual)))
    .map((e) => Number(e.mercaderistasSummary!.avgMensual))
  return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null
})

const statusLabel = (s: string) => {
  if (s === 'consolidado') return 'Consolidado'
  if (s === 'parcial_gestores') return 'Falta Mercaderista'
  if (s === 'parcial_mercaderistas') return 'Falta Gestor'
  return s
}

const statusBadgeClass = (s: string) => {
  if (s === 'consolidado') return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
  return 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
}

const pctTextClass = (val: number | null | undefined) => {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return 'text-zinc-400'
  const n = Number(val)
  if (n >= 0.83) return 'text-emerald-600 dark:text-emerald-400'
  if (n >= 0.73) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}

const pctBarClass = (val: number | null | undefined) => {
  const n = Number(val || 0)
  if (n >= 0.83) return 'bg-emerald-500'
  if (n >= 0.73) return 'bg-amber-500'
  return 'bg-rose-500'
}

const formatPct = (val: number | null | undefined) => {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—'
  return `${(Number(val) * 100).toFixed(1)}%`
}

const formatNum = (val: number | null | undefined) => {
  return Number(val || 0).toLocaleString('es-CL')
}

const formatTime = (iso: string | null) => {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

defineExpose({ refresh: fetchHistory })

onMounted(fetchHistory)
</script>
