<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Header del Filtro de Rango -->
    <div class="inspira-card p-5 bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border-blue-500/20">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <Calendar class="w-4 h-4" />
            <span>Paso 2: Selección de Rango Temporal</span>
          </div>
          <h3 class="text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
            Filtro de Columnas y Días para el Reporte
          </h3>
          <p class="text-xs text-zinc-600 dark:text-zinc-400 max-w-2xl mt-0.5">
            El archivo original contiene <span class="font-bold text-zinc-800 dark:text-zinc-200">{{ rawData.availableDates.length }} fechas</span> (hasta octubre). 
            Selecciona el rango deseado (por ejemplo, <span class="font-semibold text-blue-600 dark:text-blue-400">01-09-2026 al 30-09-2026</span>) para generar la matriz final limpia únicamente con las columnas de <em>Realizadas</em>.
          </p>
        </div>

        <!-- Tag con archivo activo -->
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs shadow-sm self-start sm:self-auto">
          <FileText class="w-4 h-4 text-blue-500" />
          <div class="flex flex-col text-left">
            <span class="font-semibold text-zinc-800 dark:text-zinc-200 font-mono truncate max-w-[200px]">{{ rawData.fileName }}</span>
            <span class="text-[10px] text-zinc-400">{{ rawData.rows.length }} colaboradores detectados</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Presets Rápidos -->
    <div class="inspira-card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
          <Wand2 class="w-3.5 h-3.5 text-blue-500" />
          <span>Atajos de Selección Rápida</span>
        </span>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="selectAll"
            class="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Seleccionar Todo
          </button>
          <span class="text-zinc-300 dark:text-zinc-700">•</span>
          <button
            type="button"
            @click="clearAll"
            class="text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:underline cursor-pointer"
          >
            Deseleccionar Todo
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="selectSeptemberMonth"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer shadow-sm"
          :class="isSeptemberSelected ? 'bg-blue-600 text-white border-blue-600 shadow-blue-500/20' : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 hover:bg-blue-100'"
        >
          <Sparkles class="w-3.5 h-3.5 text-blue-400" />
          <span>Mes de Septiembre (01-09 al 30-09)</span>
          <span class="text-[10px] px-1.5 py-0.2 rounded-full" :class="isSeptemberSelected ? 'bg-blue-800 text-white' : 'bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200'">30 días</span>
        </button>

        <button
          type="button"
          @click="selectFullRange"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer"
        >
          <CalendarDays class="w-3.5 h-3.5 text-zinc-400" />
          <span>Todas las Fechas ({{ rawData.availableDates.length }} días)</span>
        </button>

        <button
          type="button"
          @click="selectQuincena(1)"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer"
        >
          <span>1ª Quincena (01 al 15)</span>
        </button>

        <button
          type="button"
          @click="selectQuincena(2)"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer"
        >
          <span>2ª Quincena (16 al 30)</span>
        </button>

        <button
          type="button"
          @click="selectBusinessDays"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer"
        >
          <span>Solo Días Hábiles (Lun a Vie)</span>
        </button>
      </div>

      <!-- Selectores de Rango Desde / Hasta -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
        <div class="flex items-center gap-2">
          <label class="text-xs font-semibold text-zinc-600 dark:text-zinc-400 whitespace-nowrap w-14">Desde:</label>
          <select
            v-model="rangeStart"
            @change="applyRangePicker"
            class="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            <option v-for="d in rawData.availableDates" :key="d" :value="d">
              {{ formatISOToDMY(d) }} ({{ getDayOfWeekName(d) }})
            </option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <label class="text-xs font-semibold text-zinc-600 dark:text-zinc-400 whitespace-nowrap w-14">Hasta:</label>
          <select
            v-model="rangeEnd"
            @change="applyRangePicker"
            class="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
          >
            <option v-for="d in rawData.availableDates" :key="d" :value="d">
              {{ formatISOToDMY(d) }} ({{ getDayOfWeekName(d) }})
            </option>
          </select>
        </div>
      </div>
    </div>

    <!-- Grilla Interactiva de Días Disponibles -->
    <div class="inspira-card p-5 space-y-3">
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-2">
          <h4 class="text-xs font-bold text-zinc-900 dark:text-zinc-100">
            Días Incluidos en la Transformación
          </h4>
          <span class="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold border border-blue-500/20">
            {{ selectedDates.length }} de {{ rawData.availableDates.length }} seleccionados
          </span>
        </div>
        <span class="text-[11px] text-zinc-400">
          Haz clic en cualquier día para activarlo o desactivarlo
        </span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 lg:grid-cols-10 gap-2 max-h-72 overflow-y-auto pr-1">
        <button
          v-for="d in rawData.availableDates"
          :key="d"
          type="button"
          @click="toggleDate(d)"
          class="flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all cursor-pointer relative group"
          :class="[
            selectedDates.includes(d)
              ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300 font-bold shadow-sm'
              : 'bg-zinc-50/50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 opacity-60 hover:opacity-100'
          ]"
        >
          <!-- Checkmark icon badge -->
          <div
            v-if="selectedDates.includes(d)"
            class="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-blue-600 text-white flex items-center justify-center"
          >
            <Check class="w-2.5 h-2.5" />
          </div>

          <span class="text-[10px] uppercase font-semibold text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-200">
            {{ getDayOfWeekName(d) }}
          </span>
          <span class="text-xs font-mono font-bold my-0.5">
            {{ formatISOToDMY(d).split('-').slice(0, 2).join('/') }}
          </span>
          <span class="text-[9px] font-mono text-zinc-400">
            {{ getDayVisitsSum(d) }} vis.
          </span>
        </button>
      </div>
    </div>

    <!-- Barra de Confirmación y Resumen -->
    <div class="inspira-card p-5 bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
      <div class="flex items-center gap-4">
        <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
          <CheckCheck class="w-6 h-6 text-white" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h4 class="text-sm font-bold text-white">
              Resumen de Transformación
            </h4>
            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
              {{ selectedDates.length }} Columnas de Días
            </span>
          </div>
          <p class="text-xs text-zinc-300 mt-0.5">
            <span v-if="selectedDates.length > 0">
              Período: <strong class="text-white">{{ formatISOToDMY(selectedDatesSorted[0]) }}</strong> al <strong class="text-white">{{ formatISOToDMY(selectedDatesSorted[selectedDatesSorted.length - 1]) }}</strong> • 
              Total: <strong class="text-emerald-400 font-mono">{{ totalVisitsSelected.toLocaleString('es-CL') }}</strong> visitas realizadas
            </span>
            <span v-else class="text-rose-400">
              Debes seleccionar al menos 1 fecha para continuar.
            </span>
          </p>
        </div>
      </div>

      <!-- Botones de Acción -->
      <div class="flex items-center gap-3 w-full md:w-auto justify-end">
        <button
          type="button"
          @click="emit('cancel')"
          class="px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-all cursor-pointer"
        >
          Cambiar Archivo
        </button>

        <button
          type="button"
          :disabled="selectedDates.length === 0"
          @click="handleConfirm"
          class="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl transition-all shadow-lg shadow-blue-600/30 hover:shadow-glow-md active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none"
        >
          <Sparkles class="w-4 h-4" />
          <span>Confirmar Rango y Transformar</span>
          <ArrowRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import {
  Calendar,
  CalendarDays,
  FileText,
  Wand2,
  Sparkles,
  Check,
  CheckCheck,
  ArrowRight
} from 'lucide-vue-next'
import {
  formatISOToDMY,
  getDayOfWeekName,
  type TeamCoreRawData
} from '~/composables/useTeamCoreProcessor'

