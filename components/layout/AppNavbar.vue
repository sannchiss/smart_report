<template>
  <header class="h-16 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
    <!-- Breadcrumb / Estado rápido -->
    <div class="flex items-center gap-3">
      <div class="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 font-medium">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          Sistema En Línea
        </span>
        <span class="hidden md:inline">•</span>
        <span class="hidden md:inline font-mono">{{ currentDateStr }}</span>
      </div>
    </div>

    <!-- Acciones rápidas a la derecha -->
    <div class="flex items-center gap-3">
      <!-- Acceso directo a documentación / exportador -->
      <div class="hidden sm:flex items-center gap-1.5 text-xs text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-900 px-2.5 py-1.5 rounded-lg border border-zinc-200/60 dark:border-zinc-800/60 font-mono">
        <span class="text-zinc-700 dark:text-zinc-300 font-semibold">Motor:</span> ExcelJS + ECharts
      </div>

      <!-- Notificaciones -->
      <button
        type="button"
        class="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors relative"
        title="Notificaciones de alertas de reportes"
      >
        <Bell class="w-4 h-4" />
        <span class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500"></span>
      </button>

      <!-- Botón de Exportación rápida -->
      <NuxtLink
        to="/reports/jornadas-abiertas"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50 hover:bg-brand-100 dark:hover:bg-brand-900/50 rounded-xl border border-brand-200/60 dark:border-brand-800/40 transition-colors"
      >
        <Sparkles class="w-3.5 h-3.5" />
        <span>Reportes Hoy</span>
      </NuxtLink>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Bell, Sparkles } from 'lucide-vue-next'

const currentDateStr = ref('')

onMounted(() => {
  currentDateStr.value = new Date().toLocaleDateString('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
})
</script>
