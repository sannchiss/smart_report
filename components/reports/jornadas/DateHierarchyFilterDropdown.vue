<template>
  <div class="relative inline-block text-left" ref="dropdownRef">
    <!-- Botón activador del Filtro de Fecha estilo Excel -->
    <button
      ref="triggerButtonRef"
      type="button"
      @click="toggleDropdown"
      class="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer shadow-sm select-none"
      :class="[
        isFilterActive
          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20 shadow-glow-sm'
          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
      ]"
      :title="tooltipText"
    >
      <Calendar class="w-3 h-3 text-emerald-500" />
      <span class="truncate max-w-[120px]">{{ buttonLabel }}</span>
      <span
        v-if="isFilterActive"
        class="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
      >
        {{ activeBadgeCount }}
      </span>
      <ChevronDown class="w-3 h-3 text-zinc-400 transition-transform" :class="isOpen ? 'rotate-180' : ''" />
    </button>

    <!-- Menú Desplegable Flotante idéntico al Filtro de Excel (Teleport a body para máxima prioridad visual por delante de cualquier contenedor) -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="floatingMenuRef"
        :style="floatingStyle"
        class="fixed w-88 max-w-[95vw] rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl z-[99999] overflow-hidden animate-scale-up ring-1 ring-black/10 dark:ring-white/10 select-none flex flex-col"
        style="max-height: min(560px, 88vh);"
      >
        <!-- Cabecera con Selector de Modo -->
        <div class="p-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 space-y-2 shrink-0">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Calendar class="w-3.5 h-3.5 text-emerald-500" />
              <span>Filtro de Fecha: {{ title }}</span>
            </span>
            <span v-if="isFilterActive" class="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-semibold">
              Filtrado
            </span>
          </div>

          <!-- Pestañas de Modo: Jerárquico vs Rango -->
          <div class="grid grid-cols-2 p-0.5 bg-zinc-200/60 dark:bg-zinc-800/60 rounded-lg text-[10px] font-semibold">
            <button
              type="button"
              @click="activeMode = 'tree'"
              class="py-1 rounded-md transition-all cursor-pointer"
              :class="activeMode === 'tree' ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'"
            >
              Árbol (Año/Mes/Día)
            </button>
            <button
              type="button"
              @click="activeMode = 'range'"
              class="py-1 rounded-md transition-all cursor-pointer"
              :class="activeMode === 'range' ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'"
            >
              Rango de Fechas
            </button>
          </div>

          <!-- Buscador estilo Excel Search (All) en modo árbol -->
          <div v-if="activeMode === 'tree'" class="space-y-1.5">
            <div class="relative">
              <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Buscar (Año, mes, día o DD-MM-YYYY)..."
                class="w-full pl-7 pr-2.5 py-1 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <!-- Botones de Acción Rápida: Expandir/Colapsar -->
            <div class="flex items-center justify-between text-[10px] text-zinc-500">
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  @click="expandAll"
                  class="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer font-medium"
                >
                  Expandir Todo
                </button>
                <span class="text-zinc-300 dark:text-zinc-700">•</span>
                <button
                  type="button"
                  @click="collapseAll"
                  class="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer font-medium"
                >
                  Colapsar Todo
                </button>
              </div>

              <div v-if="searchQuery.trim()" class="flex items-center gap-1">
                <button
                  type="button"
                  @click="selectSearchResults(true)"
                  class="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 font-semibold cursor-pointer"
                >
                  Marcar búsqueda
                </button>
                <span class="text-zinc-300 dark:text-zinc-700">•</span>
                <button
                  type="button"
                  @click="selectSearchResults(false)"
                  class="text-zinc-500 hover:text-rose-600 cursor-pointer"
                >
                  Desmarcar
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- MODO 1: ÁRBOL JERÁRQUICO (AÑO > MES > DÍA) ESTILO EXCEL -->
        <div v-if="activeMode === 'tree'" class="flex-1 flex flex-col min-h-0">
          <!-- Fila (Select All) -->
          <div class="px-3 py-1.5 border-b border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/40 dark:bg-zinc-900/40 flex items-center justify-between text-[11px] shrink-0">
            <label class="flex items-center gap-2 cursor-pointer font-semibold text-zinc-700 dark:text-zinc-300 select-none">
              <input
                type="checkbox"
                :checked="isSelectAllChecked"
                :indeterminate="isSelectAllIndeterminate"
                @change="toggleSelectAll"
                class="rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span>(Seleccionar Todo)</span>
            </label>
            <div class="flex items-center gap-1 text-[10px] text-zinc-400 font-mono">
              <span>{{ tempSelected.size }} / {{ uniqueDates.length }} fechas</span>
              <span class="px-1 py-0.2 bg-zinc-200/70 dark:bg-zinc-800/70 rounded text-zinc-600 dark:text-zinc-300 font-bold">
                {{ selectedRecordsCount }} reg.
              </span>
            </div>
          </div>

          <!-- Lista del Árbol con Scroll -->
          <div class="flex-1 overflow-y-auto p-2 space-y-1 text-xs select-none">
            <div v-for="yearNode in filteredTree" :key="yearNode.year" class="space-y-0.5">
              <!-- Nivel Año (ej. 2026, 2025, 2024...) -->
              <div class="flex items-center gap-1.5 p-1 rounded-md hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50">
                <button
                  type="button"
                  @click.stop="toggleYearExpand(yearNode.year)"
                  class="w-4 h-4 flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <Plus v-if="!isYearExpanded(yearNode.year)" class="w-3 h-3" />
                  <Minus v-else class="w-3 h-3" />
                </button>

                <label class="flex items-center gap-2 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    :checked="isYearChecked(yearNode)"
                    :indeterminate="isYearIndeterminate(yearNode)"
                    @change="toggleYear(yearNode)"
                    class="rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span class="font-bold text-zinc-800 dark:text-zinc-100 font-mono text-[11px]">{{ yearNode.year }}</span>
                  <span class="text-[10px] text-zinc-400 font-mono">({{ yearNode.totalCount }})</span>
                </label>
              </div>

              <!-- Nivel Meses (expandible) -->
              <div v-if="isYearExpanded(yearNode.year)" class="pl-6 space-y-0.5">
                <div v-for="monthNode in yearNode.months" :key="monthNode.month" class="space-y-0.5">
                  <div class="flex items-center gap-1.5 p-1 rounded-md hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50">
                    <button
                      type="button"
                      @click.stop="toggleMonthExpand(yearNode.year, monthNode.month)"
                      class="w-3.5 h-3.5 flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <Plus v-if="!isMonthExpanded(yearNode.year, monthNode.month)" class="w-2.5 h-2.5" />
                      <Minus v-else class="w-2.5 h-2.5" />
                    </button>

                    <label class="flex items-center gap-2 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        :checked="isMonthChecked(monthNode)"
                        :indeterminate="isMonthIndeterminate(monthNode)"
                        @change="toggleMonth(monthNode)"
                        class="rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span class="capitalize text-zinc-700 dark:text-zinc-300 text-[11px] font-medium">{{ monthNode.monthName }}</span>
                      <span class="text-[10px] text-zinc-400 font-mono">({{ monthNode.totalCount }})</span>
                    </label>
                  </div>

                  <!-- Nivel Días (expandible en cuadrícula de 3 columnas) -->
                  <div v-if="isMonthExpanded(yearNode.year, monthNode.month)" class="pl-6 grid grid-cols-3 gap-1 py-1">
                    <label
                      v-for="dayNode in monthNode.days"
                      :key="dayNode.fullDate"
                      class="flex items-center gap-1.5 p-1 rounded hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        :checked="tempSelected.has(dayNode.fullDate)"
                        @change="toggleDay(dayNode.fullDate)"
                        class="rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span class="text-[10px] font-mono text-zinc-800 dark:text-zinc-200 font-semibold">{{ dayNode.day }}</span>
                      <span class="text-[9px] text-zinc-400 font-mono">({{ dayNode.count }})</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="filteredTree.length === 0" class="py-8 text-center text-zinc-400 text-xs">
              No se encontraron fechas coincidentes.
            </div>
          </div>
        </div>

        <!-- MODO 2: RANGO DE FECHAS (DESDE - HASTA) -->
        <div v-else class="p-3 space-y-3 flex-1 overflow-y-auto">
          <div class="space-y-2">
            <div>
              <label class="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Desde Fecha:</label>
              <input
                v-model="rangeFrom"
                type="date"
                class="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
            </div>
            <div>
              <label class="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">Hasta Fecha:</label>
              <input
                v-model="rangeTo"
                type="date"
                class="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>

          <!-- Presets Dinámicos de Rango -->
          <div class="space-y-1.5 pt-1">
            <span class="text-[10px] font-semibold text-zinc-400 block">Presets Rápidos:</span>
            <div class="flex flex-wrap gap-1">
              <button
                type="button"
                @click="setRangePreset('currentMonth')"
                class="px-2 py-0.5 text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-200 cursor-pointer"
              >
                Este Mes
              </button>
              <button
                type="button"
                @click="setRangePreset('lastMonth')"
                class="px-2 py-0.5 text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-200 cursor-pointer"
              >
                Mes Anterior
              </button>
              <button
                v-for="yr in availableYearsList.slice(0, 5)"
                :key="yr"
                type="button"
                @click="selectYearQuick(yr)"
                class="px-2 py-0.5 text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-200 cursor-pointer"
              >
                Año {{ yr }}
              </button>
            </div>

            <div class="flex items-center justify-end pt-2">
              <button
                type="button"
                @click="applyDateRange"
                class="px-3 py-1 text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg hover:bg-emerald-200 cursor-pointer"
              >
                Seleccionar Rango
              </button>
            </div>
          </div>
        </div>

        <!-- Footer con Botones de Acción estilo Excel (OK / Cancel / Limpiar Filtro) -->
        <div class="p-2.5 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-950/60 flex items-center justify-between text-xs shrink-0">
          <button
            type="button"
            @click="clearFilter"
            class="text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 font-medium text-[11px] cursor-pointer"
          >
            Limpiar Filtro
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="cancel"
              class="px-3 py-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              @click="apply"
              class="px-4 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 rounded-lg shadow-sm cursor-pointer transition-all"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { Calendar, ChevronDown, Search, Plus, Minus } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    title: string
    dates: string[] // Lista completa de fechas en formato DD-MM-YYYY
    modelValue: string[] // Fechas seleccionadas (DD-MM-YYYY)
  }>(),
  {
    modelValue: () => []
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
  (e: 'change', value: string[]): void
}>()

const isOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)
const triggerButtonRef = ref<HTMLButtonElement | null>(null)
const floatingMenuRef = ref<HTMLElement | null>(null)
const floatingStyle = ref<Record<string, string>>({
  position: 'fixed',
  top: '0px',
  left: '0px',
  zIndex: '99999'
})

const updatePosition = () => {
  if (!triggerButtonRef.value) return
  const rect = triggerButtonRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  const menuWidth = 352 // w-88 (22rem)
  const menuHeight = floatingMenuRef.value?.offsetHeight || 440

  let top: number
  if (spaceBelow < 380 && spaceAbove > spaceBelow) {
    top = Math.max(10, rect.top - menuHeight - 6)
  } else {
    top = Math.min(window.innerHeight - menuHeight - 10, rect.bottom + 6)
    if (top < 10) top = rect.bottom + 6
  }

  let left = rect.left
  if (left + menuWidth > window.innerWidth - 12) {
    left = Math.max(12, window.innerWidth - menuWidth - 12)
  }
  if (left < 12) left = 12

  floatingStyle.value = {
    position: 'fixed',
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
    zIndex: '99999'
  }
}

const activeMode = ref<'tree' | 'range'>('tree')
const searchQuery = ref('')
const rangeFrom = ref('')
const rangeTo = ref('')

