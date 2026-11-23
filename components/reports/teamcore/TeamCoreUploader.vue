<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Banner Introductorio -->
    <div class="inspira-card p-6 bg-gradient-to-r from-brand-500/10 via-purple-500/5 to-transparent border-brand-500/20">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider mb-1">
            <Sparkles class="w-4 h-4 text-brand-500 animate-pulse" />
            <span>Automatización TeamCore • Etapa 1</span>
          </div>
          <h2 class="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Procesador Inteligente de Visitas y Cumplimiento
          </h2>
          <p class="text-xs text-zinc-600 dark:text-zinc-400 max-w-2xl mt-1 leading-relaxed">
            Reemplaza las macros manuales de Excel (<em>borra</em>, <em>ordenar</em> y <em>macro1</em>). Carga el archivo en bruto en formato 
            <span class="font-mono font-semibold text-brand-600">.csv</span>, 
            <span class="font-mono font-semibold text-brand-600">.xlsx</span> o 
            <span class="font-mono font-semibold text-brand-600">.xls</span>, selecciona el rango de días y obtén la tabla limpia con las visitas realizadas consolidadas.
          </p>
        </div>

        <!-- Indicador de estado -->
        <div class="flex items-center gap-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 shrink-0">
          <div class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
          <span class="text-xs font-medium text-zinc-700 dark:text-zinc-300">Motor de Transformación Listo</span>
        </div>
      </div>
    </div>

    <!-- Opciones de Carga: Gestor Supervisor y Mercaderista -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      <!-- 1. Reporte Gestor Supervisor (Objetivo Principal Etapa 1) -->
      <div
        class="inspira-card p-6 border-2 transition-all duration-300 relative overflow-hidden group"
        :class="[
          isDraggingGestor
            ? 'border-brand-500 bg-brand-500/10 scale-[1.01] shadow-glow-md'
            : selectedType === 'gestores' && activeData
            ? 'border-emerald-500/50 bg-emerald-500/5'
            : 'border-zinc-200 dark:border-zinc-800 hover:border-brand-500/40 bg-white dark:bg-zinc-900'
        ]"
        @dragenter.prevent="isDraggingGestor = true"
        @dragover.prevent="isDraggingGestor = true"
        @dragleave.prevent="isDraggingGestor = false"
        @drop.prevent="onDropGestor"
      >
        <!-- Badge Destacado -->
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2">
            <div class="w-9 h-9 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <Users class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                Reporte Gestor Supervisor
                <span class="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                  Etapa 1 Activa
                </span>
              </h3>
              <p class="text-[11px] text-zinc-500">Métricas de supervisores y gestores de sala</p>
            </div>
          </div>

          <span class="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
            CSV / XLSX / XLS
          </span>
        </div>

        <!-- Zona Drag & Drop -->
        <div
          @click="openFileInput('gestor')"
          class="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200"
          :class="[
            isDraggingGestor
              ? 'border-brand-500 bg-brand-500/5'
              : 'border-zinc-300 dark:border-zinc-700/80 hover:border-brand-500/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
          ]"
        >
          <input
            ref="fileInputGestor"
            type="file"
            accept=".csv, .xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, text/csv"
            class="hidden"
            @change="onFileChange($event, 'gestores')"
          />

          <div class="flex flex-col items-center space-y-2 pointer-events-none">
            <div class="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <UploadCloud v-if="!loadingGestor" class="w-6 h-6" />
              <Loader2 v-else class="w-6 h-6 animate-spin text-brand-500" />
            </div>

            <p class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <span class="text-brand-600 dark:text-brand-400 underline">Haz clic para subir</span> o arrastra tu archivo aquí
            </p>
            <p class="text-[11px] text-zinc-400">
              Compatible con exportación oficial TeamCore (detalle_cumplimiento_de_visitas gestores)
            </p>
          </div>
        </div>

        <!-- Archivo Cargado o Acciones Rápidas -->
        <div class="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div v-if="activeData && activeData.reportType === 'gestores'" class="flex items-center gap-2">
            <CheckCircle2 class="w-4 h-4 text-emerald-500 shrink-0" />
            <div class="text-xs">
              <span class="font-semibold text-zinc-900 dark:text-zinc-100 font-mono">{{ activeData.fileName }}</span>
              <span class="text-[11px] text-zinc-400 block">
                {{ activeData.rows.length }} gestores detectados • {{ activeData.availableDates.length }} días
              </span>
            </div>
          </div>

          <div v-else class="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <FileSpreadsheet class="w-3.5 h-3.5 text-zinc-400" />
            <span>Esperando archivo de Gestores...</span>
          </div>

          <!-- Botón de prueba rápida con archivo real -->
          <button
            type="button"
            @click.stop="loadRealExample('gestores')"
            :disabled="loadingGestor"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/50 hover:bg-brand-100 dark:hover:bg-brand-900/60 border border-brand-200 dark:border-brand-800 rounded-lg transition-all cursor-pointer shadow-sm disabled:opacity-50"
            title="Cargar automáticamente el archivo 'detalle_cumplimiento_de_visitas gestores.csv'"
          >
            <Sparkles class="w-3.5 h-3.5 text-brand-500" />
            <span>{{ loadingGestor ? 'Cargando muestra...' : 'Cargar Muestra Real' }}</span>
          </button>
        </div>
      </div>

      <!-- 2. Reporte Mercaderista (Soporte Preparado) -->
      <div
        class="inspira-card p-6 border-2 transition-all duration-300 relative overflow-hidden group"
        :class="[
          isDraggingMerc
            ? 'border-purple-500 bg-purple-500/10 scale-[1.01] shadow-glow-md'
            : selectedType === 'mercaderistas' && activeData
            ? 'border-purple-500/50 bg-purple-500/5'
            : 'border-zinc-200 dark:border-zinc-800 hover:border-purple-500/40 bg-white dark:bg-zinc-900'
        ]"
        @dragenter.prevent="isDraggingMerc = true"
        @dragover.prevent="isDraggingMerc = true"
        @dragleave.prevent="isDraggingMerc = false"
        @drop.prevent="onDropMerc"
      >
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2">
            <div class="w-9 h-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <ShoppingBag class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                Reporte de Mercaderistas
                <span class="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                  Habilitado
                </span>
              </h3>
              <p class="text-[11px] text-zinc-500">Métricas de visitas operativas por usuario mercaderista</p>
            </div>
          </div>

          <span class="text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
            CSV / XLSX / XLS
          </span>
        </div>

        <div
          @click="openFileInput('merc')"
          class="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200"
          :class="[
            isDraggingMerc
              ? 'border-purple-500 bg-purple-500/5'
              : 'border-zinc-300 dark:border-zinc-700/80 hover:border-purple-500/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
          ]"
        >
          <input
            ref="fileInputMerc"
            type="file"
            accept=".csv, .xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, text/csv"
            class="hidden"
            @change="onFileChange($event, 'mercaderistas')"
          />

          <div class="flex flex-col items-center space-y-2 pointer-events-none">
            <div class="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <UploadCloud v-if="!loadingMerc" class="w-6 h-6" />
              <Loader2 v-else class="w-6 h-6 animate-spin text-purple-500" />
            </div>

            <p class="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <span class="text-purple-600 dark:text-purple-400 underline">Haz clic para subir</span> o arrastra tu archivo aquí
            </p>
            <p class="text-[11px] text-zinc-400">
              Compatible con exportación oficial TeamCore (detalle_cumplimiento_de_visitas mercaderistas)
            </p>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div v-if="activeData && activeData.reportType === 'mercaderistas'" class="flex items-center gap-2">
            <CheckCircle2 class="w-4 h-4 text-emerald-500 shrink-0" />
            <div class="text-xs">
              <span class="font-semibold text-zinc-900 dark:text-zinc-100 font-mono">{{ activeData.fileName }}</span>
              <span class="text-[11px] text-zinc-400 block">
                {{ activeData.rows.length }} mercaderistas detectados • {{ activeData.availableDates.length }} días
              </span>
            </div>
          </div>

          <div v-else class="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <FileSpreadsheet class="w-3.5 h-3.5 text-zinc-400" />
            <span>Esperando archivo de Mercaderistas...</span>
          </div>

          <button
            type="button"
            @click.stop="loadRealExample('mercaderistas')"
            :disabled="loadingMerc"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800 rounded-lg transition-all cursor-pointer shadow-sm disabled:opacity-50"
            title="Cargar automáticamente el archivo 'detalle_cumplimiento_de_visitas mercaderistas.csv'"
          >
            <Sparkles class="w-3.5 h-3.5 text-purple-500" />
            <span>{{ loadingMerc ? 'Cargando muestra...' : 'Cargar Muestra Real' }}</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  Sparkles,
  Users,
  ShoppingBag,
  UploadCloud,
  Loader2,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-vue-next'
