<template>
  <div class="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
    <!-- Título y descripción -->
    <div>
      <div class="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider mb-1">
        <span>Reportes Inteligentes</span>
        <span class="text-zinc-400">/</span>
        <span class="text-zinc-500 dark:text-zinc-400">{{ category || 'Operaciones' }}</span>
      </div>
      <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-3">
        {{ title }}
        <span v-if="badge" class="inspira-badge bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/60 dark:border-brand-800/40 text-[11px]">
          {{ badge }}
        </span>
      </h1>
      <p v-if="description" class="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1 max-w-2xl">
        {{ description }}
      </p>
    </div>

    <!-- Botones de Acción y Exportación -->
    <div class="flex items-center flex-wrap gap-2.5">
      <slot name="filters" />

      <!-- Botón Refrescar -->
      <button
        type="button"
        @click="$emit('refresh')"
        :disabled="isExporting"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white/70 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800/80 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all shadow-sm disabled:opacity-50"
      >
        <RotateCcw class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Actualizar</span>
      </button>

      <!-- Botón Exportar a Excel -->
      <button
        type="button"
        @click="$emit('export')"
        :disabled="isExporting"
        class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-all shadow-sm hover:shadow-glow-sm disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
        <FileSpreadsheet v-else class="w-4 h-4 text-emerald-100" />
        <span>{{ isExporting ? 'Generando Excel...' : 'Descargar Excel' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { FileSpreadsheet, RotateCcw, Loader2 } from 'lucide-vue-next'

defineProps<{
  title: string
  description?: string
  category?: string
  badge?: string
  isExporting?: boolean
}>()

defineEmits<{
  (e: 'refresh'): void
  (e: 'export'): void
}>()
</script>
