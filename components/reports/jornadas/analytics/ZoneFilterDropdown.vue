<template>
  <div class="relative inline-block" ref="dropdownRef">
    <!-- Botón Disparador del Filtro de Zonas -->
    <button
      ref="triggerButtonRef"
      type="button"
      @click="toggleDropdown"
      class="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer shadow-sm select-none"
      :class="triggerClass"
      title="Filtrar filas por Zona en tablas dinámicas"
    >
      <MapPin class="w-3.5 h-3.5" :class="iconClass" />
      <span>{{ label }}</span>
      <span
        class="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold"
        :class="badgeClass"
      >
        {{ selectedZones.length }} / {{ allZones.length }}
      </span>
      <ChevronDown
        class="w-3.5 h-3.5 transition-transform duration-200"
        :class="[chevronClass, { 'rotate-180': isOpen }]"
      />
    </button>

    <!-- Menú Desplegable Flotante Teleportado al Body -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="floatingMenuRef"
        :style="floatingStyle"
        class="w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-xs animate-scale-up"
      >
        <!-- Cabecera del Dropdown -->
        <div class="p-3 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
          <div>
            <div class="flex items-center gap-2 font-bold text-zinc-800 dark:text-zinc-200">
              <MapPin class="w-4 h-4 text-brand-600" />
              <span>Filas por Zona</span>
            </div>
            <p class="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tilda o destilda las zonas a incluir en las tablas y en la exportación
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

        <!-- Acciones Rápidas -->
        <div class="px-2.5 py-1.5 bg-zinc-50/50 dark:bg-zinc-950/30 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="selectAll"
            class="px-2 py-0.5 text-[10px] font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Todas
          </button>
          <button
            type="button"
            @click="invertSelection"
            class="px-2 py-0.5 text-[10px] font-medium rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            Invertir
          </button>
        </div>

        <!-- Lista de Zonas con Checkboxes -->
        <div class="p-2 space-y-1">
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
                class="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <span class="font-bold text-zinc-800 dark:text-zinc-200 text-xs">(Seleccionar Todo)</span>
            </div>
            <span class="text-[10px] text-zinc-400 font-mono">
              {{ tempSelected.size }} / {{ allZones.length }}
            </span>
          </label>

          <!-- Zonas Individuales -->
          <div
            v-for="z in allZones"
            :key="z"
            class="flex items-center justify-between p-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/60 cursor-pointer select-none transition-colors"
            @click.stop="toggleZone(z)"
          >
            <div class="flex items-center gap-2.5">
              <input
                type="checkbox"
                :checked="tempSelected.has(z)"
                @change.stop="toggleZone(z)"
                class="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <div>
                <span class="font-bold text-zinc-800 dark:text-zinc-200 text-xs">{{ z }}</span>
                <span v-if="ZONE_SUC_COUNT[z]" class="text-[10px] text-zinc-400 block">
                  {{ ZONE_SUC_COUNT[z] }} sucursales
                </span>
              </div>
            </div>

            <!-- Resumen de Casos y Turnos de la Zona -->
            <div v-if="zoneStats[z]" class="flex items-center gap-1.5 text-[10px] font-mono">
              <span
                v-if="zoneStats[z].ja > 0"
                class="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-bold"
                title="Casos de Jornada Abierta"
              >
                {{ zoneStats[z].ja }} JA
              </span>
              <span class="text-zinc-400">
                {{ zoneStats[z].turnos }} t.
              </span>
            </div>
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
              class="px-4 py-1 text-[11px] font-bold text-white bg-brand-600 hover:bg-brand-500 active:bg-brand-700 rounded-lg shadow-sm cursor-pointer"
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
import { MapPin, ChevronDown, X } from 'lucide-vue-next'
import type { AsistenciaRecord } from '~/composables/useJornadasAbiertasProcessor'

const props = withDefaults(
  defineProps<{
    allZones?: string[]
    modelValue: string[]
    asistenciaList?: AsistenciaRecord[]
    variant?: 'default' | 'teal' | 'green'
    label?: string
  }>(),
  {
    allZones: () => ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR'],
    modelValue: () => ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR'],
    asistenciaList: () => [],
    variant: 'default',
    label: 'Zonas Visibles:'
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
const tempSelected = ref<Set<string>>(new Set())

const floatingStyle = ref<Record<string, string>>({
  position: 'fixed',
  top: '0px',
  left: '0px',
  zIndex: '99999'
})

const ZONE_SUC_COUNT: Record<string, number> = {
  'CENTRO SUR': 3,
  'NORTE': 5,
  'SANTIAGO': 1,
  'SUR': 7
}

const selectedZones = computed(() => props.modelValue)
const isFiltered = computed(() => {
  return props.modelValue.length > 0 && props.modelValue.length < props.allZones.length
})

const isAllSelected = computed(() => {
  return props.allZones.length > 0 && tempSelected.value.size === props.allZones.length
})

const isIndeterminate = computed(() => {
  return tempSelected.value.size > 0 && tempSelected.value.size < props.allZones.length
})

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

// Estadísticas de turnos y JA por zona
const zoneStats = computed(() => {
  const stats: Record<string, { turnos: number; ja: number }> = {}
  if (!props.asistenciaList || props.asistenciaList.length === 0) return stats

  props.asistenciaList.forEach(a => {
    if (!a.zona) return
    if (!stats[a.zona]) stats[a.zona] = { turnos: 0, ja: 0 }
    stats[a.zona].turnos++
    if (a.esJornadaAbierta) stats[a.zona].ja++
  })

  return stats
})

const updatePosition = () => {
  if (!triggerButtonRef.value) return
  const rect = triggerButtonRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  const menuWidth = 288
  const menuHeight = floatingMenuRef.value?.offsetHeight || 320

  let top: number
  if (spaceBelow < 340 && spaceAbove > spaceBelow) {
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
    const initial = props.modelValue.length > 0 ? props.modelValue : props.allZones
    tempSelected.value = new Set(initial)
    isOpen.value = true
    nextTick(() => updatePosition())
  }
}

const close = () => {
  isOpen.value = false
}

const toggleZone = (z: string) => {
  const set = new Set(tempSelected.value)
  if (set.has(z)) {
    set.delete(z)
  } else {
    set.add(z)
  }
  tempSelected.value = set
}

const toggleSelectAll = () => {
  if (isAllSelected.value) {
    tempSelected.value = new Set()
  } else {
    tempSelected.value = new Set(props.allZones)
  }
}

const selectAll = () => {
  tempSelected.value = new Set(props.allZones)
}

const invertSelection = () => {
  const next = new Set<string>()
  props.allZones.forEach(z => {
    if (!tempSelected.value.has(z)) next.add(z)
  })
  tempSelected.value = next
}

const clear = () => {
  tempSelected.value = new Set(props.allZones)
  apply()
}

const apply = () => {
  // Mantener el orden canónico
  const canonicalOrder = props.allZones
  const res = canonicalOrder.filter(z => tempSelected.value.has(z))
  emit('update:modelValue', res)
  emit('change', res)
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
