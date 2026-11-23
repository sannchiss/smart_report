<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-fade-in">
    <div
      class="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
    >
      <!-- Cabecera del Modal -->
      <div class="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-gradient-to-r from-emerald-500/10 via-blue-500/5 to-transparent">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Plus class="w-4 h-4" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Agregar Columna(s) de Visitas
            </h3>
            <p class="text-[11px] text-zinc-500">
              Crea nuevas columnas de días en la matriz para ingreso manual o pegado
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="emit('close')"
          class="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Pestañas de Modo: Día Individual vs Múltiples Días -->
      <div class="px-5 pt-4 pb-2 border-b border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-950/40">
        <div class="grid grid-cols-2 gap-1.5 p-1 bg-zinc-200/60 dark:bg-zinc-800/60 rounded-xl text-xs font-semibold">
          <button
            type="button"
            @click="mode = 'single'"
            class="py-1.5 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            :class="[
              mode === 'single'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
            ]"
          >
            <Calendar class="w-3.5 h-3.5 text-emerald-500" />
            <span>Un Solo Día</span>
          </button>

          <button
            type="button"
            @click="mode = 'multiple'"
            class="py-1.5 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            :class="[
              mode === 'multiple'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
            ]"
          >
            <CalendarDays class="w-3.5 h-3.5 text-blue-500" />
            <span>Rango de Días</span>
          </button>
        </div>
      </div>

      <!-- Cuerpo del Formulario con Scroll -->
      <div class="p-5 space-y-4 overflow-y-auto">
        <!-- ==================== MODO 1: UN SOLO DÍA ==================== -->
        <div v-if="mode === 'single'" class="space-y-4">
          <!-- Entrada Inteligente de Fecha / Día -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Calendar class="w-3.5 h-3.5 text-emerald-500" />
                <span>Fecha o Día a Registrar</span>
              </label>
              <span class="text-[10px] text-zinc-400 font-normal">
                Ej: <strong>31/9</strong>, <strong>31-09-2026</strong> o <strong>31</strong>
              </span>
            </div>

            <div class="relative flex items-center">
              <input
                v-model="rawDateInput"
                type="text"
                placeholder="Escribe ej: 31/9 o 31-09-2026"
                class="w-full pl-3 pr-10 py-2 text-xs bg-zinc-50 dark:bg-zinc-950 border rounded-xl text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 transition-all font-mono font-bold"
                :class="[
                  parsedDate.isCalendarOverflow
                    ? 'border-amber-400 focus:ring-amber-500/30'
                    : parsedDate.isValid
                      ? 'border-zinc-200 dark:border-zinc-800 focus:ring-emerald-500/30'
                      : 'border-rose-400 focus:ring-rose-500/30'
                ]"
                @input="onRawDateInput"
              />

              <!-- Selector auxiliar de calendario nativo -->
              <div class="absolute right-2 flex items-center">
                <label
                  class="p-1 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-emerald-500 transition-colors cursor-pointer"
                  title="Abrir calendario para seleccionar fecha"
                >
                  <Calendar class="w-4 h-4" />
                  <input
                    type="date"
                    class="sr-only"
                    tabindex="-1"
                    @change="onNativeDatePicked($event)"
                  />
                </label>
              </div>
            </div>

            <div class="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Escribe el día/fecha directamente o usa el icono de calendario.</span>
              <span v-if="parsedDate.isValid" class="text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                ISO: {{ parsedDate.isoDate }}
              </span>
            </div>
          </div>

          <!-- Tarjeta de Asistencia Inteligente: Fin de Mes / Calendario -->
          <div
            v-if="parsedDate.isCalendarOverflow"
            class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 space-y-2 animate-fade-in"
          >
            <div class="flex items-start gap-2.5 text-xs">
              <AlertTriangle class="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div class="space-y-1">
                <span class="font-bold block text-amber-800 dark:text-amber-300">
                  Aviso de Calendario: Septiembre finaliza el 30
                </span>
                <p class="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                  {{ parsedDate.overflowNotice }}
                </p>
              </div>
            </div>

            <div class="flex items-center flex-wrap gap-2 pt-1 border-t border-amber-500/20 text-xs">
              <span class="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Acción recomendada:</span>
              <button
                type="button"
                @click="applySuggestedAlternative"
                class="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-800 dark:text-amber-200 transition-colors cursor-pointer border border-amber-500/30"
              >
                Ajustar a {{ parsedDate.suggestedAlternative }}
              </button>
              <button
                type="button"
                @click="keepOverflowDate"
                class="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white/60 dark:bg-zinc-800 hover:bg-white text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer border border-zinc-200 dark:border-zinc-700"
              >
                Mantener 31-09 como Cierre
              </button>
            </div>
          </div>

          <!-- Aviso de Fecha ya Existente -->
          <div
            v-if="isDateAlreadyPresent"
            class="p-2.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/50 text-[11px] text-blue-700 dark:text-blue-300 flex items-center gap-2"
          >
            <Info class="w-3.5 h-3.5 shrink-0" />
            <span>Esta fecha ya está presente en la matriz actual. Se agregará como columna complementaria.</span>
          </div>

          <!-- Nombre / Etiqueta de la Columna -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Nombre o Etiqueta Visible en la Cabecera
              </label>
              <span class="text-[10px] text-zinc-400 font-normal">Se sincroniza automáticamente</span>
            </div>
            <input
              v-model="singleLabel"
              type="text"
              placeholder="Ej: 31-09-2026"
              class="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all font-mono font-bold"
              @input="onLabelInput"
            />
          </div>
        </div>

        <!-- ==================== MODO 2: RANGO DE DÍAS ==================== -->
        <div v-else class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Desde (Fecha Inicio)
              </label>
              <input
                v-model="rangeStart"
                type="date"
                class="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all font-mono"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Hasta (Fecha Fin)
              </label>
              <input
                v-model="rangeEnd"
                type="date"
                class="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all font-mono"
              />
            </div>
          </div>

          <div v-if="generatedRangeDates.length > 0" class="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/50">
            <span class="text-[11px] font-semibold text-blue-700 dark:text-blue-300 block mb-1">
              Se agregarán {{ generatedRangeDates.length }} columnas consecutivas:
            </span>
            <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              <span
                v-for="d in generatedRangeDates"
                :key="d"
                class="px-2 py-0.5 rounded bg-white dark:bg-zinc-800 border border-blue-200 dark:border-blue-700 text-[10px] font-mono font-bold text-zinc-700 dark:text-zinc-200"
              >
                {{ formatIsoToDmy(d) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Posición de Inserción -->
        <div class="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Ubicación en la Tabla
          </label>
          <div class="grid grid-cols-2 gap-2">
            <label
              class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-all text-xs"
              :class="[
                position === 'chronological'
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
              ]"
            >
              <input
                v-model="position"
                type="radio"
                value="chronological"
                class="text-emerald-600 focus:ring-emerald-500"
              />
              <span>Orden Cronológico</span>
            </label>

            <label
              class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-all text-xs"
              :class="[
                position === 'end'
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
              ]"
            >
              <input
                v-model="position"
                type="radio"
                value="end"
                class="text-emerald-600 focus:ring-emerald-500"
              />
              <span>Al Final de la Tabla</span>
            </label>
          </div>
          <p class="text-[11px] text-zinc-400">
            Con "Orden Cronológico", el día 31/9 se insertará exactamente después del 30/09 y antes de octubre.
          </p>
        </div>

        <!-- Valor Inicial para Celdas -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Valor Inicial para los {{ totalCollabs }} Colaboradores
          </label>
          <div class="flex items-center gap-3">
            <input
              v-model.number="initialValue"
              type="number"
              min="0"
              class="w-24 px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 font-mono font-bold text-center focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <span class="text-[11px] text-zinc-400">
              (Podrás editar cada celda manualmente o pegar columnas desde Excel en cualquier momento)
            </span>
          </div>
        </div>
      </div>

      <!-- Pie del Modal con Botones -->
      <div class="px-5 py-3.5 bg-zinc-50 dark:bg-zinc-950/80 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
        <button
          type="button"
          @click="emit('close')"
          class="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer"
        >
          Cancelar
        </button>

        <button
          type="button"
          :disabled="!canSubmit"
          @click="handleSubmit"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 rounded-xl transition-all shadow-md hover:shadow-glow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>{{ mode === 'single' ? 'Agregar Columna' : `Agregar ${generatedRangeDates.length} Columnas` }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Plus,
  X,
  Calendar,
  CalendarDays,
  AlertTriangle,
  Info
} from 'lucide-vue-next'
import { normalizeDateInput, type NormalizedDateResult } from '~/composables/useTeamCoreMatrixEditor'

