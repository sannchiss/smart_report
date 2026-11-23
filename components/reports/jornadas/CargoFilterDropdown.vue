<template>
  <div class="relative inline-block text-left z-50" ref="dropdownRef">
    <!-- Botón activador del Filtro -->
    <button
      ref="triggerButtonRef"
      type="button"
      @click="toggleDropdown"
      class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer shadow-sm select-none"
      :class="[
        isOpen || selectedCargos.length < availableCargos.length
          ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20'
          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
      ]"
    >
      <Filter class="w-3.5 h-3.5 text-brand-500" />
      <span>Filtro Cargos (Columna AT):</span>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
        {{ selectedCargos.length }} de {{ availableCargos.length }}
      </span>
      <ChevronDown class="w-3.5 h-3.5 transition-transform" :class="isOpen ? 'rotate-180' : ''" />
    </button>

    <!-- Menú Desplegable flotante estilo Excel con Teleport a body -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="floatingMenuRef"
        :style="floatingStyle"
        class="fixed w-84 max-w-[92vw] rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl z-[99999] overflow-hidden animate-scale-up ring-1 ring-black/10 dark:ring-white/10 select-none"
      >
      <!-- Header del dropdown -->
      <div class="p-3 border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/40 space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
            <Briefcase class="w-3.5 h-3.5 text-brand-500" />
            Cargos de Dotación (Columna AT)
          </span>
          <span class="text-[10px] text-zinc-500 font-mono">
            {{ selectedCargos.length }} activos
          </span>
        </div>

        <!-- Buscador dentro del dropdown estilo Excel -->
        <div class="relative">
          <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="cargoSearchQuery"
            type="text"
            placeholder="Buscar cargo..."
            class="w-full pl-7 pr-2.5 py-1 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      <!-- Opciones Rápidas: Seleccionar Todo / Deseleccionar Todo -->
      <div class="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/40 dark:bg-zinc-900/40 flex items-center justify-between text-[11px]">
        <label class="flex items-center gap-2 cursor-pointer font-semibold text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            :checked="isAllSelected"
            :indeterminate="isIndeterminate"
            @change="toggleSelectAll"
            class="rounded border-zinc-300 dark:border-zinc-700 text-brand-600 focus:ring-brand-500 cursor-pointer"
          />
          <span>(Seleccionar Todo)</span>
        </label>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="restoreDefaultPreset"
            class="text-[10px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
            title="Restablecer selección predeterminada de la captura"
          >
            Predefinido
          </button>
        </div>
      </div>

      <!-- Lista de Cargos con Scroll -->
      <div class="max-h-60 overflow-y-auto p-2 space-y-1 divide-y divide-zinc-100/60 dark:divide-zinc-800/40 text-xs">
        <div
          v-for="cargo in filteredCargos"
          :key="cargo"
          class="flex items-center justify-between p-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors"
          @click="toggleCargo(cargo)"
        >
          <label class="flex items-center gap-2.5 cursor-pointer flex-1 truncate select-none">
            <input
              type="checkbox"
              :value="cargo"
              :checked="selectedCargos.includes(cargo)"
              @click.stop="toggleCargo(cargo)"
              class="rounded border-zinc-300 dark:border-zinc-700 text-brand-600 focus:ring-brand-500 cursor-pointer"
            />
            <span
              class="truncate text-[11px]"
              :class="selectedCargos.includes(cargo) ? 'font-medium text-zinc-800 dark:text-zinc-200' : 'text-zinc-400 line-through'"
            >
              {{ cargo }}
            </span>
          </label>

          <span
            v-if="DEFAULT_UNCHECKED_CARGOS.includes(cargo)"
            class="text-[9px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-mono ml-1"
          >
            Excluido
          </span>
        </div>

        <div v-if="filteredCargos.length === 0" class="py-4 text-center text-xs text-zinc-400">
          No se encontraron cargos para "{{ cargoSearchQuery }}"
        </div>
      </div>

      <!-- Footer con Botón OK y Resumen -->
      <div class="p-2.5 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/40 flex items-center justify-between">
        <span class="text-[11px] text-zinc-500">
          {{ selectedCargos.length }} de {{ availableCargos.length }} aplicados
        </span>
        <button
          type="button"
          @click="isOpen = false"
          class="px-3.5 py-1 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-500 rounded-lg shadow-sm transition-all cursor-pointer"
        >
          OK
        </button>
      </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { Filter, ChevronDown, Search, Briefcase } from 'lucide-vue-next'