// Set reactivo temporal para la selección
const tempSelected = ref<Set<string>>(new Set())

// Meses en español
const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
]

// Lista limpia de fechas únicas ordenadas
const uniqueDates = computed(() => {
  const set = new Set<string>()
  props.dates.forEach(d => {
    if (d && /^\d{2}-\d{2}-\d{4}$/.test(d)) {
      set.add(d)
    }
  })
  return Array.from(set).sort((a, b) => {
    const [d1, m1, y1] = a.split('-').map(Number)
    const [d2, m2, y2] = b.split('-').map(Number)
    return new Date(y1, m1 - 1, d1).getTime() - new Date(y2, m2 - 1, d2).getTime()
  })
})

// Conteo de registros reales por fecha exacta
const dateCounts = computed(() => {
  const map = new Map<string, number>()
  props.dates.forEach(d => {
    if (d) map.set(d, (map.get(d) || 0) + 1)
  })
  return map
})

// Cantidad de registros seleccionados acumulados
const selectedRecordsCount = computed(() => {
  let count = 0
  tempSelected.value.forEach(d => {
    count += dateCounts.value.get(d) || 0
  })
  return count
})

interface DayNode {
  day: string
  fullDate: string
  count: number
}

interface MonthNode {
  month: number
  monthName: string
  totalCount: number
  days: DayNode[]
  dates: string[]
}

