<template>
  <div class="relative inline-block" ref="dropdownRef">
    <!-- Botón Disparador del Filtro de Sucursales -->
    <button
      ref="triggerButtonRef"
      type="button"
      @click="toggleDropdown"
      class="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer select-none border shadow-sm"
      :class="triggerClass"
      :title="tooltipText"
    >
      <Store class="w-3.5 h-3.5" :class="iconClass" />
      <span class="truncate max-w-[140px]">{{ buttonLabel }}</span>
      <span
        class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0"
        :class="badgeClass"
      >
        {{ selectedCount }} / {{ totalSucursalesCount }}
      </span>
      <ChevronDown
        class="w-3.5 h-3.5 transition-transform duration-200 shrink-0"
        :class="[chevronClass, { 'rotate-180': isOpen }]"
      />
    </button>

    <!-- Menú Desplegable Flotante Teleportado al Body -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="floatingMenuRef"
        :style="floatingStyle"
        class="w-84 max-w-[92vw] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-xs z-[99999] animate-scale-up"
      >
        <!-- Cabecera del Dropdown -->
        <div class="p-3 bg-zinc-50 dark:bg-zinc-950/70 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2">
            <div
              class="w-7 h-7 rounded-lg flex items-center justify-center"
              :class="variant === 'teal' ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400' : variant === 'green' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-brand-500/15 text-brand-600 dark:text-brand-400'"
            >
              <Store class="w-4 h-4" />
            </div>
            <div>
              <div class="font-bold text-zinc-900 dark:text-zinc-100 text-xs">
                Filtrar por Sucursal / Ubicación
              </div>
              <p class="text-[10px] text-zinc-500 dark:text-zinc-400">
                Aislar sucursales específicas (ej: Viña del Mar)
              </p>
            </div>
          </div>
          <button
            type="button"
            @click="close"
            class="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Barra de Búsqueda Rápida Instantánea -->
        <div class="p-2.5 bg-zinc-50/50 dark:bg-zinc-950/40 border-b border-zinc-100 dark:border-zinc-800/60 shrink-0">
          <div class="relative">
            <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref="searchInputRef"
              v-model="searchQuery"
              type="text"
              placeholder="Buscar sucursal... (ej: Viña, Santiago)"
              class="w-full pl-8 pr-7 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 dark:focus:ring-teal-400/30 transition-all"
            />
            <button
              v-if="searchQuery"
              type="button"
              @click="searchQuery = ''"
              class="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X class="w-3 h-3" />
            </button>
          </div>

          <!-- Filtro Rápido por Píldoras de Zona -->
          <div class="flex items-center gap-1 mt-2 overflow-x-auto pb-0.5 scrollbar-thin">
            <button
              type="button"
              @click="activeZoneFilter = null"
              class="px-2 py-0.5 text-[10px] font-semibold rounded-lg transition-all shrink-0 cursor-pointer select-none"
              :class="activeZoneFilter === null
                ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200'"
            >
              Todas ({{ totalSucursalesCount }})
            </button>
            <button
              v-for="zona in availableZones"
              :key="zona"
              type="button"
              @click="activeZoneFilter = activeZoneFilter === zona ? null : zona"
              class="px-2 py-0.5 text-[10px] font-semibold rounded-lg transition-all shrink-0 cursor-pointer select-none flex items-center gap-1"
              :class="activeZoneFilter === zona
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200'"
            >
              <span>{{ zona }}</span>
              <span class="text-[9px] opacity-75">({{ (allSucursalesByZone[zona] || []).length }})</span>
            </button>
          </div>
        </div>

        <!-- Acciones en Bloque -->
        <div class="px-3 py-1.5 bg-zinc-50/30 dark:bg-zinc-950/20 border-b border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between text-[10px] text-zinc-500 shrink-0">
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="selectAll"
              class="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              Seleccionar Todas
            </button>
            <span>•</span>
            <button
              type="button"
              @click="deselectAll"
              class="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Deseleccionar
            </button>
            <span>•</span>
            <button
              type="button"
              @click="invertSelection"
              class="hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
            >
              Invertir
            </button>
          </div>
          <span class="font-mono">{{ tempSelected.size }} seleccionadas</span>
        </div>

        <!-- Lista de Sucursales Agrupadas por Zona -->
        <div class="p-2 space-y-2.5 overflow-y-auto max-h-64 scrollbar-thin">
          <div
            v-for="zona in displayedZones"
            :key="zona"
            class="space-y-1"
          >
            <!-- Cabecera de Zona con Acción Rápida -->
            <div class="flex items-center justify-between px-2 py-1 bg-zinc-100/70 dark:bg-zinc-800/50 rounded-lg text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
              <span class="uppercase tracking-wider flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                {{ zona }}
              </span>
              <button
                type="button"
                @click="toggleEntireZone(zona)"
                class="text-[10px] font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {{ isZoneFullySelected(zona) ? 'Desmarcar Zona' : 'Marcar Zona' }}
              </button>
            </div>

            <!-- Sucursales de la Zona -->
            <div class="space-y-0.5 pl-1">
              <div
                v-for="suc in getFilteredSucursalesForZone(zona)"
                :key="suc"
                @click.stop="toggleSucursal(suc)"
                class="flex items-center justify-between p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/60 cursor-pointer select-none transition-colors group"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    :checked="tempSelected.has(suc)"
                    @change.stop="toggleSucursal(suc)"
                    class="w-3.5 h-3.5 rounded text-teal-600 focus:ring-teal-500 border-zinc-300 dark:border-zinc-700 cursor-pointer"
                  />
                  <span
                    class="font-medium text-xs text-zinc-800 dark:text-zinc-200 group-hover:text-teal-600 dark:group-hover:text-teal-400 truncate"
                    :class="{ 'font-bold text-teal-700 dark:text-teal-300': tempSelected.has(suc) }"
                  >
                    {{ suc }}
                  </span>
                </div>

                <!-- Estadísticas de la Sucursal -->
                <div class="flex items-center gap-1.5 text-[10px] font-mono shrink-0">
                  <span
                    v-if="sucStats[suc]?.ja > 0"
                    class="px-1.5 py-0.2 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold"
                    title="Casos de Jornada Abierta en esta sucursal"
                  >
                    {{ sucStats[suc].ja }} JA
                  </span>
                  <span
                    v-if="sucStats[suc]?.turnos > 0"
                    class="text-zinc-400 dark:text-zinc-500 text-[10px]"
                    title="Dotación total de turnos"
                  >
                    {{ sucStats[suc].turnos.toLocaleString('es-CL') }} t.
                  </span>
                </div>
              </div>

              <!-- Mensaje si búsqueda no coincide en esta zona -->
              <p
                v-if="getFilteredSucursalesForZone(zona).length === 0"
                class="text-[10px] italic text-zinc-400 px-2 py-1"
              >
                Sin coincidencias en {{ zona }}
              </p>
            </div>
          </div>

          <!-- Mensaje global si nada coincide con la búsqueda -->
          <div
            v-if="displayedZones.length === 0"
            class="text-center py-6 text-zinc-400 text-xs"
          >
            No se encontraron sucursales para "{{ searchQuery }}"
          </div>
        </div>

        <!-- Footer con Botones de Acción -->
        <div class="p-2.5 bg-zinc-50 dark:bg-zinc-950/70 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
          <button
            type="button"
            @click="clearToAll"
            class="text-[11px] font-medium text-zinc-500 hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer"
          >
            Mostrar Todas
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
              class="px-4 py-1 text-[11px] font-bold text-white bg-teal-600 hover:bg-teal-500 active:bg-teal-700 rounded-lg shadow-sm cursor-pointer transition-all"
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
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { Store, ChevronDown, X, Search } from 'lucide-vue-next'
import type { AsistenciaRecord } from '~/composables/useJornadasAbiertasProcessor'

