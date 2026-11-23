<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
    >
      <!-- Backdrop desenfocado -->
      <div
        class="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm transition-opacity"
        @click="$emit('close')"
      ></div>

      <!-- Contenedor del Modal -->
      <div
        class="relative w-full max-w-4xl max-h-[85vh] flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10 animate-scale-up"
      >
        <!-- Header del Modal -->
        <div class="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-950/40">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shadow-inner">
              <component :is="iconComponent || Database" class="w-5 h-5" />
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h3 class="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {{ title }}
                </h3>
                <span
                  v-if="badge"
                  class="inspira-badge bg-brand-500/10 text-brand-600 dark:text-brand-400 font-mono text-[10px]"
                >
                  {{ badge }}
                </span>
                <span class="text-xs px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono font-semibold">
                  {{ filteredData.length }} registros
                </span>
              </div>
              <p v-if="subtitle" class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {{ subtitle }}
              </p>
            </div>
          </div>

          <!-- Botones de Acción (Copiar y Cerrar) -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="copyToClipboard"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer shadow-sm active:scale-95"
              :class="copied ? 'text-emerald-600 dark:text-emerald-400 border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40' : ''"
              title="Copiar datos tabulares para Excel"
            >
              <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-500" />
              <Copy v-else class="w-3.5 h-3.5" />
              <span>{{ copied ? '¡Copiado a Excel!' : 'Copiar Datos' }}</span>
            </button>

            <button
              type="button"
              @click="$emit('close')"
              class="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Barra de Búsqueda y Filtros Interna -->
        <div class="px-6 py-2.5 border-b border-zinc-100 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 flex-1 max-w-md">
            <div class="relative flex-1">
              <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Buscar en estos registros..."
                class="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all"
              />
            </div>

            <!-- Botón Toggle Filtros de Columna -->
            <button
              type="button"
              @click="showColFilters = !showColFilters"
              class="px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              :class="[
                showColFilters
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:text-zinc-900'
              ]"
              title="Mostrar u ocultar filtros por columna"
            >
              <Filter class="w-3.5 h-3.5" />
              <span>Filtros</span>
              <span
                v-if="activeFiltersCount > 0"
                class="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-brand-500 text-white font-mono"
              >
                {{ activeFiltersCount }}
              </span>
            </button>

            <!-- Botón Limpiar Filtros -->
            <button
              v-if="activeFiltersCount > 0"
              type="button"
              @click="clearFilters"
              class="px-2 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Restablecer filtros"
            >
              <RotateCcw class="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          </div>

          <div class="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono">
            Mostrando {{ paginatedData.length }} de {{ filteredData.length }}
          </div>
        </div>

        <!-- Tabla con Scroll -->
        <div class="flex-1 overflow-auto max-h-[50vh] p-0 relative">
          <table class="w-full text-left text-xs border-separate border-spacing-0">
            <thead>
              <tr>
                <th
                  v-for="col in columns"
                  :key="col.key"
                  class="sticky top-0 z-20 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold border-b border-zinc-200 dark:border-zinc-700 uppercase tracking-wider text-[10px] py-2.5 px-4 whitespace-nowrap shadow-sm"
                >
                  {{ col.label }}
                </th>
              </tr>

              <!-- Fila de filtros por columna -->
              <tr v-if="showColFilters" class="bg-zinc-50 dark:bg-zinc-900">
                <th
                  v-for="col in columns"
                  :key="'filter-' + col.key"
                  class="p-2 border-b border-zinc-200 dark:border-zinc-700/80 font-normal"
                >
                  <input
                    v-model="colFilters[col.key]"
                    type="text"
                    :placeholder="'Filtrar ' + col.label + '...'"
                    class="w-full px-2 py-1 text-[11px] bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    :class="colFilters[col.key] ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20' : 'border-zinc-200 dark:border-zinc-700'"
                  />
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
              <tr
                v-for="(row, idx) in paginatedData"
                :key="idx"
                class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
              >
                <td
                  v-for="col in columns"
                  :key="col.key"
                  class="py-2.5 px-4 whitespace-nowrap border-b border-zinc-100 dark:border-zinc-800/40"
                  :class="[
                    col.key.toLowerCase().includes('rut') ? 'text-brand-600 dark:text-brand-400 font-semibold' : '',
                    col.key.toLowerCase().includes('zona') ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : '',
                    col.key.toLowerCase().includes('abierta') && row[col.key] ? 'text-rose-600 font-bold' : ''
                  ]"
                >
                  {{ formatVal(row[col.key]) }}
                </td>
              </tr>

              <tr v-if="filteredData.length === 0">
                <td :colspan="columns.length" class="py-12 text-center text-zinc-400 text-xs">
                  No se encontraron coincidencias para la búsqueda.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Footer con Paginación -->
        <div class="px-6 py-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50/70 dark:bg-zinc-950/40">
          <span>Página {{ currentPage }} de {{ totalPages }}</span>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="currentPage === 1"
              @click="currentPage--"
              class="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 disabled:opacity-40 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              Anterior
            </button>
            <span class="font-mono px-2">{{ currentPage }}</span>
            <button
              type="button"
              :disabled="currentPage >= totalPages"
              @click="currentPage++"
              class="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 disabled:opacity-40 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { X, Search, Copy, Check, Database, Filter, RotateCcw } from 'lucide-vue-next'