interface YearNode {
  year: number
  totalCount: number
  months: MonthNode[]
  dates: string[]
}

// Estructura de árbol completa: Año > Mes > Día
const fullTree = computed<YearNode[]>(() => {
  const yearMap = new Map<number, Map<number, DayNode[]>>()

  uniqueDates.value.forEach(fullDate => {
    const [dayStr, monthStr, yearStr] = fullDate.split('-')
    const day = dayStr
    const month = parseInt(monthStr, 10)
    const year = parseInt(yearStr, 10)
    const count = dateCounts.value.get(fullDate) || 0

    if (!yearMap.has(year)) yearMap.set(year, new Map())
    const mTree = yearMap.get(year)!
    if (!mTree.has(month)) mTree.set(month, [])
    mTree.get(month)!.push({ day, fullDate, count })
  })

  const years: YearNode[] = []
  // Años más recientes primero (ej. 2026, 2025, 2024...)
  const sortedYears = Array.from(yearMap.keys()).sort((a, b) => b - a)

  sortedYears.forEach(year => {
    const mTree = yearMap.get(year)!
    const months: MonthNode[] = []
    const sortedMonths = Array.from(mTree.keys()).sort((a, b) => a - b)
    const yearDates: string[] = []
    let yearTotal = 0

    sortedMonths.forEach(month => {
      const days = mTree.get(month)!.sort((a, b) => parseInt(a.day, 10) - parseInt(b.day, 10))
      const mDates = days.map(d => d.fullDate)
      const mCount = days.reduce((sum, d) => sum + d.count, 0)
      yearDates.push(...mDates)
      yearTotal += mCount

      months.push({
        month,
        monthName: MONTH_NAMES[month - 1] || `Mes ${month}`,
        totalCount: mCount,
        days,
        dates: mDates
      })
    })

    years.push({
      year,
      totalCount: yearTotal,
      months,
      dates: yearDates
    })
  })

  return years
})

// Lista de años disponibles
const availableYearsList = computed(() => {
  return fullTree.value.map(y => y.year)
})

// Árbol filtrado por texto de búsqueda
const filteredTree = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return fullTree.value

  return fullTree.value
    .map(yNode => {
      const yearMatches = String(yNode.year).includes(q)
      const matchingMonths = yNode.months
        .map(mNode => {
          const monthMatches = mNode.monthName.toLowerCase().includes(q)
          const matchingDays = mNode.days.filter(
            d => d.day.includes(q) || d.fullDate.includes(q) || monthMatches || yearMatches
          )
          if (matchingDays.length > 0 || monthMatches || yearMatches) {
            return {
              ...mNode,
              days: matchingDays.length > 0 ? matchingDays : mNode.days
            }
          }
          return null
        })
        .filter(Boolean) as MonthNode[]

      if (matchingMonths.length > 0 || yearMatches) {
        return {
          ...yNode,
          months: matchingMonths.length > 0 ? matchingMonths : yNode.months
        }
      }
      return null
    })
    .filter(Boolean) as YearNode[]
})

// Sincronizar selección inicial desde modelValue
const syncFromModel = () => {
  if (props.modelValue && props.modelValue.length > 0) {
    if (props.modelValue.includes('__NONE__')) {
      tempSelected.value = new Set()
    } else {
      tempSelected.value = new Set(props.modelValue)
    }
  } else {
    // Si no hay filtro restrictivo, todas las fechas están seleccionadas por defecto
    tempSelected.value = new Set(uniqueDates.value)
  }
}

watch(
  () => props.modelValue,
  () => {
    syncFromModel()
  },
  { immediate: true }
)

watch(
  () => props.dates,
  () => {
    syncFromModel()
  }
)

