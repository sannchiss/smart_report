<template>
  <div class="relative inline-block" ref="dropdownRef">
    <!-- Botón Disparador del Filtro de Columnas de Fecha -->
    <button
      ref="triggerButtonRef"
      type="button"
      @click="toggleDropdown"
      class="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all cursor-pointer shadow-sm select-none"
      :class="[
        isFiltered
          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
          : 'bg-white dark:bg-zinc-800/90 border-zinc-200 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300'
      ]"
      title="Filtrar columnas de fecha en tablas dinámicas"
    >
      <Calendar class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
      <span>Fechas Visibles:</span>
      <span
        class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold"
        :class="isFiltered ? 'bg-emerald-600 text-white' : 'bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'"
      >
        {{ selectedDates.length }} / {{ allDates.length }}
      </span>
      <ChevronDown
        class="w-3.5 h-3.5 text-zinc-400 transition-transform duration-200"
        :class="{ 'rotate-180': isOpen }"
      />
    </button>

    <!-- Menú Desplegable Flotante Teleportado al Body -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="floatingMenuRef"
        :style="floatingStyle"
        class="w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-xs animate-scale-up"
      >
        <!-- Cabecera del Dropdown -->
        <div class="p-3 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
          <div>
            <div class="flex items-center gap-2 font-bold text-zinc-800 dark:text-zinc-200">
              <Calendar class="w-4 h-4 text-emerald-600" />
              <span>Columnas de Fecha (Días)</span>
            </div>
            <p class="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tilda o destilda las fechas a incluir en las tablas y en la exportación
            </p>
          </div>
          <button
            type="button"
            @click="close"
            class="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Barra de Búsqueda -->
        <div class="p-2 border-b border-zinc-100 dark:border-zinc-800/80 shrink-0">
          <div class="relative">
            <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Buscar fecha o día..."
              class="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <!-- Presets Rápidos -->
        <div class="px-2.5 py-1.5 bg-zinc-50/50 dark:bg-zinc-950/30 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center gap-1.5 flex-wrap shrink-0">
          <button
            type="button"
            @click="selectAll"
            class="px-2 py-0.5 text-[10px] font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Todas
          </button>
          <button
            type="button"
            @click="selectWeekdays"
            class="px-2 py-0.5 text-[10px] font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Lun-Vie
          </button>
          <button
            type="button"
            @click="selectWeekend"
            class="px-2 py-0.5 text-[10px] font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Sáb-Dom
          </button>
          <button
            type="button"
            @click="invertSelection"
            class="px-2 py-0.5 text-[10px] font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Invertir
          </button>
          <button
            type="button"
            @click="selectWithoutHolidays"
            class="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-300 cursor-pointer border border-emerald-300 dark:border-emerald-700/60"
          >
            Sin Feriados (5 Días)
          </button>
        </div>

        <!-- Lista de Fechas con Checkboxes -->
        <div class="max-h-60 overflow-y-auto p-2 space-y-1">
          <!-- Casilla Maestra Seleccionar Todo -->
          <label
            class="flex items-center justify-between p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/60 cursor-pointer select-none border-b border-zinc-100 dark:border-zinc-800/40 pb-2 mb-1"
          >
            <div class="flex items-center gap-2">
              <input
                type="checkbox"
                :checked="isAllSelected"
                :indeterminate.prop="isIndeterminate"
                @change="toggleSelectAll"
                class="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <span class="font-bold text-zinc-800 dark:text-zinc-200 text-xs">(Seleccionar Todo)</span>
            </div>
            <span class="text-[10px] text-zinc-400 font-mono">
              {{ tempSelected.size }} / {{ allDates.length }}
            </span>
          </label>

          <!-- Fechas Individuales -->
          <div
            v-for="d in filteredDatesList"
            :key="d"
            class="flex items-center justify-between p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/60 cursor-pointer select-none transition-colors"
            @click.stop="toggleDate(d)"
          >
            <div class="flex items-center gap-2">
              <input
                type="checkbox"
                :checked="tempSelected.has(d)"
                @change.stop="toggleDate(d)"
                class="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <div>
                <span class="font-mono text-zinc-800 dark:text-zinc-200 font-medium text-xs">{{ d }}</span>
                <span class="text-[10px] text-zinc-400 ml-1.5 capitalize">({{ getDayName(d) }})</span>
              </div>
            </div>

            <!-- Resumen de Casos y Turnos de la Fecha -->
            <div v-if="dateStats[d]" class="flex items-center gap-1.5 text-[10px] font-mono">
              <span
                v-if="dateStats[d].ja > 0"
                class="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-bold"
                title="Casos de Jornada Abierta"
              >
                {{ dateStats[d].ja }} JA
              </span>
              <span class="text-zinc-400">
                {{ dateStats[d].turnos }} t.
              </span>
            </div>
          </div>

          <div v-if="filteredDatesList.length === 0" class="p-4 text-center text-zinc-400 text-xs">
            No se encontraron fechas que coincidan con la búsqueda.
          </div>
        </div>

        <!-- Footer con Botones Acción (OK / Cancel / Limpiar) -->
        <div class="p-2.5 bg-zinc-50 dark:bg-zinc-950/60 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
          <button
            type="button"
            @click="clear"
            class="text-[11px] font-medium text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
          >
            Limpiar Filtro
          </button>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="close"
              class="px-3 py-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              @click="apply"
              class="px-4 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 rounded-lg shadow-sm cursor-pointer"
            >
              Aplicar ({{ tempSelected.size }})
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { Calendar, ChevronDown, Search, X } from 'lucide-vue-next'
import type { AsistenciaRecord } from '~/composables/useJornadasAbiertasProcessor'