const props = defineProps<{
  totalCollabs: number
  existingDatesRaw: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'add-columns', payload: {
    columns: Array<{ date: string; label: string }>
    position: 'chronological' | 'end'
    initialValue: number
  }): void
}>()

const mode = ref<'single' | 'multiple'>('single')
const position = ref<'chronological' | 'end'>('chronological')
const initialValue = ref(0)

// Helper para fecha de hoy o siguiente al rango existente
const getSuggestedDate = (): string => {
  if (props.existingDatesRaw.length > 0) {
    const sorted = [...props.existingDatesRaw].sort()
    const lastIso = sorted[sorted.length - 1]
    const parts = lastIso.split('-').map(Number)
    if (parts.length === 3) {
      const [y, m, d] = parts
      const nextDate = new Date(y, m - 1, d + 1)
      return `${String(nextDate.getDate()).padStart(2, '0')}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${nextDate.getFullYear()}`
    }
  }
  const today = new Date()
  return `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`
}

const formatIsoToDmy = (iso: string): string => {
  const parts = iso.split('-')
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`
  return iso
}

// Entrada libre de fecha para el usuario
const rawDateInput = ref(getSuggestedDate())

// Análisis en tiempo real de la fecha
const parsedDate = computed<NormalizedDateResult>(() => {
  return normalizeDateInput(rawDateInput.value, 1, props.existingDatesRaw)
})

// Etiqueta visible
const singleLabel = ref(parsedDate.value.formattedDate)
const userEditedLabel = ref(false)

const onRawDateInput = () => {
  if (!userEditedLabel.value && parsedDate.value.isValid) {
    singleLabel.value = parsedDate.value.formattedDate
  }
}

const onLabelInput = () => {
  userEditedLabel.value = true
}

const onNativeDatePicked = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target?.value) {
    rawDateInput.value = formatIsoToDmy(target.value)
    if (!userEditedLabel.value) {
      singleLabel.value = formatIsoToDmy(target.value)
    }
  }
}

const applySuggestedAlternative = () => {
  if (parsedDate.value.suggestedAlternative) {
    rawDateInput.value = parsedDate.value.suggestedAlternative
    singleLabel.value = parsedDate.value.suggestedAlternative
    userEditedLabel.value = false
  }
}

const keepOverflowDate = () => {
  singleLabel.value = parsedDate.value.formattedDate
}

const isDateAlreadyPresent = computed(() => {
  if (!parsedDate.value.isValid) return false
  return props.existingDatesRaw.includes(parsedDate.value.isoDate)
})

// Rango de fechas (modo múltiple)
const rangeStart = ref('')
const rangeEnd = ref('')

if (props.existingDatesRaw.length > 0) {
  const sorted = [...props.existingDatesRaw].sort()
  rangeStart.value = sorted[sorted.length - 1]
  rangeEnd.value = sorted[sorted.length - 1]
} else {
  const today = new Date()
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  rangeStart.value = todayIso
  rangeEnd.value = todayIso
}

const generatedRangeDates = computed(() => {
  if (!rangeStart.value || !rangeEnd.value) return []
  if (rangeStart.value > rangeEnd.value) return []

  const result: string[] = []
  const [sy, sm, sd] = rangeStart.value.split('-').map(Number)
  const [ey, em, ed] = rangeEnd.value.split('-').map(Number)

  const current = new Date(sy, sm - 1, sd)
  const end = new Date(ey, em - 1, ed)

  while (current <= end && result.length < 31) {
    const y = current.getFullYear()
    const m = String(current.getMonth() + 1).padStart(2, '0')
    const d = String(current.getDate()).padStart(2, '0')
    result.push(`${y}-${m}-${d}`)
    current.setDate(current.getDate() + 1)
  }

  return result
})

const canSubmit = computed(() => {
  if (mode.value === 'single') {
    return parsedDate.value.isValid && !!singleLabel.value.trim()
  }
  return generatedRangeDates.value.length > 0
})

const handleSubmit = () => {
  if (!canSubmit.value) return

  if (mode.value === 'single') {
    emit('add-columns', {
      columns: [
        {
          date: parsedDate.value.isoDate,
          label: singleLabel.value.trim() || parsedDate.value.formattedDate
        }
      ],
      position: position.value,
      initialValue: Math.max(0, Number(initialValue.value) || 0)
    })
  } else {
    emit('add-columns', {
      columns: generatedRangeDates.value.map(iso => ({
        date: iso,
        label: formatIsoToDmy(iso)
      })),
      position: position.value,
      initialValue: Math.max(0, Number(initialValue.value) || 0)
    })
  }
}
</script>