const toggleDropdown = async () => {
  if (!isOpen.value) {
    syncFromModel()
    // Si no hay ningún año expandido, expandir el primer año (el más reciente)
    if (expandedYears.value.size === 0 && fullTree.value.length > 0) {
      const firstYear = fullTree.value[0]
      expandedYears.value.add(firstYear.year)
    }
    updatePosition()
    isOpen.value = true
    await nextTick()
    updatePosition()
  } else {
    isOpen.value = false
  }
}

// Estados de Checkbox (Tri-estado estilo Excel)
const isSelectAllChecked = computed(() => {
  return uniqueDates.value.length > 0 && uniqueDates.value.every(d => tempSelected.value.has(d))
})

const isSelectAllIndeterminate = computed(() => {
  const count = uniqueDates.value.filter(d => tempSelected.value.has(d)).length
  return count > 0 && count < uniqueDates.value.length
})

const toggleSelectAll = (e?: Event) => {
  if (isSelectAllChecked.value) {
    tempSelected.value = new Set()
  } else {
    tempSelected.value = new Set(uniqueDates.value)
  }
}

const isYearChecked = (node: YearNode) => {
  return node.dates.length > 0 && node.dates.every(d => tempSelected.value.has(d))
}

const isYearIndeterminate = (node: YearNode) => {
  const count = node.dates.filter(d => tempSelected.value.has(d)).length
  return count > 0 && count < node.dates.length
}

const toggleYear = (node: YearNode) => {
  const allChecked = isYearChecked(node)
  const nextSet = new Set(tempSelected.value)
  node.dates.forEach(d => {
    if (allChecked) nextSet.delete(d)
    else nextSet.add(d)
  })
  tempSelected.value = nextSet
}

const isMonthChecked = (node: MonthNode) => {
  return node.dates.length > 0 && node.dates.every(d => tempSelected.value.has(d))
}

const isMonthIndeterminate = (node: MonthNode) => {
  const count = node.dates.filter(d => tempSelected.value.has(d)).length
  return count > 0 && count < node.dates.length
}

const toggleMonth = (node: MonthNode) => {
  const allChecked = isMonthChecked(node)
  const nextSet = new Set(tempSelected.value)
  node.dates.forEach(d => {
    if (allChecked) nextSet.delete(d)
    else nextSet.add(d)
  })
  tempSelected.value = nextSet
}

const toggleDay = (fullDate: string) => {
  const nextSet = new Set(tempSelected.value)
  if (nextSet.has(fullDate)) {
    nextSet.delete(fullDate)
  } else {
    nextSet.add(fullDate)
  }
  tempSelected.value = nextSet
}

// Control de Expansión
const expandedYears = ref<Set<number>>(new Set())
const expandedMonths = ref<Set<string>>(new Set())

const isYearExpanded = (year: number) => {
  if (searchQuery.value.trim()) return true
  return expandedYears.value.has(year)
}

const toggleYearExpand = (year: number) => {
  if (expandedYears.value.has(year)) {
    expandedYears.value.delete(year)
  } else {
    expandedYears.value.add(year)
  }
}

const isMonthExpanded = (year: number, month: number) => {
  if (searchQuery.value.trim()) return true
  return expandedMonths.value.has(`${year}-${month}`)
}

const toggleMonthExpand = (year: number, month: number) => {
  const key = `${year}-${month}`
  if (expandedMonths.value.has(key)) {
    expandedMonths.value.delete(key)
  } else {
    expandedMonths.value.add(key)
  }
}

const expandAll = () => {
  fullTree.value.forEach(y => {
    expandedYears.value.add(y.year)
    y.months.forEach(m => {
      expandedMonths.value.add(`${y.year}-${m.month}`)
    })
  })
}

const collapseAll = () => {
  expandedYears.value.clear()
  expandedMonths.value.clear()
}

const selectSearchResults = (select: boolean) => {
  const matchingDates: string[] = []
  filteredTree.value.forEach(y => {
    y.months.forEach(m => {
      m.days.forEach(d => {
        matchingDates.push(d.fullDate)
      })
    })
  })
  const nextSet = new Set(tempSelected.value)
  matchingDates.forEach(d => {
    if (select) nextSet.add(d)
    else nextSet.delete(d)
  })
  tempSelected.value = nextSet
}

