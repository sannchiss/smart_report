<template>
  <div class="space-y-6 animate-fade-in relative min-h-[85vh]">
    <!-- Encabezado Principal del Módulo -->
    <ReportHeader
      title="Reporte TeamCore - Cumplimiento de Visitas"
      description="Procesador inteligente y automatizado de visitas. Importa archivos de Gestor Supervisor y Mercaderista (.csv, .xlsx, .xls), selecciona el rango de días y transforma la información en la matriz limpia oficial."
      category="Gestión de Punto de Venta & Auditoría"
      badge="Automatización de Macros"
      @refresh="resetFlow"
    />

    <!-- Barra superior: selector de vista + fecha de corte activa -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <label class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold">
          <span class="text-zinc-500">Fecha de corte:</span>
          <input
            v-model="activeReportDate"
            type="date"
            class="bg-transparent font-mono font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none"
          />
        </label>
        <span
          v-if="saveToast"
          class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
        >
          {{ saveToast }}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="activeView = 'flow'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer"
          :class="activeView === 'flow' ? 'bg-brand-600 text-white border-brand-600' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-brand-500/60'"
        >
          <span>Flujo de Carga</span>
        </button>
        <button
          type="button"
          @click="activeView = 'history'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer"
          :class="activeView === 'history' ? 'bg-purple-600 text-white border-purple-600' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-purple-500/60'"
        >
          <span>Historial Supabase</span>
          <span v-if="historyCount > 0" class="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/20">
            {{ historyCount }}
          </span>
        </button>
        <button
          type="button"
          @click="activeView = 'consolidated'"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer"
          :class="activeView === 'consolidated' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-indigo-500/60'"
        >
          <span>Consolidado Diario y Correo</span>
        </button>
      </div>
    </div>

    <TeamCoreHistoryPanel
      v-if="activeView === 'history'"
      ref="historyPanelRef"
      :busy-key="historyBusyKey"
      @open-report="handleOpenHistoryReport"
      @download-excel="handleDownloadHistoryExcel"
      @load-missing="handleLoadMissingModule"
      @count-change="historyCount = $event"
    />

    <TeamCoreDailyConsolidated
      v-else-if="activeView === 'consolidated'"
      @close="activeView = 'flow'"
    />

    <!-- Stepper de Navegación Visual / Barra de Progreso (4 Pasos) -->
    <div v-show="activeView === 'flow'" class="inspira-card p-3 sm:p-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <!-- Paso 1: Carga de Archivos -->
        <div
          @click="currentStep = 1"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer"
          :class="[
            currentStep === 1
              ? 'bg-brand-500/10 border-brand-500/40 text-brand-600 dark:text-brand-400 shadow-sm'
              : rawData
              ? 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              : 'opacity-50 border-transparent text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
            :class="[
              currentStep === 1
                ? 'bg-brand-600 text-white shadow-glow-sm'
                : rawData
                ? 'bg-emerald-500 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <Check v-if="rawData && currentStep > 1" class="w-4 h-4" />
            <span v-else>1</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">Paso 1: Carga de Archivo</span>
            <span class="text-[10px] text-zinc-400 truncate">
              {{ rawData ? `${rawData.fileName} (${rawData.rows.length} colab.)` : 'Gestor Supervisor o Mercaderista' }}
            </span>
          </div>
        </div>

        <!-- Paso 2: Rango de Fechas -->
        <div
          @click="rawData && (currentStep = 2)"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all"
          :class="[
            !rawData ? 'opacity-40 cursor-not-allowed border-transparent text-zinc-400' : 'cursor-pointer',
            currentStep === 2
              ? 'bg-blue-500/10 border-blue-500/40 text-blue-600 dark:text-blue-400 shadow-sm'
              : transformedData
              ? 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              : 'border-zinc-200/50 dark:border-zinc-800/50 text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
            :class="[
              currentStep === 2
                ? 'bg-blue-600 text-white shadow-glow-sm'
                : transformedData
                ? 'bg-emerald-500 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <Check v-if="transformedData && currentStep > 2" class="w-4 h-4" />
            <span v-else>2</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">Paso 2: Rango de Fechas</span>
            <span class="text-[10px] text-zinc-400 truncate">
              {{ transformedData ? `${transformedData.datesFormatted.length} días seleccionados` : 'Selección de columnas a incluir' }}
            </span>
          </div>
        </div>

        <!-- Paso 3: Matriz de Visitas Realizadas (Etapa 1) -->
        <div
          @click="transformedData && (currentStep = 3, resultsActiveTab = 'data')"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all"
          :class="[
            !transformedData ? 'opacity-40 cursor-not-allowed border-transparent text-zinc-400' : 'cursor-pointer',
            currentStep === 3 && resultsActiveTab === 'data'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 shadow-sm'
              : transformedData
              ? 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              : 'border-zinc-200/50 dark:border-zinc-800/50 text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
            :class="[
              currentStep === 3 && resultsActiveTab === 'data'
                ? 'bg-emerald-600 text-white shadow-glow-sm'
                : transformedData && resultsActiveTab !== 'data'
                ? 'bg-emerald-500 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <Check v-if="transformedData && currentStep === 3 && resultsActiveTab !== 'data'" class="w-4 h-4" />
            <span v-else>3</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">Paso 3: Visitas Realizadas</span>
            <span class="text-[10px] text-zinc-400 truncate">
              {{ transformedData ? `${transformedData.grandTotal.toLocaleString('es-CL')} visitas (Etapa 1)` : 'Matriz limpia Data Gestores' }}
            </span>
          </div>
        </div>

        <!-- Paso 4: Tab Gestores (CRUD) & TD Gestor -->
        <div
          @click="transformedData && (currentStep = 3, resultsActiveTab = 'gestores')"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all"
          :class="[
            !transformedData ? 'opacity-40 cursor-not-allowed border-transparent text-zinc-400' : 'cursor-pointer',
            currentStep === 3 && (resultsActiveTab === 'gestores' || resultsActiveTab === 'td')
              ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'border-zinc-200/50 dark:border-zinc-800/50 text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
            :class="[
              currentStep === 3 && (resultsActiveTab === 'gestores' || resultsActiveTab === 'td')
                ? 'bg-indigo-600 text-white shadow-glow-sm'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <span>4</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">
              {{ selectedType === 'mercaderistas' ? 'Paso 4: Mercaderistas & TD Mer' : 'Paso 4: Gestores & TD Gestor' }}
            </span>
            <span class="text-[10px] text-zinc-400 truncate">
              {{ resultsActiveTab === 'td' ? 'Resumen TD activo' : 'Previsualización, CRUD y Excel' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Contenido Dinámico según el Paso Activo con Transición -->
    <div v-show="activeView === 'flow'">
    <transition name="slide-fade" mode="out-in">
      <!-- PASO 1: CARGA DE ARCHIVOS -->
      <div v-if="currentStep === 1" key="step-1">
        <TeamCoreUploader
          :active-data="rawData"
          :selected-type="selectedType"
          @data-loaded="onDataLoaded"
        />
      </div>

      <!-- PASO 2: SELECCIÓN DE RANGO DE FECHAS -->
      <div v-else-if="currentStep === 2 && rawData" key="step-2">
        <TeamCoreDateFilter
          :raw-data="rawData"
          @confirm="onDatesConfirmed"
          @cancel="currentStep = 1"
        />
      </div>

      <!-- PASO 3 & 4: RESULTADOS TRANSFORMADOS, TAB GESTORES/MERCADERISTAS Y TD -->
      <div v-else-if="currentStep === 3 && transformedData" key="step-3">
        <TeamCoreMercaderistasResults
          v-if="transformedData.reportType === 'mercaderistas'"
          :transformed-data="transformedData"
          :active-tab-external="resultsActiveTab"
          @tab-change="resultsActiveTab = $event"
          @edit-range="currentStep = 2"
          @reset="resetFlow"
        />
        <TeamCoreResults
          v-else
          :transformed-data="transformedData"
          :active-tab-external="resultsActiveTab"
          @tab-change="resultsActiveTab = $event"
          @edit-range="currentStep = 2"
          @reset="resetFlow"
        />
      </div>
    </transition>
    </div>

    <!-- Modal / Cortina de Transición Cinematográfica (Senior UX) -->
    <transition name="fade">
      <div
        v-if="isTransitioning"
        class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-md"
      >
        <div class="max-w-md w-full mx-4 p-8 rounded-3xl bg-zinc-900 border border-zinc-700/80 shadow-2xl text-center space-y-6 relative overflow-hidden">
          <!-- Efecto de Luz de Fondo -->
          <div class="absolute -top-24 -left-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>
          <div class="absolute -bottom-24 -right-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

          <!-- Spinner Animado con Íconos -->
          <div class="relative w-20 h-20 mx-auto flex items-center justify-center">
            <div class="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin"></div>
            <div class="absolute inset-2 rounded-full border-4 border-emerald-500/20 border-b-emerald-500 animate-spin-reverse"></div>
            <Sparkles class="w-8 h-8 text-blue-400 animate-pulse" />
          </div>

          <!-- Textos de Progreso -->
          <div class="space-y-2">
            <h3 class="text-lg font-extrabold text-white tracking-wide">
              Transformando Matriz TeamCore
            </h3>
            <p class="text-xs text-zinc-400 font-mono">
              {{ transitionMessage }}
            </p>
          </div>

          <!-- Barra de Progreso Dinámica -->
          <div class="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 transition-all duration-300 rounded-full"
              :style="{ width: `${transitionProgress}%` }"
            ></div>
          </div>

          <!-- Pasos de Validación -->
          <div class="text-left text-xs space-y-2 pt-2 border-t border-zinc-800 font-mono">
            <div class="flex items-center gap-2" :class="transitionProgress >= 25 ? 'text-emerald-400' : 'text-zinc-600'">
              <Check class="w-3.5 h-3.5" />
              <span>Limpieza de columnas Planificadas y %</span>
            </div>
            <div class="flex items-center gap-2" :class="transitionProgress >= 65 ? 'text-emerald-400' : 'text-zinc-600'">
              <Check class="w-3.5 h-3.5" />
              <span>Filtro de fechas seleccionadas</span>
            </div>
            <div class="flex items-center gap-2" :class="transitionProgress >= 100 ? 'text-emerald-400' : 'text-zinc-600'">
              <Check class="w-3.5 h-3.5" />
              <span>Cálculo de totales y orden alfabético</span>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  Check,
  Sparkles
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import TeamCoreUploader from '~/components/reports/teamcore/TeamCoreUploader.vue'
import TeamCoreDateFilter from '~/components/reports/teamcore/TeamCoreDateFilter.vue'
import TeamCoreResults from '~/components/reports/teamcore/TeamCoreResults.vue'
import TeamCoreMercaderistasResults from '~/components/reports/teamcore/TeamCoreMercaderistasResults.vue'
import TeamCoreDailyConsolidated from '~/components/reports/teamcore/TeamCoreDailyConsolidated.vue'
import TeamCoreHistoryPanel from '~/components/reports/teamcore/TeamCoreHistoryPanel.vue'
import {
  useTeamCoreProcessor,
  type TeamCoreRawData,
  type TeamCoreTransformedTable
} from '~/composables/useTeamCoreProcessor'
import { useTeamCoreMercaderistas } from '~/composables/useTeamCoreMercaderistas'

const route = useRoute()
const currentStep = ref(1)
const activeView = ref<'flow' | 'history' | 'consolidated'>('flow')
const activeReportDate = ref(new Date().toISOString().slice(0, 10))
const historyCount = ref(0)
const historyBusyKey = ref('')
const saveToast = ref('')
const historyPanelRef = ref<{ refresh: () => Promise<void> } | null>(null)
const resultsActiveTab = ref<'data' | 'gestores' | 'td'>('data')
const selectedType = ref<'gestores' | 'mercaderistas'>('gestores')

const rawData = ref<TeamCoreRawData | null>(null)
const transformedData = ref<TeamCoreTransformedTable | null>(null)

// Estados de la transición cinematográfica
const isTransitioning = ref(false)
const transitionProgress = ref(0)
const transitionMessage = ref('Iniciando procesamiento...')

const {
  filterTeamCoreByDates,
  calculateGestoresAudit,
  calculateTdGestor,
  exportFullTeamCoreWorkbook
} = useTeamCoreProcessor()
const {
  calculateMercaderistasAudit,
  calculateTdMercaderistas,
  exportFullMercaderistasWorkbook
} = useTeamCoreMercaderistas()

const showSaveToast = (msg: string) => {
  saveToast.value = msg
  setTimeout(() => { saveToast.value = '' }, 3200)
}

const buildRankingFromRows = (rows: Array<{ nombre: string; zona: string; cumplimientoMensual: number; totalReal: number; totalCob: number }>) => {
  const valid = rows
    .filter(r => Number.isFinite(r.cumplimientoMensual) && r.totalCob > 0)
    .map(r => ({
      nombre: r.nombre,
      zona: r.zona,
      pct: r.cumplimientoMensual,
      real: Math.round(r.totalReal || 0),
      cob: Math.round(r.totalCob || 0)
    }))
  const desc = [...valid].sort((a, b) => b.pct - a.pct)
  const asc = [...valid].sort((a, b) => a.pct - b.pct)
  return { top3: desc.slice(0, 3), bottom3: asc.slice(0, 3) }
}

const persistDailySnapshot = async (result: TeamCoreTransformedTable, fileName: string, reportDateOverride?: string) => {
  const reportDate = reportDateOverride || activeReportDate.value || new Date().toISOString().slice(0, 10)
  try {
    if (result.reportType === 'mercaderistas') {
      const audit = calculateMercaderistasAudit(result)
      const td = calculateTdMercaderistas(audit.rows)
      const rows = audit.rows.map(r => ({
        nombre: r.nombre || r.usuario || '',
        usuario: r.usuario,
        zona: r.zona,
        nombreCompletoGestor: r.nombreCompletoGestor,
        sala: r.sala,
        totalReal: r.totalReal,
        totalCob: r.totalCob,
        cumplimientoMensual: r.cumplimientoMensual
      }))
      const { top3, bottom3 } = buildRankingFromRows(rows)
      const res: any = await $fetch('/api/teamcore/daily-report', {
        method: 'POST',
        body: {
          module: 'mercaderistas',
          reportDate,
          periodLabel: audit.monthDays?.[0]?.isoDate?.slice(0, 7) || '',
          fileName,
          summary: {
            total: audit.totalMercaderistas,
            totalVisitas: rows.reduce((acc, r) => acc + (r.totalReal || 0), 0),
            avgMensual: audit.avgCumplimientoMensual,
            top3,
            bottom3
          },
          td,
          rows,
          matrixJson: result
        }
      })
      showSaveToast(res?.syncedSupabase ? `Guardado en Supabase (${reportDate})` : `Guardado local (${reportDate})`)
    } else {
      const audit = calculateGestoresAudit(result)
      const td = calculateTdGestor(audit.rows)
      const rows = audit.rows.map(r => ({
        nombre: r.nombreCompleto || r.nombreTcore || '',
        zona: r.zona,
        subgerente: r.subgerente,
        totalReal: r.totalReal,
        totalCob: r.totalCob,
        cumplimientoMensual: r.cumplimientoMensual
      }))
      const { top3, bottom3 } = buildRankingFromRows(rows)
      const res: any = await $fetch('/api/teamcore/daily-report', {
        method: 'POST',
        body: {
          module: 'gestores',
          reportDate,
          periodLabel: audit.monthDays?.[0]?.isoDate?.slice(0, 7) || '',
          fileName,
          summary: {
            total: td.grandTotal.totalGestores,
            totalVisitas: rows.reduce((acc, r) => acc + (r.totalReal || 0), 0),
            avgMensual: td.grandTotal.avgCumplimientoMensual,
            top3,
            bottom3
          },
          td,
          rows,
          matrixJson: result
        }
      })
      showSaveToast(res?.syncedSupabase ? `Guardado en Supabase (${reportDate})` : `Guardado local (${reportDate})`)
    }
    historyPanelRef.value?.refresh()
  } catch (err) {
    console.warn('No se pudo guardar snapshot diario consolidado:', err)
  }
}

const handleOpenHistoryReport = async ({ date, module }: { date: string; module: 'gestores' | 'mercaderistas' }) => {
  historyBusyKey.value = `${date}-open-${module}`
  try {
    const res: any = await $fetch(`/api/teamcore/daily-report?date=${encodeURIComponent(date)}`)
    const rep = res?.report
    const matrix: TeamCoreTransformedTable | null =
      module === 'gestores' ? rep?.gestoresMatrixJson : rep?.mercaderistasMatrixJson

    if (!matrix) {
      alert('Este registro histórico no tiene matriz guardada para editar. Vuelve a procesar el archivo para habilitar edición y descarga.')
      return
    }
    activeReportDate.value = date
    selectedType.value = module
    transformedData.value = matrix
    resultsActiveTab.value = 'data'
    currentStep.value = 3
    activeView.value = 'flow'
  } finally {
    historyBusyKey.value = ''
  }
}

const handleDownloadHistoryExcel = async ({ date, module }: { date: string; module: 'gestores' | 'mercaderistas' }) => {
  historyBusyKey.value = `${date}-dl-${module}`
  try {
    const res: any = await $fetch(`/api/teamcore/daily-report?date=${encodeURIComponent(date)}`)
    const rep = res?.report
    const matrix: TeamCoreTransformedTable | null =
      module === 'gestores' ? rep?.gestoresMatrixJson : rep?.mercaderistasMatrixJson

    if (!matrix) {
      alert('Este registro histórico no tiene matriz guardada para exportar. Vuelve a procesar el archivo para habilitar la descarga.')
      return
    }
    if (module === 'mercaderistas') {
      const audit = calculateMercaderistasAudit(matrix)
      const td = calculateTdMercaderistas(audit.rows)
      await exportFullMercaderistasWorkbook(matrix, audit, td)
    } else {
      const audit = calculateGestoresAudit(matrix)
      const td = calculateTdGestor(audit.rows)
      await exportFullTeamCoreWorkbook(matrix, audit, td)
    }
  } finally {
    historyBusyKey.value = ''
  }
}

const handleLoadMissingModule = ({ date, module }: { date: string; module: 'gestores' | 'mercaderistas' }) => {
  activeReportDate.value = date
  selectedType.value = module
  rawData.value = null
  transformedData.value = null
  currentStep.value = 1
  activeView.value = 'flow'
}

onMounted(async () => {
  if (route.query.view === 'history') {
    activeView.value = 'history'
  } else if (route.query.view === 'consolidated') {
    activeView.value = 'consolidated'
  }
  try {
    const res: any = await $fetch('/api/teamcore/daily-report')
    historyCount.value = Array.isArray(res?.dates) ? res.dates.length : 0
  } catch {}
})

// Cuando se carga el archivo (Paso 1)
const onDataLoaded = (data: TeamCoreRawData) => {
  rawData.value = data
  selectedType.value = data.reportType
  // Avanzar al paso 2 (Selección de Rango)
  currentStep.value = 2
}

// Cuando se confirma el rango de fechas en el Paso 2
const onDatesConfirmed = (selectedDates: string[]) => {
  if (!rawData.value) return

  // Activar cortina de transición llamativa
  isTransitioning.value = true
  transitionProgress.value = 15
  transitionMessage.value = 'Depurando columnas no requeridas...'

  setTimeout(() => {
    transitionProgress.value = 50
    transitionMessage.value = 'Mapeando valores de Realizadas por fecha...'

    setTimeout(() => {
      transitionProgress.value = 85
      transitionMessage.value = 'Calculando sumatorias y estructura final...'

      const result = filterTeamCoreByDates(rawData.value!, selectedDates)
      transformedData.value = result
      persistDailySnapshot(result, rawData.value!.fileName)

      setTimeout(() => {
        transitionProgress.value = 100
        transitionMessage.value = '¡Transformación completada con éxito!'

        setTimeout(() => {
          isTransitioning.value = false
          currentStep.value = 3
        }, 300)
      }, 350)
    }, 400)
  }, 350)
}

// Reset completo del flujo
const resetFlow = () => {
  rawData.value = null
  transformedData.value = null
  resultsActiveTab.value = 'data'
  currentStep.value = 1
}
</script>

<style scoped>
/* Transición entre pasos */
.slide-fade-enter-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-fade-leave-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-fade-enter-from {
  transform: translateY(12px) scale(0.99);
  opacity: 0;
}
.slide-fade-leave-to {
  transform: translateY(-8px) scale(0.99);
  opacity: 0;
}

/* Transición modal fade */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes spin-reverse {
  from {
    transform: rotate(360deg);
  }
  to {
    transform: rotate(0deg);
  }
}

.animate-spin-reverse {
  animation: spin-reverse 1.5s linear infinite;
}
</style>
