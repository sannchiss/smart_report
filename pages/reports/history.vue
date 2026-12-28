<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado Principal -->
    <ReportHeader
      title="Historial de Reportes Guardados"
      description="Consulta, audita y re-exporta reportes generados previamente sin necesidad de resubir archivos. Los datos se almacenan comprimidos en la base de datos local SQLite."
      category="Almacenamiento & Auditoría"
      badge="Persistencia SQLite"
      @refresh="fetchReports"
    />

    <!-- Barra de Métricas y Estadísticas de la Base de Datos -->
    <div class="inspira-card p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-purple-500/30 bg-purple-500/5">
      <div class="text-xs text-zinc-700 dark:text-zinc-200">
        <strong>¿Buscas el historial de TeamCore (Gestor Supervisor y Mercaderistas)?</strong>
        Se almacena en Supabase con estado de pareo, ranking Top/Bottom y re-descarga de Excel.
      </div>
      <NuxtLink
        to="/reports/teamcore?view=history"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shrink-0"
      >
        <span>Ir a Historial TeamCore</span>
        <ExternalLink class="w-3.5 h-3.5" />
      </NuxtLink>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Reportes Guardados</span>
          <Database class="w-4 h-4 text-brand-500" />
        </div>
        <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
          {{ totalReports }}
        </p>
        <span class="text-xs text-zinc-500">
          En SQLite local (%APPDATA%)
        </span>
      </div>

      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Tamaño Base de Datos</span>
          <HardDrive class="w-4 h-4 text-emerald-500" />
        </div>
        <p class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
          {{ dbStats.sizeFormatted || '0.00 MB' }}
        </p>
        <span class="text-xs text-zinc-500">
          Compresión Gzip en BLOBs
        </span>
      </div>

      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Copias de Seguridad</span>
          <ShieldCheck class="w-4 h-4 text-indigo-500" />
        </div>
        <p class="text-xs font-bold text-zinc-800 dark:text-zinc-200 mt-2">
          Respaldos en 1 Clic
        </p>
        <NuxtLink
          to="/settings/backups"
          class="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline flex items-center gap-1 mt-1"
        >
          <span>Ir a Gestión de Respaldos</span>
          <ExternalLink class="w-3 h-3" />
        </NuxtLink>
      </div>
    </div>

    <!-- Filtros y Búsqueda -->
    <div class="inspira-card p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <!-- Selector de Tipo de Reporte -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          @click="selectedCategory = cat.id"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer"
          :class="[
            selectedCategory === cat.id
              ? 'bg-brand-600 text-white shadow-sm'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          ]"
        >
          {{ cat.name }}
        </button>
      </div>

      <!-- Buscador de Texto -->
      <div class="relative w-full md:w-72">
        <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar por título, fecha o notas..."
          class="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
        />
      </div>
    </div>

    <!-- Listado de Reportes -->
    <div v-if="isLoading" class="py-16 text-center text-zinc-400">
      <Loader2 class="w-6 h-6 animate-spin mx-auto mb-2 text-brand-500" />
      <span class="text-xs">Cargando reportes almacenados...</span>
    </div>

    <div v-else-if="filteredReports.length === 0" class="inspira-card p-12 text-center">
      <div class="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto mb-3">
        <History class="w-6 h-6" />
      </div>
      <h3 class="text-sm font-bold text-zinc-800 dark:text-zinc-200">No hay reportes registrados</h3>
      <p class="text-xs text-zinc-500 max-w-md mx-auto mt-1 mb-4">
        {{ searchQuery || selectedCategory !== 'all' ? 'No se encontraron coincidencias para los filtros aplicados.' : 'Aún no has guardado ningún reporte en la base de datos local. Genera uno en el módulo de Jornadas Abiertas y presiona "Guardar en Historial".' }}
      </p>
      <NuxtLink
        to="/reports/jornadas-abiertas"
        class="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 rounded-xl shadow-md transition-all"
      >
        <Sparkles class="w-4 h-4" />
        <span>Ir a Jornadas Abiertas</span>
      </NuxtLink>
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="item in filteredReports"
        :key="item.id"
        class="inspira-card p-4 sm:p-5 hover:border-brand-500/40 hover:shadow-glow-sm transition-all group flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <!-- Info Principal -->
        <div class="space-y-1.5 flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span
              class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
              :class="getTypeBadgeClass(item.reportType)"
            >
              {{ getTypeLabel(item.reportType) }}
            </span>
            <span class="text-xs font-mono text-zinc-400 flex items-center gap-1">
              <Calendar class="w-3 h-3" />
              {{ formatDate(item.executionDate) }}
            </span>
            <span v-if="item.period" class="text-xs font-mono text-brand-600 dark:text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-full">
              {{ item.period }}
            </span>
          </div>

          <h4 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
            {{ item.title }}
          </h4>

          <p v-if="item.notes" class="text-xs text-zinc-500 truncate max-w-2xl">
            {{ item.notes }}
          </p>

          <!-- KPIs Destacados -->
          <div v-if="item.summaryKpis" class="flex items-center gap-3 pt-1 text-[11px] font-mono text-zinc-500 flex-wrap">
            <span v-if="item.summaryKpis.totalDotacion" class="bg-zinc-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded">
              Dotación: <strong class="text-zinc-700 dark:text-zinc-300">{{ item.summaryKpis.totalDotacion }}</strong>
            </span>
            <span v-if="item.summaryKpis.totalAsistencia" class="bg-zinc-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded">
              Asistencias: <strong class="text-zinc-700 dark:text-zinc-300">{{ item.summaryKpis.totalAsistencia.toLocaleString('es-CL') }}</strong>
            </span>
            <span v-if="item.summaryKpis.totalJornadasAbiertas" class="bg-rose-50 dark:bg-rose-950/40 text-rose-600 px-2 py-0.5 rounded font-bold">
              Jornadas Abiertas: {{ item.summaryKpis.totalJornadasAbiertas }}
            </span>
            <span v-if="item.summaryKpis.tasaIncidencia" class="bg-amber-50 dark:bg-amber-950/40 text-amber-600 px-2 py-0.5 rounded">
              Tasa: {{ (item.summaryKpis.tasaIncidencia * 100).toFixed(2) }}%
            </span>
          </div>
        </div>

        <!-- Acciones del Reporte -->
        <div class="flex items-center gap-2 self-end md:self-center">
          <!-- Reabrir en el Visor -->
          <NuxtLink
            :to="`/reports/jornadas-abiertas?loadReportId=${item.id}`"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 rounded-xl shadow-sm transition-all"
            title="Cargar este reporte directamente en el visor de tablas dinámicas y gráficos"
          >
            <Eye class="w-3.5 h-3.5" />
            <span>Visualizar</span>
          </NuxtLink>

          <!-- Re-descargar Excel -->
          <button
            type="button"
            @click="reDownloadExcel(item)"
            :disabled="exportingId === item.id"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 rounded-xl transition-all cursor-pointer disabled:opacity-50"
            title="Descargar libro Excel oficial generado a partir de este snapshot"
          >
            <Loader2 v-if="exportingId === item.id" class="w-3.5 h-3.5 animate-spin" />
            <FileSpreadsheet v-else class="w-3.5 h-3.5 text-emerald-500" />
            <span>Excel</span>
          </button>

          <!-- Eliminar -->
          <button
            type="button"
            @click="deleteReport(item.id, item.title)"
            class="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-all cursor-pointer"
            title="Eliminar este reporte de la base de datos"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  Database,
  HardDrive,
  ShieldCheck,
  Search,
  Calendar,
  Eye,
  FileSpreadsheet,
  Trash2,
  ExternalLink,
  History,
  Sparkles,
  Loader2
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import { useJornadasAbiertasProcessor } from '~/composables/useJornadasAbiertasProcessor'