const props = defineProps<{
  isOpen: boolean
  title: string
  subtitle?: string
  badge?: string
  iconComponent?: any
  columns: { key: string; label: string }[]
  data: any[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = 20
const copied = ref(false)
const showColFilters = ref(true)
const colFilters = ref<Record<string, string>>({})

const activeFiltersCount = computed(() => {
  let count = 0
  if (searchQuery.value.trim()) count++
  for (const val of Object.values(colFilters.value)) {
    if (val && val.trim()) count++
  }
  return count
})

const clearFilters = () => {
  searchQuery.value = ''
  colFilters.value = {}
  currentPage.value = 1
}

// Resetear página al abrir o filtrar
watch(() => props.isOpen, (open) => {
  if (open) {
    clearFilters()
    copied.value = false
  }
})

watch(
  [searchQuery, colFilters],
  () => {
    currentPage.value = 1
  },
  { deep: true }
)

const filteredData = computed(() => {
  let list = props.data

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter((item) => {
      return Object.values(item).some((val) =>
        String(val ?? '').toLowerCase().includes(q)
      )
    })
  }

  for (const [key, filterVal] of Object.entries(colFilters.value)) {
    if (filterVal && filterVal.trim()) {
      const q = filterVal.toLowerCase().trim()
      list = list.filter(item => String(item[key] ?? '').toLowerCase().includes(q))
    }
  }

  return list
})

const totalPages = computed(() => Math.ceil(filteredData.value.length / pageSize) || 1)

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredData.value.slice(start, start + pageSize)
})

const formatVal = (val: any) => {
  if (val === null || val === undefined) return '-'
  if (typeof val === 'boolean') return val ? 'SÍ' : 'NO'
  return String(val)
}

// Copiar al portapapeles en formato TSV (listo para pegar en Excel)
const copyToClipboard = async () => {
  if (!props.data || props.data.length === 0) return

  const headers = props.columns.map(c => c.label).join('\t')
  const rows = filteredData.value.map(row => {
    return props.columns.map(c => {
      const val = row[c.key]
      return val === null || val === undefined ? '' : String(val).replace(/\t/g, ' ')
    }).join('\t')
  }).join('\n')

  const tsv = `${headers}\n${rows}`

  try {
    await navigator.clipboard.writeText(tsv)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2500)
  } catch (err) {
    console.error('Error al copiar al portapapeles:', err)
  }
}

// Cerrar con Escape
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>