const props = withDefaults(
  defineProps<{
    allSucursalesByZone: Record<string, string[]>
    allSucursales: string[]
    modelValue: string[]
    asistenciaList?: AsistenciaRecord[]
    variant?: 'default' | 'teal' | 'green'
    onlyOpenShifts?: boolean
    label?: string
  }>(),
  {
    variant: 'default',
    onlyOpenShifts: false,
    label: 'Sucursales:'
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
  (e: 'change', value: string[]): void
}>()

const isOpen = ref(false)
const searchQuery = ref('')
const activeZoneFilter = ref<string | null>(null)
const dropdownRef = ref<HTMLElement | null>(null)
const triggerButtonRef = ref<HTMLButtonElement | null>(null)
const floatingMenuRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const tempSelected = ref<Set<string>>(new Set())

const floatingStyle = ref<Record<string, string>>({
  position: 'fixed',
  top: '0px',
  left: '0px',
  zIndex: '99999'
})

const totalSucursalesCount = computed(() => props.allSucursales.length)
const selectedCount = computed(() => props.modelValue.length)
const isFiltered = computed(() => {
  return props.modelValue.length > 0 && props.modelValue.length < props.allSucursales.length
})

const buttonLabel = computed(() => {
  if (props.modelValue.length === 1) {
    return props.modelValue[0]
  }
  return props.label
})

const tooltipText = computed(() => {
  if (isFiltered.value) {
    return `Filtrado activo: ${props.modelValue.length} sucursales visibles`
  }
  return 'Filtrar por sucursales específicas'
})

const availableZones = computed(() => Object.keys(props.allSucursalesByZone))

const displayedZones = computed(() => {
  if (activeZoneFilter.value) {
    return [activeZoneFilter.value].filter(z => props.allSucursalesByZone[z])
  }
  return availableZones.value
})

const normalizeStr = (s: string) =>
  (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

const getFilteredSucursalesForZone = (zona: string): string[] => {
  const list = props.allSucursalesByZone[zona] || []
  if (!searchQuery.value.trim()) return list
  const q = normalizeStr(searchQuery.value)
  return list.filter(s => normalizeStr(s).includes(q))
}

const isZoneFullySelected = (zona: string): boolean => {
  const sucs = props.allSucursalesByZone[zona] || []
  if (sucs.length === 0) return false
  return sucs.every(s => tempSelected.value.has(s))
}

// Conteo de JA y turnos por sucursal
const sucStats = computed(() => {
  const stats: Record<string, { ja: number; turnos: number }> = {}
  if (!props.asistenciaList || props.asistenciaList.length === 0) return stats

  props.asistenciaList.forEach(a => {
    const s = (a.sucursal || '').trim().toUpperCase()
    if (!s) return
    if (!stats[s]) stats[s] = { ja: 0, turnos: 0 }
    stats[s].turnos++
    if (a.esJornadaAbierta) stats[s].ja++
  })

  return stats
})

// Clases dinámicas según la variante visual (Teal para Tabla 1, Green para Tabla 2, Default)
const triggerClass = computed(() => {
  if (props.variant === 'teal') {
    if (isFiltered.value) {
      return 'bg-amber-400 text-teal-950 font-extrabold border-amber-300 ring-2 ring-amber-300/50 shadow-md'
    }
    return 'bg-white/10 hover:bg-white/20 text-white border-white/20 hover:border-white/30 backdrop-blur-sm'
  }
  if (props.variant === 'green') {
    if (isFiltered.value) {
      return 'bg-amber-400 text-emerald-950 font-extrabold border-amber-300 ring-2 ring-amber-300/50 shadow-md'
    }
    return 'bg-white/10 hover:bg-white/20 text-white border-white/20 hover:border-white/30 backdrop-blur-sm'
  }
  // Default
  if (isFiltered.value) {
    return 'bg-brand-500/15 border-brand-500/40 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20'
  }
  return 'bg-white dark:bg-zinc-800/90 border-zinc-200 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300'
})

const iconClass = computed(() => {
  if (props.variant === 'teal' || props.variant === 'green') {
    return isFiltered.value ? 'text-zinc-950' : 'text-white/80'
  }
  return 'text-brand-600 dark:text-brand-400'
})

const badgeClass = computed(() => {
  if (props.variant === 'teal' || props.variant === 'green') {
    if (isFiltered.value) {
      return 'bg-zinc-950 text-white'
    }
    return 'bg-white/20 text-white'
  }
  return isFiltered.value ? 'bg-brand-600 text-white' : 'bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
})

const chevronClass = computed(() => {
  if (props.variant === 'teal' || props.variant === 'green') {
    return isFiltered.value ? 'text-zinc-950' : 'text-white/70'
  }
  return 'text-zinc-400'
})

const updatePosition = () => {
  if (!triggerButtonRef.value) return
  const rect = triggerButtonRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  const menuWidth = 336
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
    const initial = props.modelValue.length > 0 ? props.modelValue : props.allSucursales
    tempSelected.value = new Set(initial)
    searchQuery.value = ''
    isOpen.value = true
    nextTick(() => {
      updatePosition()
      searchInputRef.value?.focus()
    })
  }
}

const close = () => {
  isOpen.value = false
}

const toggleSucursal = (s: string) => {
  const next = new Set(tempSelected.value)
  if (next.has(s)) {
    next.delete(s)
  } else {
    next.add(s)
  }
  tempSelected.value = next
}

const toggleEntireZone = (zona: string) => {
  const sucs = props.allSucursalesByZone[zona] || []
  const next = new Set(tempSelected.value)
  const isAll = sucs.every(s => next.has(s))
  if (isAll) {
    sucs.forEach(s => next.delete(s))
  } else {
    sucs.forEach(s => next.add(s))
  }
  tempSelected.value = next
}

const selectAll = () => {
  tempSelected.value = new Set(props.allSucursales)
}

const deselectAll = () => {
  tempSelected.value = new Set()
}

const invertSelection = () => {
  const next = new Set<string>()
  props.allSucursales.forEach(s => {
    if (!tempSelected.value.has(s)) next.add(s)
  })
  tempSelected.value = next
}

const clearToAll = () => {
  tempSelected.value = new Set(props.allSucursales)
  apply()
}

const apply = () => {
  const canonical = props.allSucursales.filter(s => tempSelected.value.has(s))
  emit('update:modelValue', canonical)
  emit('change', canonical)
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