const categories = [
  { id: 'all', name: 'Todos los Reportes' },
  { id: 'jornadas', name: 'Jornadas Abiertas' },
  { id: 'teamcore', name: 'TeamCore' },
  { id: 'smu', name: 'SMU' },
  { id: 'locales_pendientes', name: 'Locales Pendientes' },
  { id: 'walmart', name: 'Walmart' }
]

const selectedCategory = ref('all')
const searchQuery = ref('')
const isLoading = ref(true)
const exportingId = ref<string | null>(null)
const reports = ref<any[]>([])
const totalReports = ref(0)
const dbStats = ref<any>({})

const { exportWorkbook } = useJornadasAbiertasProcessor()

const fetchReports = async () => {
  isLoading.value = true
  try {
    const res = await $fetch<{ success: boolean; reports: any[]; total: number }>('/api/reports/history', {
      query: {
        type: selectedCategory.value !== 'all' ? selectedCategory.value : undefined,
        search: searchQuery.value || undefined
      }
    })

    if (res && res.success) {
      reports.value = res.reports
      totalReports.value = res.total
    }

    // Obtener stats de la BD
    const statsRes = await $fetch<{ success: boolean; stats: any }>('/api/backup/stats')
    if (statsRes && statsRes.success) {
      dbStats.value = statsRes.stats
    }
  } catch (err) {
    console.error('Error al cargar historial:', err)
  } finally {
    isLoading.value = false
  }
}

watch([selectedCategory, searchQuery], () => {
  fetchReports()
})

const filteredReports = computed(() => reports.value)

const formatDate = (iso: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getTypeLabel = (type: string) => {
  const map: Record<string, string> = {
    jornadas: 'Jornadas Abiertas',
    teamcore: 'TeamCore',
    smu: 'SMU',
    locales_pendientes: 'Locales Pendientes',
    walmart: 'Walmart'
  }
  return map[type] || type
}

const getTypeBadgeClass = (type: string) => {
  const map: Record<string, string> = {
    jornadas: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    teamcore: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20',
    smu: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20',
    locales_pendientes: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    walmart: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20'
  }
  return map[type] || 'bg-zinc-100 text-zinc-600'
}

const reDownloadExcel = async (item: any) => {
  exportingId.value = item.id
  try {
    const detail = await $fetch<{ success: boolean; report: any; datasets: any }>(`/api/reports/${item.id}`)
    if (detail && detail.success && detail.datasets) {
      const dot = detail.datasets.dotacion || []
      const asist = detail.datasets.asistencia || []
      await exportWorkbook(dot, asist, `${item.excelFilename || 'Reporte_Historico'}.xlsx`)
    }
  } catch (err) {
    console.error('Error al re-exportar Excel:', err)
    alert('No se pudo re-exportar el archivo Excel.')
  } finally {
    exportingId.value = null
  }
}

const deleteReport = async (id: string, title: string) => {
  if (!confirm(`¿Estás seguro de eliminar el reporte "${title}" de la base de datos local? Esta acción no se puede deshacer.`)) {
    return
  }

  try {
    await $fetch(`/api/reports/${id}`, { method: 'DELETE' })
    await fetchReports()
  } catch (err) {
    console.error('Error al eliminar reporte:', err)
    alert('No se pudo eliminar el reporte.')
  }
}

onMounted(() => {
  fetchReports()
})
</script>