import { DEFAULT_UNCHECKED_CARGOS, MASTER_CARGO_LIST } from '~/utils/cargoConstants'

const props = defineProps<{
  cargosList?: string[]
  selectedCargos: string[]
}>()

const emit = defineEmits<{
  (e: 'update:selectedCargos', val: string[]): void
}>()

const isOpen = ref(false)
const cargoSearchQuery = ref('')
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
  const menuWidth = 336 // w-84 = 21rem = 336px
  const menuHeight = floatingMenuRef.value?.offsetHeight || 420

  let top: number
  if (spaceBelow < 380 && spaceAbove > spaceBelow) {
    top = Math.max(10, rect.top - menuHeight - 6)
  } else {
    top = Math.min(window.innerHeight - menuHeight - 10, rect.bottom + 6)
    if (top < 10) top = rect.bottom + 6
  }

  let left = rect.right - menuWidth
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

const toggleDropdown = async () => {
  if (!isOpen.value) {
    updatePosition()
    isOpen.value = true
    await nextTick()
    updatePosition()
  } else {
    isOpen.value = false
  }
}

// Cargos disponibles (si vienen de los datos reales, combinarlos con los maestros)
const availableCargos = computed(() => {
  const set = new Set<string>(props.cargosList && props.cargosList.length > 0 ? props.cargosList : MASTER_CARGO_LIST)
  MASTER_CARGO_LIST.forEach(c => set.add(c))
  return Array.from(set).filter(Boolean).sort()
})

const filteredCargos = computed(() => {
  if (!cargoSearchQuery.value.trim()) return availableCargos.value
  const q = cargoSearchQuery.value.toLowerCase()
  return availableCargos.value.filter(c => c.toLowerCase().includes(q))
})

const isAllSelected = computed(() => {
  return availableCargos.value.length > 0 && selectedCargosSet.value.size === availableCargos.value.length
})

const isIndeterminate = computed(() => {
  return selectedCargosSet.value.size > 0 && selectedCargosSet.value.size < availableCargos.value.length
})

const selectedCargosSet = computed(() => new Set(props.selectedCargos))

const toggleCargo = (cargo: string) => {
  const current = [...props.selectedCargos]
  const idx = current.indexOf(cargo)
  if (idx > -1) {
    current.splice(idx, 1)
  } else {
    current.push(cargo)
  }
  emit('update:selectedCargos', current)
}

const toggleSelectAll = () => {
  if (isAllSelected.value) {
    emit('update:selectedCargos', [])
  } else {
    emit('update:selectedCargos', [...availableCargos.value])
  }
}

const restoreDefaultPreset = () => {
  const preset = availableCargos.value.filter(c => !DEFAULT_UNCHECKED_CARGOS.includes(c))
  emit('update:selectedCargos', preset)
}

// Cerrar al hacer clic afuera (considerando el menú teleportado a body)
const handleClickOutside = (e: MouseEvent) => {
  const target = e.target as Node
  const clickedTrigger = triggerButtonRef.value && triggerButtonRef.value.contains(target)
  const clickedMenu = floatingMenuRef.value && floatingMenuRef.value.contains(target)

  if (!clickedTrigger && !clickedMenu) {
    isOpen.value = false
  }
}

const handleScrollOrResize = () => {
  if (isOpen.value) {
    updatePosition()
  }
}

onMounted(() => {
  window.addEventListener('click', handleClickOutside)
  window.addEventListener('scroll', handleScrollOrResize, true)
  window.addEventListener('resize', handleScrollOrResize)
})

onUnmounted(() => {
  window.removeEventListener('click', handleClickOutside)
  window.removeEventListener('scroll', handleScrollOrResize, true)
  window.removeEventListener('resize', handleScrollOrResize)
})
</script>
