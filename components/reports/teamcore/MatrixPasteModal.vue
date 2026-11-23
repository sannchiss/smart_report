<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-sm animate-fade-in">
    <div
      class="w-full max-w-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
    >
      <!-- Cabecera del Modal -->
      <div class="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <ClipboardPaste class="w-4 h-4" />
          </div>
          <div>
            <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Pegar Columna desde Excel</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold">
                Búsqueda Inteligente por Nombre
              </span>
            </h3>
            <p class="text-[11px] text-zinc-500">
              Copia nombres y visitas desde Excel para asignación automática independientemente del orden de filas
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

      <!-- Cuerpo del Asistente -->
      <div class="p-5 space-y-4 overflow-y-auto">
        <!-- Tarjeta de Instrucción / Requisito Recomendado -->
        <div class="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-900 dark:text-blue-200 text-xs flex items-start gap-2.5">
          <Info class="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <div class="space-y-1">
            <span class="font-bold block text-blue-900 dark:text-blue-100">
              💡 Requisito para Asignación Exacta (Independiente del Orden de Filas)
            </span>
            <p class="text-[11px] text-blue-800/90 dark:text-blue-300/90 leading-relaxed">
              Selecciona en tu Excel <strong>ambas columnas</strong>: la columna de <strong>Nombre del Colaborador</strong> y la de <strong>Visitas</strong> (ej: Columnas A y B), cópialas con <kbd class="px-1.5 py-0.5 rounded bg-blue-200/80 dark:bg-blue-800/80 font-mono text-[10px] font-bold">Ctrl+C</kbd> y pégalas aquí. El sistema buscará a cada persona por su nombre y le asignará su valor exacto, sin importar en qué posición vengan en tu Excel.
            </p>
          </div>
        </div>

        <!-- 1. Área de Texto para Pegar -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <span>Área de Pegado (Haz clic dentro y presiona Ctrl + V)</span>
            </label>
            <button
              type="button"
              @click="handlePasteFromClipboard"
              class="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg border border-blue-200 dark:border-blue-800 transition-all cursor-pointer"
            >
              <Clipboard class="w-3 h-3" />
              <span>Pegar desde Portapapeles</span>
            </button>
          </div>

          <textarea
            v-model="rawClipboardText"
            rows="5"
            placeholder="Pega aquí tus datos copiados desde Excel (Ctrl + V)...&#10;&#10;Ejemplo recomendado (Nombre y Visitas):&#10;ALAN FERNANDEZ    0&#10;Abigail Iturrieta    1&#10;Antonio Vega    3"
            class="w-full p-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all resize-none scrollbar-thin"
            @input="onTextInput"
          ></textarea>
        </div>

        <!-- 2. Tarjetas de Detección en Vivo -->
        <div v-if="parsedResult.rowCount > 0" class="space-y-2 animate-fade-in">
          <!-- A. Modo Nombre + Visitas (Ideal) -->
          <div
            v-if="parsedResult.detectedType === 'name_value'"
            class="p-3.5 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200 space-y-2"
          >
            <div class="flex items-center justify-between flex-wrap gap-2 text-xs">
              <div class="flex items-center gap-2">
                <CheckCircle2 class="w-4 h-4 text-emerald-500" />
                <span class="font-bold text-emerald-900 dark:text-emerald-100">
                  Asignación Inteligente por Nombre Activa
                </span>
                <span class="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                  ({{ parsedResult.matchedCount }} de {{ rows.length }} colaboradores emparejados)
                </span>
              </div>
              <span class="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 font-bold">
                Nombre + Visitas Detectados
              </span>
            </div>
            <p class="text-[11px] text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed">
              Cada colaborador se busca por nombre en los datos pegados y recibe su valor correspondiente, sin importar el orden o posición de filas en Excel.
            </p>
          </div>

          <!-- B. Modo Solo Números (Alerta informativa) -->
          <div
            v-else
            class="p-3.5 rounded-xl border bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200 space-y-2"
          >
            <div class="flex items-center justify-between flex-wrap gap-2 text-xs">
              <div class="flex items-center gap-2">
                <AlertTriangle class="w-4 h-4 text-amber-500" />
                <span class="font-bold text-amber-900 dark:text-amber-100">
                  Atención: Pegaste solo una columna de números (sin nombres)
                </span>
              </div>
              <span class="px-2 py-0.5 rounded-md text-[10px] font-mono bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/30 font-bold">
                Asignación por Orden de Fila
              </span>
            </div>
            <p class="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              Los valores se asignarán secuencialmente en el orden actual de filas de la tabla. Si el orden de tu Excel difiere del orden de la matriz (ej: Alan primero en lugar de Abigail), los valores no corresponderán a la persona correcta.<br/>
              👉 <strong>Para corregirlo:</strong> Selecciona en Excel ambas columnas <em>(Nombre y Visitas)</em> y pégalas aquí.
            </p>
          </div>

          <div v-if="parsedResult.headerDetected" class="text-[11px] text-zinc-500 flex items-center gap-1.5 px-1">
            <Info class="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span>Cabecera detectada en la primera fila: <strong class="text-zinc-700 dark:text-zinc-300 font-mono">{{ parsedResult.headerDetected }}</strong></span>
          </div>
        </div>

        <!-- 3. Destino de los Datos (Nueva Columna vs Columna Existente) -->
        <div v-if="parsedResult.rowCount > 0" class="space-y-3 pt-1">
          <label class="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            ¿Dónde deseas aplicar estos datos?
          </label>

          <div class="grid grid-cols-2 gap-2.5">
            <label
              class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all text-xs"
              :class="[
                destinationMode === 'new_column'
                  ? 'bg-blue-500/10 border-blue-500/50 text-blue-900 dark:text-blue-100 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
              ]"
            >
              <input
                v-model="destinationMode"
                type="radio"
                value="new_column"
                class="mt-0.5 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span class="font-bold block">Crear Nueva Columna</span>
                <span class="text-[10px] text-zinc-400">Inserta un nuevo día en la matriz con estos valores</span>
              </div>
            </label>

            <label
              class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all text-xs"
              :class="[
                destinationMode === 'existing_column'
                  ? 'bg-blue-500/10 border-blue-500/50 text-blue-900 dark:text-blue-100 shadow-sm'
                  : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
              ]"
            >
              <input
                v-model="destinationMode"
                type="radio"
                value="existing_column"
                class="mt-0.5 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span class="font-bold block">Reemplazar Columna Existente</span>
                <span class="text-[10px] text-zinc-400">Actualiza los datos de una fecha ya existente</span>
              </div>
            </label>
          </div>

          <!-- Campos según Destino: Nueva Columna -->
          <div v-if="destinationMode === 'new_column'" class="space-y-3 p-3.5 rounded-xl bg-blue-50/30 dark:bg-blue-950/20 border border-blue-200/40 dark:border-blue-900/40 animate-fade-in">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span>Fecha o Día (ej: 31/9)</span>
                  <span v-if="parsedNewColDate.isValid" class="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                    ISO: {{ parsedNewColDate.isoDate }}
                  </span>
                </label>
                <div class="relative flex items-center">
                  <input
                    v-model="newColumnDateRaw"
                    type="text"
                    placeholder="Ej: 31/9 o 31-09-2026"
                    class="w-full pl-2.5 pr-8 py-1.5 text-xs bg-white dark:bg-zinc-900 border rounded-lg text-zinc-800 dark:text-zinc-200 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    :class="parsedNewColDate.isValid ? 'border-zinc-200 dark:border-zinc-700' : 'border-rose-400'"
                    @input="onNewColumnDateRawInput"
                  />
                  <div class="absolute right-1.5 flex items-center">
                    <label class="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-blue-500 cursor-pointer" title="Seleccionar fecha en calendario">
                      <Calendar class="w-3.5 h-3.5" />
                      <input
                        type="date"
                        class="sr-only"
                        tabindex="-1"
                        @change="onNativeDatePicked($event)"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div class="space-y-1">
                <label class="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  Nombre de la Columna
                </label>
                <input
                  v-model="newColumnLabel"
                  type="text"
                  placeholder="Ej: 31-09-2026"
                  class="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-800 dark:text-zinc-200 font-mono font-bold"
                />
              </div>
            </div>

            <!-- Aviso si la fecha es fin de mes no estándar (ej: 31 de septiembre) -->
            <div
              v-if="parsedNewColDate.isCalendarOverflow"
              class="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2"
            >
              <span>{{ parsedNewColDate.overflowNotice }}</span>
              <button
                v-if="parsedNewColDate.suggestedAlternative"
                type="button"
                @click="newColumnDateRaw = parsedNewColDate.suggestedAlternative; newColumnLabel = parsedNewColDate.suggestedAlternative"
                class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-200 font-bold hover:bg-amber-500/30 cursor-pointer shrink-0"
              >
                Ajustar a {{ parsedNewColDate.suggestedAlternative }}
              </button>
            </div>
          </div>

          <!-- Campos según Destino: Columna Existente -->
          <div v-else class="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-1 animate-fade-in">
            <label class="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
              Seleccionar Columna a Actualizar
            </label>
            <select
              v-model="selectedExistingColIndex"
              class="w-full px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-800 dark:text-zinc-200 font-mono"
            >
              <option
                v-for="(dateStr, idx) in existingDatesFormatted"
                :key="idx"
                :value="idx"
              >
                Columna {{ idx + 1 }}: {{ dateStr }}
              </option>
            </select>
          </div>
        </div>

        <!-- 4. Previsualización de Asignación de Valores -->
        <div v-if="parsedResult.rowCount > 0" class="space-y-2 pt-1">
          <div class="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            <span>Previsualización de Asignación por Colaborador</span>
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-mono text-zinc-400">
                Mostrando {{ previewRows.length }} de {{ rows.length }}
              </span>
              <button
                type="button"
                @click="showAllPreview = !showAllPreview"
                class="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {{ showAllPreview ? 'Ver primeros 15' : 'Ver todos' }}
              </button>
            </div>
          </div>

          <div class="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-56 overflow-y-auto scrollbar-thin">
            <table class="w-full text-xs border-collapse">
              <thead class="bg-zinc-100 dark:bg-zinc-800 text-[10px] text-zinc-500 font-bold sticky top-0 z-10 shadow-sm">
                <tr>
                  <th class="py-1.5 px-2.5 text-left w-8">#</th>
                  <th class="py-1.5 px-3 text-left">Colaborador en Matriz</th>
                  <th class="py-1.5 px-3 text-left">Origen en Excel</th>
                  <th class="py-1.5 px-3 text-center w-24">Valor</th>
                  <th class="py-1.5 px-3 text-center w-40">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-[11px]">
                <tr
                  v-for="(item, idx) in previewRows"
                  :key="idx"
                  class="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors"
                >
                  <td class="py-1 px-2.5 text-zinc-400 text-[10px]">{{ idx + 1 }}</td>
                  <td class="py-1 px-3 font-sans font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-[180px]" :title="item.collabName">
                    {{ item.collabName }}
                  </td>
                  <td class="py-1 px-3 font-sans text-xs truncate max-w-[180px]">
                    <span v-if="item.sourceName" class="text-zinc-700 dark:text-zinc-300 font-medium font-sans" :title="item.sourceName">
                      {{ item.sourceName }}
                    </span>
                    <span v-else-if="parsedResult.detectedType === 'name_value'" class="text-zinc-400 italic text-[10px]">
                      (No vino en Excel)
                    </span>
                    <span v-else class="text-zinc-400 text-[10px]">
                      Fila {{ idx + 1 }}
                    </span>
                  </td>
                  <td class="py-1 px-3 text-center font-bold font-mono" :class="item.value > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400'">
                    {{ item.value }}
                  </td>
                  <td class="py-1 px-3 text-center">
                    <span
                      v-if="item.matched"
                      class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                    >
                      ✓ Coincide por Nombre
                    </span>
                    <span
                      v-else-if="parsedResult.detectedType === 'name_value'"
                      class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                    >
                      No vino (Asigna 0)
                    </span>
                    <span
                      v-else
                      class="px-1.5 py-0.5 rounded text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                    >
                      Por orden de fila
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Nombres en Excel que no se encontraron en la matriz -->
          <div
            v-if="parsedResult.unmatchedExcelNames && parsedResult.unmatchedExcelNames.length > 0"
            class="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center justify-between"
          >
            <span>
              ℹ️ <strong>{{ parsedResult.unmatchedExcelNames.length }} nombres en Excel</strong> no están en la lista actual de la matriz (no serán asignados).
            </span>
            <span class="text-[10px] font-mono text-zinc-500 truncate max-w-[220px]" :title="parsedResult.unmatchedExcelNames.join(', ')">
              {{ parsedResult.unmatchedExcelNames.slice(0, 3).join(', ') }}{{ parsedResult.unmatchedExcelNames.length > 3 ? '...' : '' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Pie del Modal -->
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
          :disabled="!canApply"
          @click="handleApply"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 rounded-xl transition-all shadow-md hover:shadow-glow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Sparkles class="w-3.5 h-3.5" />
          <span>{{ destinationMode === 'new_column' ? 'Crear Columna y Aplicar Datos' : 'Actualizar Columna' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  ClipboardPaste,
  Clipboard,
  X,
  Sparkles,
  Info,
  Calendar,
  CheckCircle2,
  AlertTriangle
} from 'lucide-vue-next'
import type { TeamCoreTransformedRow } from '~/composables/useTeamCoreProcessor'
import {
  parseExcelClipboardText,
  type ClipboardParseResult,
  normalizeDateInput,
  type NormalizedDateResult
} from '~/composables/useTeamCoreMatrixEditor'

const props = defineProps<{
  rows: TeamCoreTransformedRow[]
  existingDatesFormatted: string[]
  existingDatesRaw: string[]
  defaultTargetColIndex?: number
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'apply-paste', payload: {
    destination: 'new_column' | 'existing_column'
    targetColIndex?: number
    newColumn?: {
      date: string
      label: string
      position: 'chronological' | 'end'
    }
    valuesByIndex: number[]
    valuesByCollab: Record<string, number>
    useCollabMatch: boolean
  }): void
}>()

const rawClipboardText = ref('')
const destinationMode = ref<'new_column' | 'existing_column'>(
  props.defaultTargetColIndex !== undefined ? 'existing_column' : 'new_column'
)
const selectedExistingColIndex = ref(props.defaultTargetColIndex ?? 0)
const showAllPreview = ref(false)

// Helper para fecha sugerida
const formatIsoToDmy = (iso: string): string => {
  const parts = iso.split('-')
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`
  return iso
}

const getSuggestedDateDmy = (): string => {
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

const newColumnDateRaw = ref(getSuggestedDateDmy())

const parsedNewColDate = computed<NormalizedDateResult>(() => {
  return normalizeDateInput(newColumnDateRaw.value || newColumnLabel.value, 1, props.existingDatesRaw)
})

const newColumnLabel = ref(parsedNewColDate.value.formattedDate)

const onNewColumnDateRawInput = () => {
  if (parsedNewColDate.value.isValid) {
    newColumnLabel.value = parsedNewColDate.value.formattedDate
  }
}

const onNativeDatePicked = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target?.value) {
    newColumnDateRaw.value = formatIsoToDmy(target.value)
    newColumnLabel.value = formatIsoToDmy(target.value)
  }
}

// Analizador reactivo del portapapeles
const parsedResult = ref<ClipboardParseResult>({
  detectedType: 'single_column',
  rowCount: 0,
  columnCount: 0,
  valuesByIndex: [],
  valuesByCollab: {},
  matrix2D: [],
  matchedCount: 0,
  unmatchedCollabs: [],
  unmatchedExcelNames: [],
  preview: []
})

const onTextInput = () => {
  parsedResult.value = parseExcelClipboardText(rawClipboardText.value, props.rows)

  // Si se detectó una cabecera con fecha en el portapapeles, proponerla
  if (parsedResult.value.headerDetected) {
    newColumnLabel.value = parsedResult.value.headerDetected
    newColumnDateRaw.value = parsedResult.value.headerDetected
  }
}

// Botón para leer directamente desde el portapapeles
const handlePasteFromClipboard = async () => {
  try {
    if (navigator?.clipboard?.readText) {
      const text = await navigator.clipboard.readText()
      if (text) {
        rawClipboardText.value = text
        onTextInput()
      }
    }
  } catch (err) {
    console.warn('No se pudo acceder automáticamente al portapapeles. Usa Ctrl+V.', err)
  }
}

const previewRows = computed(() => {
  if (showAllPreview.value) {
    return parsedResult.value.preview
  }
  return parsedResult.value.preview.slice(0, 15)
})

const canApply = computed(() => {
  if (parsedResult.value.rowCount === 0) return false
  if (destinationMode.value === 'new_column') {
    return parsedNewColDate.value.isValid && !!newColumnLabel.value.trim()
  }
  return selectedExistingColIndex.value >= 0
})

const handleApply = () => {
  if (!canApply.value) return

  emit('apply-paste', {
    destination: destinationMode.value,
    targetColIndex: selectedExistingColIndex.value,
    newColumn: destinationMode.value === 'new_column' ? {
      date: parsedNewColDate.value.isoDate,
      label: newColumnLabel.value.trim() || parsedNewColDate.value.formattedDate,
      position: 'chronological'
    } : undefined,
    valuesByIndex: parsedResult.value.valuesByIndex,
    valuesByCollab: parsedResult.value.valuesByCollab,
    useCollabMatch: parsedResult.value.detectedType === 'name_value' && Object.keys(parsedResult.value.valuesByCollab).length > 0
  })
}
</script>