const props = defineProps<{
  rawData: TeamCoreRawData
}>()

const emit = defineEmits<{
  (e: 'confirm', dates: string[]): void
  (e: 'cancel'): void
}>()

// Fechas seleccionadas activas
const selectedDates = ref<string[]>([])

// Rango en los selects
const rangeStart = ref(props.rawData.availableDates[0] || '')
const rangeEnd = ref(props.rawData.availableDates[props.rawData.availableDates.length - 1] || '')

// Pre-seleccionar por defecto septiembre (o todo si no hay sept)
const selectSeptemberMonth = () => {
  const septDates = props.rawData.availableDates.filter(d => d.startsWith('2026-09') || d.includes('-09-'))
  if (septDates.length > 0) {
    selectedDates.value = [...septDates].sort()
    rangeStart.value = septDates[0]
    rangeEnd.value = septDates[septDates.length - 1]
  } else {
    selectAll()
  }
}

const selectFullRange = () => {
  selectedDates.value = [...props.rawData.availableDates].sort()
  rangeStart.value = props.rawData.availableDates[0]
  rangeEnd.value = props.rawData.availableDates[props.rawData.availableDates.length - 1]
}

const selectAll = () => {
  selectFullRange()
}

const clearAll = () => {
  selectedDates.value = []
}

const selectQuincena = (q: 1 | 2) => {
  const startDay = q === 1 ? 1 : 16
  const endDay = q === 1 ? 15 : 31

  const filtered = props.rawData.availableDates.filter(d => {
    const parts = d.split('-')
    const day = parseInt(parts[2], 10)
    return day >= startDay && day <= endDay
  })

  if (filtered.length > 0) {
    selectedDates.value = [...filtered].sort()
    rangeStart.value = filtered[0]
    rangeEnd.value = filtered[filtered.length - 1]
  }
}

const selectBusinessDays = () => {
  const filtered = props.rawData.availableDates.filter(d => {
    const name = getDayOfWeekName(d)
    return name !== 'Sáb' && name !== 'Dom'
  })
  selectedDates.value = [...filtered].sort()
}

const applyRangePicker = () => {
  if (!rangeStart.value || !rangeEnd.value) return
  const start = rangeStart.value
  const end = rangeEnd.value

  const s = start <= end ? start : end
  const e = start <= end ? end : start

  const inRange = props.rawData.availableDates.filter(d => d >= s && d <= e)
  selectedDates.value = [...inRange].sort()
}

const toggleDate = (date: string) => {
  if (selectedDates.value.includes(date)) {
    selectedDates.value = selectedDates.value.filter(d => d !== date)
  } else {
    selectedDates.value = [...selectedDates.value, date].sort()
  }
}

// Fechas ordenadas
const selectedDatesSorted = computed(() => {
  return [...selectedDates.value].sort()
})

// Indicador si Septiembre está seleccionado exactamente
const isSeptemberSelected = computed(() => {
  const septDates = props.rawData.availableDates.filter(d => d.startsWith('2026-09') || d.includes('-09-'))
  if (septDates.length === 0 || selectedDates.value.length !== septDates.length) return false
  return septDates.every(d => selectedDates.value.includes(d))
})

// Suma de visitas de un día
const getDayVisitsSum = (d: string): number => {
  return props.rawData.rows.reduce((acc, r) => {
    return acc + (r.metricsByDate[d]?.realizadas || 0)
  }, 0)
}

// Total de visitas del rango seleccionado
const totalVisitsSelected = computed(() => {
  return selectedDates.value.reduce((acc, d) => {
    return acc + getDayVisitsSum(d)
  }, 0)
})

const handleConfirm = () => {
  if (selectedDates.value.length === 0) return
  emit('confirm', selectedDatesSorted.value)
}

onMounted(() => {
  // Inicializar con septiembre si existe, sino todo
  selectSeptemberMonth()
})
</script>