import { useTeamCoreProcessor, type TeamCoreRawData } from '~/composables/useTeamCoreProcessor'

const props = defineProps<{
  activeData: TeamCoreRawData | null
  selectedType: 'gestores' | 'mercaderistas'
}>()

const emit = defineEmits<{
  (e: 'data-loaded', data: TeamCoreRawData): void
}>()

const { parseTeamCoreFile, parseTeamCoreCsvText } = useTeamCoreProcessor()

const fileInputGestor = ref<HTMLInputElement | null>(null)
const fileInputMerc = ref<HTMLInputElement | null>(null)

const isDraggingGestor = ref(false)
const isDraggingMerc = ref(false)

const loadingGestor = ref(false)
const loadingMerc = ref(false)

const openFileInput = (type: 'gestor' | 'merc') => {
  if (type === 'gestor') {
    fileInputGestor.value?.click()
  } else {
    fileInputMerc.value?.click()
  }
}

const handleFile = async (file: File, type: 'gestores' | 'mercaderistas') => {
  if (type === 'gestores') loadingGestor.value = true
  else loadingMerc.value = true

  try {
    const raw = await parseTeamCoreFile(file, type)
    emit('data-loaded', raw)
  } catch (err: any) {
    alert(`Error al procesar archivo: ${err.message || err}`)
  } finally {
    if (type === 'gestores') loadingGestor.value = false
    else loadingMerc.value = false
  }
}

const onFileChange = (e: Event, type: 'gestores' | 'mercaderistas') => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files[0]) {
    handleFile(target.files[0], type)
  }
}

const onDropGestor = (e: DragEvent) => {
  isDraggingGestor.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
    handleFile(e.dataTransfer.files[0], 'gestores')
  }
}

const onDropMerc = (e: DragEvent) => {
  isDraggingMerc.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
    handleFile(e.dataTransfer.files[0], 'mercaderistas')
  }
}

const loadRealExample = async (type: 'gestores' | 'mercaderistas') => {
  if (type === 'gestores') loadingGestor.value = true
  else loadingMerc.value = true

  try {
    const res = await $fetch<any>(`/api/reports/load-example-teamcore?type=${type}`)
    if (res && res.content) {
      const parsed = parseTeamCoreCsvText(res.content, res.fileName, res.fileSize, type)
      emit('data-loaded', parsed)
    }
  } catch (err: any) {
    alert(`No se pudo cargar el archivo de ejemplo: ${err.message || err}`)
  } finally {
    if (type === 'gestores') loadingGestor.value = false
    else loadingMerc.value = false
  }
}
</script>
