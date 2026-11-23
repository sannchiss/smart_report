<template>
  <div class="inspira-card overflow-hidden">
    <!-- Header de la Tabla: Búsqueda y Estadísticas -->
    <div class="p-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-900/30">
      <div class="flex items-center gap-2">
        <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Database class="w-4 h-4 text-brand-500" />
          {{ title || 'Registros Detallados' }}
        </h3>
        <span class="text-xs px-2 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-mono">
          {{ filteredData.length }} filas
        </span>
      </div>

      <!-- Buscador -->
      <div class="relative w-full sm:w-64">
        <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar en la tabla..."
          class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all"
        />
        <button
          v-if="searchQuery"
          @click="searchQuery = ''"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-xs"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Contenedor Scrollable de la Tabla -->
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-zinc-100/60 dark:bg-zinc-800/40 text-zinc-600 dark:text-zinc-400 font-semibold border-b border-zinc-200/80 dark:border-zinc-800/80 uppercase tracking-wider text-[11px]">
            <th
              v-for="col in columns"
              :key="col.key"
              class="py-3 px-4"
              :class="[
                col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left'
              ]"
            >
              {{ col.header }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
          <tr
            v-for="(row, idx) in paginatedData"
            :key="idx"
            class="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors group"
          >
            <td
              v-for="col in columns"
              :key="col.key"
              class="py-3 px-4 whitespace-nowrap text-zinc-700 dark:text-zinc-300"
              :class="[
                col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left'
              ]"
            >
              <!-- Slot personalizado si existe -->
              <slot :name="`cell-${col.key}`" :value="row[col.key]" :row="row">
                <!-- Badge automático para estados -->
                <span
                  v-if="col.key === 'estado' || col.key === 'status'"
                  class="inspira-badge font-mono"
                  :class="getStatusBadgeClass(row[col.key])"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="getStatusDotClass(row[col.key])"></span>
                  {{ row[col.key] }}
                </span>

                <!-- Formato porcentaje -->
                <span
                  v-else-if="col.format === 'percentage'"
                  class="font-mono font-medium"
                  :class="getPercentageColor(row[col.key])"
                >
                  {{ formatPercent(row[col.key]) }}
                </span>

                <!-- Formato moneda -->
                <span v-else-if="col.format === 'currency'" class="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                  ${{ Number(row[col.key]).toLocaleString('es-CL') }}
                </span>

                <!-- Valor por defecto -->
                <span v-else>
                  {{ row[col.key] ?? '-' }}
                </span>
              </slot>
            </td>
          </tr>

          <!-- Estado Vacío -->
          <tr v-if="filteredData.length === 0">
            <td :colspan="columns.length" class="py-12 text-center text-zinc-400">
              <p class="text-sm font-medium">No se encontraron resultados</p>
              <p class="text-xs mt-1 text-zinc-500">Prueba ajustando el término de búsqueda o los filtros.</p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Paginación -->
    <div
      v-if="filteredData.length > pageSize"
      class="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50/50 dark:bg-zinc-900/30"
    >
      <span>
        Mostrando {{ (currentPage - 1) * pageSize + 1 }} a {{ Math.min(currentPage * pageSize, filteredData.length) }} de {{ filteredData.length }}
      </span>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="currentPage === 1"
          @click="currentPage--"
          class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          Anterior
        </button>
        <span class="px-2 py-1 font-mono font-semibold text-zinc-800 dark:text-zinc-200">
          {{ currentPage }} / {{ totalPages }}
        </span>
        <button
          type="button"
          :disabled="currentPage >= totalPages"
          @click="currentPage++"
          class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          Siguiente
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Search, Database } from 'lucide-vue-next'
import type { ExcelColumnDefinition } from '~/composables/useExcelExport'

const props = withDefaults(
  defineProps<{
    title?: string
    columns: ExcelColumnDefinition[]
    data: Record<string, any>[]
    pageSize?: number
  }>(),
  {
    pageSize: 10
  }
)

const searchQuery = ref('')
const currentPage = ref(1)

// Filtrado de datos por búsqueda
const filteredData = computed(() => {
  if (!searchQuery.value.trim()) return props.data

  const query = searchQuery.value.toLowerCase()
  return props.data.filter((item) => {
    return Object.values(item).some((val) =>
      String(val).toLowerCase().includes(query)
    )
  })
})

const totalPages = computed(() => Math.ceil(filteredData.value.length / props.pageSize) || 1)

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * props.pageSize
  return filteredData.value.slice(start, start + props.pageSize)
})

const formatPercent = (val: any) => {
  if (val === null || val === undefined) return '-'
  const num = typeof val === 'number' ? val : parseFloat(val)
  return `${(num * 100).toFixed(1)}%`
}

const getPercentageColor = (val: any) => {
  const num = typeof val === 'number' ? val : parseFloat(val)
  if (num >= 0.9) return 'text-emerald-600 dark:text-emerald-400'
  if (num >= 0.75) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}

const getStatusBadgeClass = (status: string) => {
  const s = String(status).toLowerCase()
  if (s.includes('abiert') || s.includes('en curso') || s.includes('activo')) {
    return 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/40'
  }
  if (s.includes('complet') || s.includes('ok') || s.includes('cerrad') || s.includes('óptimo')) {
    return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40'
  }
  if (s.includes('pendient') || s.includes('revisión') || s.includes('alerta')) {
    return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/40'
  }
  if (s.includes('crític') || s.includes('desfase') || s.includes('quiebre') || s.includes('urgente')) {
    return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/40'
  }
  return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
}

const getStatusDotClass = (status: string) => {
  const s = String(status).toLowerCase()
  if (s.includes('abiert') || s.includes('en curso') || s.includes('activo')) return 'bg-blue-500'
  if (s.includes('complet') || s.includes('ok') || s.includes('cerrad')) return 'bg-emerald-500'
  if (s.includes('pendient') || s.includes('revisión')) return 'bg-amber-500'
  if (s.includes('crític') || s.includes('desfase') || s.includes('quiebre')) return 'bg-rose-500 animate-ping'
  return 'bg-zinc-400'
}
</script>
