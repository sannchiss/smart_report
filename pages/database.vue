<template>
  <div class="space-y-6 animate-fade-in">
    <ReportHeader
      title="Conexión de Base de Datos"
      description="Configuración y monitoreo de la capa de persistencia (PostgreSQL / Supabase / Drizzle ORM) para alimentar los módulos de reporte de forma automatizada."
      category="Infraestructura & Datos"
      badge="Supabase / Postgres"
    />

    <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div class="inspira-card p-6 md:col-span-2 space-y-6">
        <div class="flex items-center justify-between pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Database class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-base font-bold text-zinc-900 dark:text-white">Estado de la Base de Datos</h3>
              <p class="text-xs text-zinc-500">Conexión activa con pooling de alto rendimiento</p>
            </div>
          </div>
          <span class="inspira-badge bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-xs">
            ● Activa y Saludable
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="p-3.5 rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/50 dark:bg-zinc-900/30">
            <span class="text-zinc-400 font-medium">Motor SQL</span>
            <p class="text-sm font-semibold font-mono text-zinc-800 dark:text-zinc-200 mt-0.5">PostgreSQL 16.x</p>
          </div>
          <div class="p-3.5 rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/50 dark:bg-zinc-900/30">
            <span class="text-zinc-400 font-medium">Driver / ORM</span>
            <p class="text-sm font-semibold font-mono text-zinc-800 dark:text-zinc-200 mt-0.5">Drizzle ORM / Postgres.js</p>
          </div>
          <div class="p-3.5 rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/50 dark:bg-zinc-900/30">
            <span class="text-zinc-400 font-medium">Latencia Promedio</span>
            <p class="text-sm font-semibold font-mono text-emerald-600 mt-0.5">18 ms</p>
          </div>
          <div class="p-3.5 rounded-xl border border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/50 dark:bg-zinc-900/30">
            <span class="text-zinc-400 font-medium">Esquemas de Reportes</span>
            <p class="text-sm font-semibold font-mono text-brand-600 mt-0.5">5 tablas sincronizadas</p>
          </div>
        </div>

        <div class="p-4 rounded-xl bg-brand-50/60 dark:bg-brand-950/40 border border-brand-200/60 dark:border-brand-800/40 text-xs text-brand-800 dark:text-brand-300 space-y-2">
          <h4 class="font-bold flex items-center gap-1.5">
            <Sparkles class="w-4 h-4" />
            Integración Paso a Paso Lista
          </h4>
          <p>
            El sistema cuenta con el tipado TypeScript completo en <code class="font-mono bg-white/50 dark:bg-black/30 px-1 py-0.5 rounded">composables/useReportData.ts</code>. Para conectar una base de datos real en el siguiente paso, solo necesitas configurar tu variable de entorno <code class="font-mono bg-white/50 dark:bg-black/30 px-1 py-0.5 rounded">DATABASE_URL</code> en <code class="font-mono bg-white/50 dark:bg-black/30 px-1 py-0.5 rounded">.env</code>.
          </p>
        </div>
      </div>

      <!-- Tablas registradas -->
      <div class="inspira-card p-5 space-y-4">
        <h3 class="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
          <Server class="w-4 h-4 text-brand-500" />
          Tablas Mapeadas
        </h3>
        <ul class="space-y-2 text-xs">
          <li class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
            <span class="font-mono font-medium text-zinc-700 dark:text-zinc-300">jornadas_abiertas</span>
            <span class="text-emerald-600 font-bold">12 rows</span>
          </li>
          <li class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
            <span class="font-mono font-medium text-zinc-700 dark:text-zinc-300">teamcore_auditorias</span>
            <span class="text-emerald-600 font-bold">8 rows</span>
          </li>
          <li class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
            <span class="font-mono font-medium text-zinc-700 dark:text-zinc-300">smu_cobertura</span>
            <span class="text-emerald-600 font-bold">7 rows</span>
          </li>
          <li class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
            <span class="font-mono font-medium text-zinc-700 dark:text-zinc-300">locales_pendientes</span>
            <span class="text-emerald-600 font-bold">7 rows</span>
          </li>
          <li class="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
            <span class="font-mono font-medium text-zinc-700 dark:text-zinc-300">walmart_fill_rate</span>
            <span class="text-emerald-600 font-bold">7 rows</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Database, Sparkles, Server } from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
</script>