const props = withDefaults(
  defineProps<{
    allDates: string[]
    modelValue: string[]
    asistenciaList?: AsistenciaRecord[]
  }>(),
  {
    allDates: () => [],
    modelValue: () => [],
    asistenciaList: () => []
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
const searchQuery = ref('')
const tempSelected = ref<Set<string>>(new Set())

const floatingStyle = ref<Record<string, string>>({
  position: 'fixed',
  top: '0px',
  left: '0px',
  zIndex: '99999'
})

const selectedDates = computed(() => props.modelValue)
const isFiltered = computed(() => {
  return props.modelValue.length > 0 && props.modelValue.length < props.allDates.length
})

const isAllSelected = computed(() => {
  return props.allDates.length > 0 && tempSelected.value.size === props.allDates.length
})

const isIndeterminate = computed(() => {
  return tempSelected.value.size > 0 && tempSelected.value.size < props.allDates.length
})

// Estadísticas de turnos y JA por fecha
const dateStats = computed(() => {
  const stats: Record<string, { turnos: number; ja: number }> = {}
  if (!props.asistenciaList || props.asistenciaList.length === 0) return stats

  props.asistenciaList.forEach(a => {
    if (!a.fecha) return
    if (!stats[a.fecha]) stats[a.fecha] = { turnos: 0, ja: 0 }
    stats[a.fecha].turnos++
    if (a.esJornadaAbierta) stats[a.fecha].ja++
  })

  return stats
})

const getDayName = (dateStr: string): string => {
  const parts = dateStr.split('-')
  if (parts.length !== 3) return ''
  const d = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10) - 1
  const y = parseInt(parts[2], 10)
  const date = new Date(Date.UTC(y, m, d))
  const dayNames = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  return dayNames[date.getUTCDay()] || ''
}

const filteredDatesList = computed(() => {
  if (!searchQuery.value.trim()) return props.allDates
  const q = searchQuery.value.toLowerCase().trim()
  return props.allDates.filter(d => {
    const dayName = getDayName(d).toLowerCase()
    return d.toLowerCase().includes(q) || dayName.includes(q)
  })
})

const updatePosition = () => {
  if (!triggerButtonRef.value) return
  const rect = triggerButtonRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  const menuWidth = 320
  const menuHeight = floatingMenuRef.value?.offsetHeight || 380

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

const toggleDropdown = () => {
  if (isOpen.value) {
    close()
  } else {
    // Sincronizar temporal con modelValue
    const initial = props.modelValue.length > 0 ? props.modelValue : props.allDates
    tempSelected.value = new Set(initial)
    searchQuery.value = ''
    isOpen.value = true
    nextTick(() => updatePosition())
  }
}

const close = () => {
  isOpen.value = false
}

const toggleDate = (d: string) => {
  const set = new Set(tempSelected.value)
  if (set.has(d)) {
    set.delete(d)
  } else {
    set.add(d)
  }
  tempSelected.value = set
}

const toggleSelectAll = () => {
  if (isAllSelected.value) {
    tempSelected.value = new Set()
  } else {
    tempSelected.value = new Set(props.allDates)
  }
}

const selectAll = () => {
  tempSelected.value = new Set(props.allDates)
}

const selectWeekdays = () => {
  const weekdays = props.allDates.filter(d => {
    const parts = d.split('-')
    const date = new Date(Date.UTC(+parts[2], +parts[1] - 1, +parts[0]))
    const day = date.getUTCDay()
    return day >= 1 && day <= 5 // Lunes a Viernes
  })
  tempSelected.value = new Set(weekdays)
}

const selectWeekend = () => {
  const weekends = props.allDates.filter(d => {
    const parts = d.split('-')
    const date = new Date(Date.UTC(+parts[2], +parts[1] - 1, +parts[0]))
    const day = date.getUTCDay()
    return day === 0 || day === 6 // Sábado o Domingo
  })
  tempSelected.value = new Set(weekends)
}

const invertSelection = () => {
  const next = new Set<string>()
  props.allDates.forEach(d => {
    if (!tempSelected.value.has(d)) next.add(d)
  })
  tempSelected.value = next
}

const selectWithoutHolidays = () => {
  const withoutHolidays = props.allDates.filter(d => !d.includes('(F)') && !d.includes('18-09') && !d.includes('19-09'))
  tempSelected.value = new Set(withoutHolidays.length > 0 ? withoutHolidays : props.allDates)
}

const clear = () => {
  tempSelected.value = new Set(props.allDates)
  apply()
}

const apply = () => {
  // Ordenar fechas seleccionadas cronológicamente
  const sorted = Array.from(tempSelected.value).sort((a, b) => {
    const [d1, m1, y1] = a.split('-').map(Number)
    const [d2, m2, y2] = b.split('-').map(Number)
    return new Date(y1, m1 - 1, d1).getTime() - new Date(y2, m2 - 1, d2).getTime()
  })
  emit('update:modelValue', sorted)
  emit('change', sorted)
  close()
}

const handleGlobalClick = (event: MouseEvent) => {
  if (!isOpen.value) return
  const target = event.target as Node
  if (triggerButtonRef.value && triggerButtonRef.value.contains(target)) return
  if (floatingMenuRef.value && floatingMenuRef.value.contains(target)) return
  close()
}

const handleScroll = (event: Event) => {
  if (!isOpen.value) return
  if (floatingMenuRef.value && floatingMenuRef.value.contains(event.target as Node)) return
  updatePosition()
}

onMounted(() => {
  window.addEventListener('click', handleGlobalClick, { capture: true })
  window.addEventListener('resize', updatePosition)
  window.addEventListener('scroll', handleScroll, { capture: true })
})

onUnmounted(() => {
  window.removeEventListener('click', handleGlobalClick, { capture: true })
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', handleScroll, { capture: true })
})
</script>