// Rango de fechas
const applyDateRange = () => {
  if (!rangeFrom.value && !rangeTo.value) return

  const fromTime = rangeFrom.value ? new Date(rangeFrom.value).getTime() : -Infinity
  const toTime = rangeTo.value ? new Date(rangeTo.value + 'T23:59:59').getTime() : Infinity

  const matched = uniqueDates.value.filter(dateStr => {
    const [d, m, y] = dateStr.split('-').map(Number)
    const t = new Date(y, m - 1, d).getTime()
    return t >= fromTime && t <= toTime
  })

  tempSelected.value = new Set(matched)
}

const setRangePreset = (preset: 'currentMonth' | 'lastMonth') => {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  if (preset === 'currentMonth') {
    const first = new Date(currentYear, currentMonth, 1)
    const last = new Date(currentYear, currentMonth + 1, 0)
    rangeFrom.value = first.toISOString().slice(0, 10)
    rangeTo.value = last.toISOString().slice(0, 10)
  } else if (preset === 'lastMonth') {
    const first = new Date(currentYear, currentMonth - 1, 1)
    const last = new Date(currentYear, currentMonth, 0)
    rangeFrom.value = first.toISOString().slice(0, 10)
    rangeTo.value = last.toISOString().slice(0, 10)
  }

  applyDateRange()
}

const selectYearQuick = (year: number) => {
  rangeFrom.value = `${year}-01-01`
  rangeTo.value = `${year}-12-31`
  applyDateRange()
}

// Acciones finales
const apply = () => {
  const selectedArr = Array.from(tempSelected.value)
  // Si seleccionó todo, pasar arreglo vacío para indicar "sin filtro restrictivo"
  if (selectedArr.length === uniqueDates.value.length) {
    emit('update:modelValue', [])
    emit('change', [])
  } else if (selectedArr.length === 0) {
    // Si deseleccionó todo, pasar marcador especial para filtrar a 0 registros
    emit('update:modelValue', ['__NONE__'])
    emit('change', ['__NONE__'])
  } else {
    emit('update:modelValue', selectedArr)
    emit('change', selectedArr)
  }
  isOpen.value = false
}

const cancel = () => {
  syncFromModel()
  isOpen.value = false
}

const clearFilter = () => {
  tempSelected.value = new Set(uniqueDates.value)
  rangeFrom.value = ''
  rangeTo.value = ''
  searchQuery.value = ''
  emit('update:modelValue', [])
  emit('change', [])
  isOpen.value = false
}

// Estado del botón activador
const isFilterActive = computed(() => {
  if (!props.modelValue || props.modelValue.length === 0) return false
  if (props.modelValue.includes('__NONE__')) return true
  return props.modelValue.length < uniqueDates.value.length
})

const activeBadgeCount = computed(() => {
  if (props.modelValue.includes('__NONE__')) return 0
  return props.modelValue.length
})

const buttonLabel = computed(() => {
  if (!isFilterActive.value) return props.title
  if (props.modelValue.includes('__NONE__')) return `${props.title} (0)`
  if (props.modelValue.length === 1) return props.modelValue[0]
  return `${props.title} (${props.modelValue.length})`
})

const tooltipText = computed(() => {
  if (!isFilterActive.value) return `Filtrar por ${props.title}`
  if (props.modelValue.includes('__NONE__')) return `Filtro activo: 0 fechas seleccionadas`
  return `Filtro activo: ${props.modelValue.length} fechas seleccionadas (${selectedRecordsCount.value} registros)`
})

// Cerrar al hacer clic afuera (considerando el menú teleportado a body)
const handleOutsideClick = (event: MouseEvent) => {
  const target = event.target as Node
  const clickedTrigger = triggerButtonRef.value && triggerButtonRef.value.contains(target)
  const clickedMenu = floatingMenuRef.value && floatingMenuRef.value.contains(target)

  if (!clickedTrigger && !clickedMenu) {
    if (isOpen.value) {
      cancel()
    }
  }
}

const handleScrollOrResize = () => {
  if (isOpen.value) {
    updatePosition()
  }
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  window.addEventListener('scroll', handleScrollOrResize, true)
  window.addEventListener('resize', handleScrollOrResize)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
  window.removeEventListener('scroll', handleScrollOrResize, true)
  window.removeEventListener('resize', handleScrollOrResize)
})
</script>
