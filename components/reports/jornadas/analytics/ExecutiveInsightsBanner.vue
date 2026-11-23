<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-in">
    <!-- Tarjeta 1: Día más Crítico -->
    <div class="inspira-card p-3.5 border-l-4 border-rose-500 bg-rose-500/5 hover:bg-rose-500/10 transition-colors">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
          <AlertOctagon class="w-3.5 h-3.5 text-rose-500" />
          Día más Crítico
        </span>
        <span class="text-[10px] font-mono bg-rose-500/10 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded font-bold border border-rose-500/20">
          {{ insights.diaCritico.pct }}% del total
        </span>
      </div>
      <p class="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
        {{ insights.diaCritico.dia }}
      </p>
      <span class="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
        <strong>{{ insights.diaCritico.casos }}</strong> jornadas abiertas detectadas
      </span>
    </div>

    <!-- Tarjeta 2: Sucursal con Mayor Desvío -->
    <div class="inspira-card p-3.5 border-l-4 border-amber-500 bg-amber-500/5 hover:bg-amber-500/10 transition-colors">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
          <Store class="w-3.5 h-3.5 text-amber-500" />
          Top Sucursal Desviada
        </span>
        <span class="text-[10px] font-mono bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded font-bold border border-amber-500/20">
          {{ insights.sucursalCritica.zona }}
        </span>
      </div>
      <p class="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
        {{ insights.sucursalCritica.sucursal }}
      </p>
      <span class="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
        <strong>{{ insights.sucursalCritica.casos }}</strong> casos ({{ insights.sucursalCritica.pct }}% país)
      </span>
    </div>

    <!-- Tarjeta 3: Supervisor con Mayor Desvío -->
    <div class="inspira-card p-3.5 border-l-4 border-indigo-500 bg-indigo-500/5 hover:bg-indigo-500/10 transition-colors">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
          <UserCheck class="w-3.5 h-3.5 text-indigo-500" />
          Supervisor con Mayor Desvío
        </span>
        <span class="text-[10px] font-mono bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded font-bold border border-indigo-500/20">
          {{ insights.supervisorCritico.zona }}
        </span>
      </div>
      <p class="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
        {{ insights.supervisorCritico.supervisor }}
      </p>
      <span class="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
        <strong>{{ insights.supervisorCritico.casos }}</strong> omisiones bajo su gestión
      </span>
    </div>

    <!-- Tarjeta 4: Reincidentes y Diagnóstico -->
    <div class="inspira-card p-3.5 border-l-4 border-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
          <Repeat class="w-3.5 h-3.5 text-emerald-500" />
          Concentración Reincidente
        </span>
        <span class="text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded font-bold border border-emerald-500/20">
          {{ insights.tasaReincidencia.pctCasos }}% de fallas
        </span>
      </div>
      <p class="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
        {{ insights.tasaReincidencia.colaboradoresReincidentes }} personas reincidentes
      </p>
      <span class="text-[11px] text-zinc-500 truncate block mt-0.5" :title="insights.diagnosticoPredominante.tipo">
        Tipo: {{ insights.diagnosticoPredominante.tipo }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlertOctagon, Store, UserCheck, Repeat } from 'lucide-vue-next'
import type { ExecutiveInsights } from '~/composables/useJornadasAbiertasProcessor'

defineProps<{
  insights: ExecutiveInsights
}>()
</script>
