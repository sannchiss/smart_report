<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado Principal del Módulo -->
    <ReportHeader
      title="Reporte de Jornadas Abiertas & Asistencia"
      description="Procesamiento inteligente en 3 pasos: Carga de Dotación Vigente, cruce por RUT con Asistencia de Jornada y generación automatizada de Tablas Dinámicas (TD ZONA y TD ZONA-SUCURSAL)."
      category="Control Operacional & Asistencia"
      badge="Flujo Automatizado"
      @refresh="resetAll"
    />

    <!-- Stepper / Barra de Progreso Minimalista Inspira UI -->
    <div class="inspira-card p-4 sm:p-5">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <!-- Paso 1 -->
        <div
          @click="dotacionList.length > 0 && (currentStep = 1)"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer"
          :class="[
            currentStep === 1
              ? 'bg-brand-500/10 border-brand-500/40 text-brand-600 dark:text-brand-400'
              : dotacionList.length > 0
              ? 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              : 'opacity-50 border-transparent text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
            :class="[
              currentStep === 1
                ? 'bg-brand-600 text-white shadow-glow-sm'
                : dotacionList.length > 0
                ? 'bg-emerald-500 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <Check v-if="dotacionList.length > 0 && currentStep > 1" class="w-4 h-4" />
            <span v-else>1</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">Paso 1: Dotación Vigente</span>
            <span class="text-[10px] text-zinc-400 truncate">
              {{ dotacionList.length > 0 ? `${dotacionList.length} colaboradores` : 'Subir o cargar dotación' }}
            </span>
          </div>
        </div>

        <!-- Paso 2 -->
        <div
          @click="dotacionList.length > 0 && (currentStep = 2)"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer"
          :class="[
            currentStep === 2
              ? 'bg-teal-500/10 border-teal-500/40 text-teal-600 dark:text-teal-400'
              : asistenciaList.length > 0
              ? 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              : 'opacity-50 border-transparent text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
            :class="[
              currentStep === 2
                ? 'bg-teal-600 text-white shadow-glow-sm'
                : asistenciaList.length > 0
                ? 'bg-emerald-500 text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <Check v-if="asistenciaList.length > 0 && currentStep > 2" class="w-4 h-4" />
            <span v-else>2</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">Paso 2: Asistencia & Cruce RUT</span>
            <span class="text-[10px] text-zinc-400 truncate">
              {{ asistenciaList.length > 0 ? `${asistenciaList.length.toLocaleString('es-CL')} registros` : 'Cruce automático por RUT' }}
            </span>
          </div>
        </div>

        <!-- Paso 3 -->
        <div
          @click="asistenciaList.length > 0 && (currentStep = 3)"
          class="flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer"
          :class="[
            currentStep === 3
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              : 'opacity-50 border-transparent text-zinc-400'
          ]"
        >
          <div
            class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
            :class="[
              currentStep === 3
                ? 'bg-emerald-600 text-white shadow-glow-sm'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
            ]"
          >
            <span>3</span>
          </div>
          <div class="flex flex-col truncate">
            <span class="text-xs font-bold truncate">Paso 3: Tablas Dinámicas & Excel</span>
            <span class="text-[10px] text-zinc-400 truncate">TD ZONA, TD ZONA-SUCURSAL y Exportación</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Loader si se está recuperando de Historial -->
    <div v-if="isLoadingHistorical" class="inspira-card p-16 text-center animate-fade-in">
      <Loader2 class="w-8 h-8 animate-spin mx-auto mb-3 text-brand-500" />
      <h3 class="text-sm font-bold text-zinc-800 dark:text-zinc-200">Recuperando reporte histórico desde SQLite...</h3>
      <p class="text-xs text-zinc-500 mt-1">Descomprimiendo datasets de dotación y asistencia en memoria.</p>
    </div>

    <!-- Contenido Dinámico según el Paso Activo -->
    <template v-else>
      <StepDotacion
        v-if="currentStep === 1"
        v-model:dotacion-list="dotacionList"
        v-model:active-dotacion-list="activeDotacionList"
        v-model:asistencia-list="asistenciaList"
        @next="currentStep = 2"
      />

      <StepAsistencia
        v-else-if="currentStep === 2"
        :dotacion-list="dotacionList"
        v-model:active-dotacion-list="activeDotacionList"
        v-model:asistencia-list="asistenciaList"
        v-model:active-asistencia-list="activeAsistenciaList"
        @prev="currentStep = 1"
        @next="currentStep = 3"
      />

      <StepResultados
        v-else-if="currentStep === 3"
        :dotacion-list="activeDotacionList.length > 0 ? activeDotacionList : dotacionList"
        :asistencia-list="activeAsistenciaList.length > 0 ? activeAsistenciaList : asistenciaList"
        @prev="currentStep = 2"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Check, Loader2 } from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import StepDotacion from '~/components/reports/jornadas/StepDotacion.vue'
import StepAsistencia from '~/components/reports/jornadas/StepAsistencia.vue'
import StepResultados from '~/components/reports/jornadas/StepResultados.vue'
import type {
  DotacionCleanRecord,
  AsistenciaRecord
} from '~/composables/useJornadasAbiertasProcessor'

const route = useRoute()
const currentStep = ref(1)
const dotacionList = ref<DotacionCleanRecord[]>([])
const activeDotacionList = ref<DotacionCleanRecord[]>([])
const asistenciaList = ref<AsistenciaRecord[]>([])
const activeAsistenciaList = ref<AsistenciaRecord[]>([])
const isLoadingHistorical = ref(false)

const resetAll = () => {
  dotacionList.value = []
  activeDotacionList.value = []
  asistenciaList.value = []
  activeAsistenciaList.value = []
  currentStep.value = 1
}

onMounted(async () => {
  const loadId = route.query.loadReportId as string
  if (loadId) {
    isLoadingHistorical.value = true
    try {
      const res = await $fetch<{ success: boolean; report: any; datasets: any }>(`/api/reports/${loadId}`)
      if (res && res.success && res.datasets) {
        dotacionList.value = res.datasets.dotacion || []
        activeDotacionList.value = res.datasets.dotacion || []
        asistenciaList.value = res.datasets.asistencia || []
        activeAsistenciaList.value = res.datasets.asistencia || []
        currentStep.value = 3
      }
    } catch (err) {
      console.error('Error al cargar reporte histórico:', err)
      alert('No se pudo cargar el reporte histórico.')
    } finally {
      isLoadingHistorical.value = false
    }
  }
})
</script>
