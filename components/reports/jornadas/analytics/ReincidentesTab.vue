<template>
  <div class="space-y-6 animate-fade-in select-none">
    <!-- Header de la Sección -->
    <div class="inspira-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-transparent border-rose-500/20">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-0.5">
          <Repeat class="w-3.5 h-3.5" />
          <span>Seguimiento de Comportamiento & Diagnóstico Técnico</span>
        </div>
        <h3 class="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
          Auditoría de Colaboradores Reincidentes & Fallas de Reloj
        </h3>
        <p class="text-xs text-zinc-500 max-w-2xl mt-0.5">
          Distingue si las jornadas abiertas corresponden a errores aislados o a colaboradores con múltiples omisiones semanales, clasificando si faltó la marca de entrada o de salida.
        </p>
      </div>

      <!-- Botones de Acción de Cabecera: Descargar Excel y Copiar Nómina -->
      <div class="flex items-center flex-wrap gap-2">
        <button
          type="button"
          @click="exportReincidentesToExcel"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-all cursor-pointer shadow-sm active:scale-95"
          title="Descargar tabla completa de reincidentes y su detalle a un archivo Excel"
        >
          <FileSpreadsheet class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Descargar Excel</span>
        </button>

        <button
          type="button"
          @click="copyNominaToClipboard"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer shadow-sm active:scale-95"
          :class="copied ? 'text-emerald-600 border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40' : ''"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-500" />
          <Copy v-else class="w-3.5 h-3.5" />
          <span>{{ copied ? '¡Nómina Copiada!' : 'Copiar Nómina' }}</span>
        </button>
      </div>
    </div>

    <!-- Métricas Rápidas Interactivas (Hacer clic abre el modal flotante o filtra) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- 1. Total Personas con Fallas -->
      <div
        @click="openKpiModal('ALL')"
        class="inspira-card p-4 cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-md transition-all active:scale-[0.99] group relative"
        title="Clic para ver la lista completa de colaboradores con fallas"
      >
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Total Personas con Fallas</span>
          <span class="text-[10px] text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-200 flex items-center gap-0.5 font-medium transition-colors">
            Ver detalle <ArrowUpRight class="w-3 h-3" />
          </span>
        </div>
        <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
          {{ data.length }} <span class="text-xs font-normal text-zinc-400">personas</span>
        </p>
        <div class="flex items-center justify-between mt-0.5">
          <span class="text-xs text-zinc-500">Colaboradores con fallas ({{ totalCasosJornadas }} jornadas)</span>
        </div>
      </div>

      <!-- 2. Reincidentes (2+ Veces) -->
      <div
        @click="openKpiModal('REINCIDENTE')"
        class="inspira-card p-4 cursor-pointer hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md transition-all active:scale-[0.99] group relative"
        title="Clic para ver los colaboradores reincidentes (2 o más omisiones)"
      >
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Reincidentes (2+ Veces)</span>
          <span class="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-0.5 font-medium group-hover:underline transition-colors">
            Ver {{ reincidentesCount }} colaboradores <ArrowUpRight class="w-3 h-3" />
          </span>
        </div>
        <p class="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
          {{ reincidentesCount }} colaboradores
        </p>
        <div class="flex items-center justify-between mt-0.5">
          <span class="text-xs text-zinc-500">Representan {{ casosReincidentes }} jornadas</span>
          <span
            @click.stop="openKpiModal('REINCIDENTES_SIN_AMONESTAR')"
            class="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
            title="Ver los colaboradores reincidentes que tienen fallas pero no tienen amonestación en Col K"
          >
            {{ reincidentesSinAmonestarCount }} sin amonestar
          </span>
        </div>
      </div>

      <!-- 3. Casos Críticos (3+ Veces) -->
      <div
        @click="openKpiModal('CRITICO')"
        class="inspira-card p-4 cursor-pointer hover:border-rose-400 dark:hover:border-rose-600 hover:shadow-md transition-all active:scale-[0.99] group relative"
        title="Clic para ver los casos críticos (3 o más omisiones)"
      >
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Casos Críticos (3+ Veces)</span>
          <span class="text-[10px] text-rose-600 dark:text-rose-400 flex items-center gap-0.5 font-medium group-hover:underline transition-colors">
            Ver {{ criticosCount }} críticos <ArrowUpRight class="w-3 h-3" />
          </span>
        </div>
        <p class="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
          {{ criticosCount }} colaboradores
        </p>
        <span class="text-xs text-zinc-500">Requieren amonestación / capacitación</span>
      </div>

      <!-- 4. Criterio Disciplinario: SÍ AMONESTAR (Columna K) -->
      <div
        @click="openKpiModal('SI_AMONESTAR')"
        class="inspira-card p-4 cursor-pointer border-l-4 border-l-rose-500 hover:border-rose-400 dark:hover:border-rose-600 hover:shadow-md transition-all active:scale-[0.99] group relative bg-rose-500/5 dark:bg-rose-950/20"
        title="Clic para ver los casos con SÍ AMONESTAR en Columna K"
      >
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
            <Gavel class="w-3.5 h-3.5 text-rose-500" />
            Sí Amonestar (Col K)
          </span>
          <span class="text-[10px] text-rose-600 dark:text-rose-400 flex items-center gap-0.5 font-medium group-hover:underline transition-colors">
            Ver {{ siAmonestarCasosCount }} casos <ArrowUpRight class="w-3 h-3" />
          </span>
        </div>
        <p class="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
          {{ siAmonestarCasosCount }} casos
        </p>
        <div class="flex items-center justify-between mt-0.5">
          <span class="text-xs text-zinc-500">{{ siAmonestarColabCount }} colaboradores exclusivos ({{ siAmonestarPct }}%)</span>
          <span v-if="noAmonestarCount > 0" class="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium font-sans">
            {{ noAmonestarCount }} no amonestar
          </span>
        </div>
      </div>
    </div>

    <!-- Filtros de Nivel y Buscador -->
    <div class="inspira-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <!-- Selector de Nivel y Estado Disciplinario -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        <button
          type="button"
          @click="selectedNivel = 'ALL'"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer"
          :class="[selectedNivel === 'ALL' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400']"
        >
          Todos ({{ data.length }})
        </button>
        <button
          type="button"
          @click="selectedNivel = 'REINCIDENTE'"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer"
          :class="[selectedNivel === 'REINCIDENTE' ? 'bg-amber-600 text-white shadow-sm' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400']"
        >
          Reincidentes ({{ reincidentesCount }})
        </button>
        <button
          type="button"
          @click="selectedNivel = 'CRITICO'"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer"
          :class="[selectedNivel === 'CRITICO' ? 'bg-rose-600 text-white shadow-sm' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400']"
        >
          Críticos ({{ criticosCount }})
        </button>
        <button
          type="button"
          @click="selectedNivel = 'SI_AMONESTAR'"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1"
          :class="[selectedNivel === 'SI_AMONESTAR' ? 'bg-rose-700 text-white shadow-sm ring-2 ring-rose-500/30' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100']"
        >
          <Gavel class="w-3 h-3 text-rose-500" />
          <span>Sí Amonestar ({{ siAmonestarCasosCount }} casos / {{ siAmonestarColabCount }} pers.)</span>
        </button>
        <button
          type="button"
          @click="selectedNivel = 'REINCIDENTES_SIN_AMONESTAR'"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1"
          :class="[selectedNivel === 'REINCIDENTES_SIN_AMONESTAR' ? 'bg-amber-700 text-white shadow-sm ring-2 ring-amber-500/30' : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60 hover:bg-amber-100']"
          title="Colaboradores con 2 o más omisiones que tienen diagnóstico de fallas pero no cuentan con amonestación en Col K"
        >
          <AlertTriangle class="w-3 h-3 text-amber-500" />
          <span>Reincidentes Sin Amonestar ({{ reincidentesSinAmonestarCount }})</span>
        </button>
        <button
          v-if="noAmonestarCount > 0"
          type="button"
          @click="selectedNivel = 'NO_AMONESTAR'"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1"
          :class="[selectedNivel === 'NO_AMONESTAR' ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100']"
        >
          <ShieldCheck class="w-3 h-3 text-emerald-500" />
          <span>No Amonestar ({{ noAmonestarCount }})</span>
        </button>
      </div>

      <!-- Buscador -->
      <div class="relative w-full sm:w-80">
        <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar por RUT, nombre, cargo, justificación..."
          class="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 transition-all"
        />
      </div>
    </div>

    <!-- Tabla Analítica Principal de Reincidentes -->
    <div class="inspira-card overflow-hidden">
      <div class="px-4 py-3 bg-[#2d1219] text-white font-bold text-xs flex items-center justify-between">
        <div class="flex items-center gap-2">
          <UserX class="w-4 h-4 text-rose-400" />
          <span>Detalle Individual de Colaboradores ({{ filteredList.length }} registros)</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-[11px] text-rose-200 font-normal hidden sm:inline">
            Haz clic en cualquier colaborador o en su N° de fallas para auditar
          </span>
          <span class="font-mono text-rose-300 text-xs font-bold">
            Clasificación Diagnóstica
          </span>
        </div>
      </div>

      <div class="overflow-auto max-h-[500px] relative">
        <table class="w-full text-xs border-separate border-spacing-0">
          <thead class="sticky top-0 z-20 shadow-md">
            <tr class="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[10px]">
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">RUT</th>
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Nombre Colaborador</th>
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Cargo (Col AT)</th>
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Sucursal</th>
              <th class="py-2.5 px-3 text-left border-b border-zinc-200 dark:border-zinc-700">Supervisor</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Zona</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">N° Fallas</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Diagnóstico Principal</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700 min-w-[170px]">Justificación (Col K)</th>
              <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Nivel</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
            <tr
              v-for="(row, idx) in filteredList"
              :key="idx"
              @click="openPersonDetail(row)"
              class="hover:bg-rose-50/40 dark:hover:bg-rose-950/30 transition-colors cursor-pointer group"
              :class="row.nivelReincidencia === 'CRÍTICO' ? 'bg-rose-50/20 dark:bg-rose-950/20' : ''"
              title="Haz clic para auditar las fechas y causas de las fallas de este colaborador"
            >
              <td class="py-2 px-3 text-left font-semibold text-brand-600 dark:text-brand-400 whitespace-nowrap group-hover:underline">
                {{ row.identificador }}
              </td>
              <td class="py-2 px-3 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                {{ row.nombreCompleto }}
              </td>
              <td class="py-2 px-3 text-left font-sans text-zinc-600 dark:text-zinc-400 truncate max-w-[140px]" :title="row.cargo">
                {{ row.cargo }}
              </td>
              <td class="py-2 px-3 text-left font-sans text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                {{ row.sucursal }}
              </td>
              <td class="py-2 px-3 text-left font-sans text-zinc-600 dark:text-zinc-400 truncate max-w-[150px]" :title="row.gestor">
                {{ row.gestor }}
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="getZonaBadge(row.zona)">
                  {{ row.zona }}
                </span>
              </td>
              <td class="py-2 px-3 text-center">
                <span
                  class="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-full font-bold text-xs shadow-xs transition-transform group-hover:scale-110"
                  :class="row.omisionesCount >= 3 ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800' : row.omisionesCount === 2 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800' : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'"
                >
                  {{ row.omisionesCount }}
                </span>
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold"
                  :class="getDiagBadge(row.diagnosticoPrincipal)"
                >
                  {{ row.diagnosticoPrincipal }}
                </span>
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <div class="inline-flex flex-col items-center max-w-[180px]">
                  <span
                    v-if="row.estadoAmonestacion === 'SÍ AMONESTAR'"
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 shadow-xs"
                    :title="row.justificacionResumen"
                  >
                    <Gavel class="w-3 h-3 text-rose-500 shrink-0" />
                    <span>SÍ AMONESTAR{{ row.casosSiAmonestarCount && row.casosSiAmonestarCount > 1 ? ` (${row.casosSiAmonestarCount} casos)` : '' }}</span>
                  </span>
                  <span
                    v-else-if="row.estadoAmonestacion === 'NO AMONESTAR'"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    :title="row.justificacionResumen"
                  >
                    <ShieldCheck class="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>NO AMONESTAR</span>
                  </span>
                  <span
                    v-else-if="row.estadoAmonestacion === 'OTRA JUSTIFICACIÓN'"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20"
                    :title="row.justificacionResumen"
                  >
                    <Info class="w-3 h-3 text-sky-500 shrink-0" />
                    <span class="truncate max-w-[110px]">{{ row.justificacionResumen || 'Justificado' }}</span>
                  </span>
                  <span
                    v-else
                    class="text-[10px] text-zinc-300 dark:text-zinc-600"
                  >
                    —
                  </span>

                  <span
                    v-if="(row.estadoAmonestacion === 'SÍ AMONESTAR' || row.estadoAmonestacion === 'NO AMONESTAR') && row.justificacionResumen"
                    class="text-[9px] text-zinc-500 dark:text-zinc-400 truncate max-w-[160px] mt-0.5 leading-tight font-sans"
                    :title="row.justificacionResumen"
                  >
                    {{ row.justificacionResumen }}
                  </span>
                </div>
              </td>
              <td class="py-2 px-3 text-center whitespace-nowrap">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold"
                  :class="getNivelBadge(row.nivelReincidencia)"
                >
                  {{ row.nivelReincidencia }}
                </span>
              </td>
            </tr>
            <tr v-if="filteredList.length === 0">
              <td colspan="10" class="py-12 text-center text-xs text-zinc-400 font-sans">
                No se encontraron colaboradores para el filtro seleccionado.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ============================================================== -->
    <!-- MODAL 1: TABLA FLOTANTE DE INDICADORES KPI SUPERIORES (Teleport) -->
    <!-- ============================================================== -->
    <Teleport to="body">
      <div
        v-if="isKpiModalOpen"
        class="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
      >
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity" @click="closeKpiModal"></div>

        <!-- Contenedor Modal -->
        <div class="relative w-full max-w-5xl max-h-[88vh] flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10 animate-scale-up">
          <!-- Cabecera del Modal -->
          <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-950">
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center shadow-inner"
                :class="kpiModalConfig.iconBg"
              >
                <component :is="kpiModalConfig.icon" class="w-5 h-5 text-white" />
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                    {{ kpiModalConfig.title }}
                  </h3>
                  <span class="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                    {{ kpiFilteredList.length }} colaboradores
                  </span>
                </div>
                <p class="text-xs text-zinc-500 mt-0.5">
                  {{ kpiModalConfig.subtitle }}
                </p>
              </div>
            </div>

            <!-- Botones de Acción de Cabecera Modal -->
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="copyKpiTableToClipboard"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Copiar lista al portapapeles"
              >
                <Check v-if="kpiCopied" class="w-3.5 h-3.5 text-emerald-500" />
                <Copy v-else class="w-3.5 h-3.5" />
                <span>{{ kpiCopied ? '¡Copiado!' : 'Copiar' }}</span>
              </button>

              <button
                type="button"
                @click="exportKpiModalToExcel"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Exportar estos registros a Excel"
              >
                <Download class="w-3.5 h-3.5" />
                <span>Exportar Excel</span>
              </button>

              <button
                type="button"
                @click="closeKpiModal"
                class="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Buscador y Filtros del Modal -->
          <div class="px-6 py-2.5 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2 flex-1 max-w-md">
              <div class="relative flex-1">
                <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  v-model="kpiSearchQuery"
                  type="text"
                  placeholder="Buscar por RUT, nombre o supervisor..."
                  class="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <!-- Botón Toggle Filtros de Columna -->
              <button
                type="button"
                @click="kpiShowColFilters = !kpiShowColFilters"
                class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                :class="[
                  kpiShowColFilters
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:text-zinc-900'
                ]"
                :title="kpiShowColFilters ? 'Ocultar filtros por columna' : 'Mostrar filtros por columna'"
              >
                <Filter class="w-3.5 h-3.5" />
                <span>Filtros Columna</span>
                <span
                  v-if="kpiActiveFiltersCount > 0"
                  class="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white font-mono"
                >
                  {{ kpiActiveFiltersCount }}
                </span>
              </button>

              <!-- Botón Limpiar Filtros -->
              <button
                v-if="kpiActiveFiltersCount > 0"
                type="button"
                @click="clearKpiFilters"
                class="px-2 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Restablecer filtros"
              >
                <RotateCcw class="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            </div>

            <span class="text-[11px] text-zinc-400 font-mono">
              Mostrando {{ kpiFilteredList.length }} de {{ kpiBaseData.length }} registros
            </span>
          </div>

          <!-- Tabla del Modal KPI -->
          <div class="flex-1 overflow-auto max-h-[55vh] p-0 relative">
            <table class="w-full text-left text-xs border-separate border-spacing-0">
              <thead class="sticky top-0 z-20 shadow-sm">
                <tr class="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[10px]">
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700 min-w-[100px]">RUT</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700 min-w-[160px]">Nombre Colaborador</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700 min-w-[130px]">Cargo</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700 min-w-[130px]">Sucursal</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700 min-w-[140px]">Supervisor</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700 min-w-[90px]">Zona</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700 min-w-[80px]">N° Fallas</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700 min-w-[140px]">Diagnóstico</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700 min-w-[160px]">Criterio Col K</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700 min-w-[80px]">Acción</th>
                </tr>

                <!-- Fila de filtros por columna -->
                <tr
                  v-if="kpiShowColFilters"
                  class="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-700/80 normal-case tracking-normal text-[11px]"
                >
                  <!-- RUT -->
                  <th class="py-1.5 px-2">
                    <input
                      v-model="kpiColFilters.rut"
                      type="text"
                      placeholder="Filtrar..."
                      class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
                      :class="kpiColFilters.rut ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20' : 'border-zinc-200 dark:border-zinc-700'"
                    />
                  </th>

                  <!-- Nombre -->
                  <th class="py-1.5 px-2">
                    <input
                      v-model="kpiColFilters.nombre"
                      type="text"
                      placeholder="Filtrar..."
                      class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
                      :class="kpiColFilters.nombre ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20' : 'border-zinc-200 dark:border-zinc-700'"
                    />
                  </th>

                  <!-- Cargo -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.cargo"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer truncate"
                      :class="kpiColFilters.cargo ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todos ({{ kpiUniqueCargos.length }})</option>
                      <option v-for="c in kpiUniqueCargos" :key="c.val" :value="c.val">{{ c.label }}</option>
                    </select>
                  </th>

                  <!-- Sucursal -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.sucursal"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer truncate"
                      :class="kpiColFilters.sucursal ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todas ({{ kpiUniqueSucursales.length }})</option>
                      <option v-for="s in kpiUniqueSucursales" :key="s.val" :value="s.val">{{ s.label }}</option>
                    </select>
                  </th>

                  <!-- Supervisor -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.gestor"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer truncate"
                      :class="kpiColFilters.gestor ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todos ({{ kpiUniqueGestores.length }})</option>
                      <option v-for="g in kpiUniqueGestores" :key="g.val" :value="g.val">{{ g.label }}</option>
                    </select>
                  </th>

                  <!-- Zona -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.zona"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer truncate"
                      :class="kpiColFilters.zona ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todas</option>
                      <option v-for="z in kpiUniqueZonas" :key="z.val" :value="z.val">{{ z.label }}</option>
                    </select>
                  </th>

                  <!-- N° Fallas -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.fallas"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer"
                      :class="kpiColFilters.fallas ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todas</option>
                      <option value="CRITICO">>= 3 (Crítico)</option>
                      <option value="2">2 (Reincidente)</option>
                      <option value="1">1 (Ocasional)</option>
                    </select>
                  </th>

                  <!-- Diagnóstico -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.diagnostico"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer truncate"
                      :class="kpiColFilters.diagnostico ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todos</option>
                      <option v-for="d in kpiUniqueDiagnosticos" :key="d.val" :value="d.val">{{ d.label }}</option>
                    </select>
                  </th>

                  <!-- Criterio Amonestación (Col K) -->
                  <th class="py-1.5 px-2">
                    <select
                      v-model="kpiColFilters.amonestacion"
                      class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 cursor-pointer truncate"
                      :class="kpiColFilters.amonestacion ? 'border-rose-500 ring-1 ring-rose-500/20 bg-rose-50/20 font-semibold text-rose-600' : 'border-zinc-200 dark:border-zinc-700'"
                    >
                      <option value="">Todos</option>
                      <option v-for="a in kpiUniqueAmonestaciones" :key="a.val" :value="a.val">{{ a.label }}</option>
                    </select>
                  </th>

                  <!-- Acción reset -->
                  <th class="py-1.5 px-2 text-center">
                    <button
                      v-if="kpiActiveFiltersCount > 0"
                      type="button"
                      @click="clearKpiFilters"
                      class="p-1 rounded text-rose-500 hover:text-rose-700 hover:bg-rose-100 cursor-pointer"
                      title="Limpiar filtros"
                    >
                      <RotateCcw class="w-3.5 h-3.5 mx-auto" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
                <tr
                  v-for="(row, idx) in kpiFilteredList"
                  :key="idx"
                  class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <td class="py-2 px-4 text-left font-semibold text-brand-600 dark:text-brand-400 whitespace-nowrap">
                    {{ row.identificador }}
                  </td>
                  <td class="py-2 px-4 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    {{ row.nombreCompleto }}
                  </td>
                  <td class="py-2 px-4 text-left font-sans text-zinc-600 dark:text-zinc-400 truncate max-w-[130px]" :title="row.cargo">
                    {{ row.cargo }}
                  </td>
                  <td class="py-2 px-4 text-left font-sans text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    {{ row.sucursal }}
                  </td>
                  <td class="py-2 px-4 text-left font-sans text-zinc-600 dark:text-zinc-400 truncate max-w-[140px]" :title="row.gestor">
                    {{ row.gestor }}
                  </td>
                  <td class="py-2 px-4 text-center whitespace-nowrap">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold" :class="getZonaBadge(row.zona)">
                      {{ row.zona }}
                    </span>
                  </td>
                  <td class="py-2 px-4 text-center font-bold text-sm" :class="row.omisionesCount >= 3 ? 'text-rose-600' : row.omisionesCount === 2 ? 'text-amber-600' : 'text-zinc-600'">
                    {{ row.omisionesCount }}
                  </td>
                  <td class="py-2 px-4 text-center whitespace-nowrap">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold" :class="getDiagBadge(row.diagnosticoPrincipal)">
                      {{ row.diagnosticoPrincipal }}
                    </span>
                  </td>
                  <td class="py-2 px-4 text-center whitespace-nowrap">
                    <div class="inline-flex flex-col items-center max-w-[170px]">
                      <span
                        v-if="row.estadoAmonestacion && row.estadoAmonestacion !== 'SIN OBSERVACIÓN'"
                        class="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold inline-flex items-center gap-1"
                        :class="getAmonestacionBadgeClass(row.estadoAmonestacion)"
                        :title="row.justificacionResumen"
                      >
                        <Gavel v-if="row.estadoAmonestacion === 'SÍ AMONESTAR'" class="w-3 h-3 text-rose-500 shrink-0" />
                        <ShieldCheck v-else-if="row.estadoAmonestacion === 'NO AMONESTAR'" class="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>{{ row.estadoAmonestacion }}{{ row.estadoAmonestacion === 'SÍ AMONESTAR' && row.casosSiAmonestarCount && row.casosSiAmonestarCount > 1 ? ` (${row.casosSiAmonestarCount} casos)` : '' }}</span>
                      </span>
                      <span v-else class="text-[10px] text-zinc-300 dark:text-zinc-600">—</span>
                      <span v-if="row.justificacionResumen && (row.estadoAmonestacion === 'SÍ AMONESTAR' || row.estadoAmonestacion === 'NO AMONESTAR')" class="text-[9px] text-zinc-500 dark:text-zinc-400 truncate max-w-[150px] mt-0.5" :title="row.justificacionResumen">
                        {{ row.justificacionResumen }}
                      </span>
                    </div>
                  </td>
                  <td class="py-2 px-4 text-center whitespace-nowrap">
                    <button
                      type="button"
                      @click="openPersonDetail(row)"
                      class="px-2.5 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-100 transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye class="w-3 h-3" />
                      <span>Auditar</span>
                    </button>
                  </td>
                </tr>
                <tr v-if="kpiFilteredList.length === 0">
                  <td colspan="10" class="py-12 text-center text-zinc-400 text-xs font-sans">
                    No se encontraron colaboradores que coincidan con la búsqueda.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Footer del Modal KPI -->
          <div class="px-6 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 bg-zinc-50 dark:bg-zinc-950">
            <span>Haz clic en "Auditar" en cualquier fila para ver el desglose de fechas y causas específicas.</span>
            <button
              type="button"
              @click="closeKpiModal"
              class="px-4 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ============================================================== -->
    <!-- MODAL 2: EXPEDIENTE DE AUDITORÍA INDIVIDUAL (DRILL-DOWN DETALLADO) -->
    <!-- ============================================================== -->
    <Teleport to="body">
      <div
        v-if="isDetailModalOpen && selectedPerson"
        class="fixed inset-0 z-[100000] flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
      >
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity" @click="closePersonDetail"></div>

        <!-- Contenedor Modal -->
        <div class="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10 animate-scale-up">
          <!-- Cabecera de Ficha Individual -->
          <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between bg-gradient-to-r from-rose-500/10 via-zinc-100/50 dark:via-zinc-900 to-transparent">
            <div class="flex items-start gap-3">
              <div class="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0">
                {{ selectedPerson.nombreCompleto.charAt(0) }}
              </div>
              <div>
                <div class="flex items-center flex-wrap gap-2">
                  <h3 class="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                    {{ selectedPerson.nombreCompleto }}
                  </h3>
                  <span class="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                    RUT: {{ selectedPerson.identificador }}
                  </span>
                  <span class="px-2 py-0.5 rounded-full text-xs font-bold" :class="getNivelBadge(selectedPerson.nivelReincidencia)">
                    {{ selectedPerson.nivelReincidencia }}
                  </span>
                </div>

                <div class="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  <span><strong class="text-zinc-700 dark:text-zinc-300">Cargo:</strong> {{ selectedPerson.cargo }}</span>
                  <span>•</span>
                  <span><strong class="text-zinc-700 dark:text-zinc-300">Sucursal:</strong> {{ selectedPerson.sucursal }}</span>
                  <span>•</span>
                  <span><strong class="text-zinc-700 dark:text-zinc-300">Supervisor:</strong> {{ selectedPerson.gestor }}</span>
                  <span>•</span>
                  <span><strong class="text-zinc-700 dark:text-zinc-300">Zona:</strong> {{ selectedPerson.zona }}</span>
                </div>
              </div>
            </div>

            <!-- Botones de Acción Ficha -->
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="copyPersonAuditToClipboard"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Copiar informe de este colaborador"
              >
                <Check v-if="personCopied" class="w-3.5 h-3.5 text-emerald-500" />
                <Copy v-else class="w-3.5 h-3.5" />
                <span>{{ personCopied ? '¡Ficha Copiada!' : 'Copiar Ficha' }}</span>
              </button>

              <button
                type="button"
                @click="closePersonDetail"
                class="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Resumen de Métricas de la Ficha -->
          <div class="px-6 py-3 bg-zinc-50/80 dark:bg-zinc-950/60 border-b border-zinc-100 dark:border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div class="flex items-center gap-2">
              <span class="text-zinc-400 font-semibold">Total Omisiones:</span>
              <span class="font-mono font-extrabold text-base" :class="selectedPerson.omisionesCount >= 3 ? 'text-rose-600' : 'text-amber-600'">
                {{ selectedPerson.omisionesCount }} jornadas abiertas
              </span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-zinc-400 font-semibold">Diagnóstico:</span>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold truncate max-w-[130px]" :class="getDiagBadge(selectedPerson.diagnosticoPrincipal)">
                {{ selectedPerson.diagnosticoPrincipal }}
              </span>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-zinc-400 font-semibold">Criterio Col K:</span>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1" :class="getAmonestacionBadgeClass(selectedPerson.estadoAmonestacion)">
                <Gavel v-if="selectedPerson.estadoAmonestacion === 'SÍ AMONESTAR'" class="w-3 h-3 text-rose-500" />
                <ShieldCheck v-else-if="selectedPerson.estadoAmonestacion === 'NO AMONESTAR'" class="w-3 h-3 text-emerald-500" />
                <span>{{ selectedPerson.estadoAmonestacion }}</span>
              </span>
            </div>
            <div class="flex items-center gap-2 text-zinc-500">
              <span class="text-zinc-400 font-semibold">Fechas:</span>
              <span class="font-mono font-medium truncate" :title="selectedPerson.fechas.join(', ')">{{ selectedPerson.fechas.join(', ') }}</span>
            </div>
          </div>

          <!-- Tabla de Detalle Falla por Falla (Día por Día) -->
          <div class="flex-1 overflow-auto max-h-[50vh] p-0 relative">
            <table class="w-full text-left text-xs border-separate border-spacing-0">
              <thead class="sticky top-0 z-20 shadow-sm">
                <tr class="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[10px]">
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700 w-12">#</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700">Fecha</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700">Turno Programado</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700">Marca Entrada</th>
                  <th class="py-2.5 px-4 text-center border-b border-zinc-200 dark:border-zinc-700">Marca Salida</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700 min-w-[170px]">Justificación (Col K)</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700">Diagnóstico Técnico & Causal</th>
                  <th class="py-2.5 px-4 text-left border-b border-zinc-200 dark:border-zinc-700">Sucursal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
                <tr
                  v-for="(falla, fIdx) in personFallasList"
                  :key="fIdx"
                  class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <td class="py-3 px-4 text-center text-zinc-400 font-bold">
                    {{ fIdx + 1 }}
                  </td>
                  <td class="py-3 px-4 text-left font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    <div class="flex items-center gap-1.5">
                      <Calendar class="w-3.5 h-3.5 text-zinc-400" />
                      <span>{{ falla.fecha }}</span>
                    </div>
                  </td>
                  <td class="py-3 px-4 text-left font-sans text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                    {{ falla.turno }}
                  </td>
                  <td class="py-3 px-4 text-center whitespace-nowrap">
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-bold"
                      :class="falla.entro && falla.entro !== 'NO REGISTRA' && falla.entro !== '-' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 font-bold'"
                    >
                      {{ falla.entro }}
                    </span>
                  </td>
                  <td class="py-3 px-4 text-center whitespace-nowrap">
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-bold"
                      :class="falla.salio && falla.salio !== 'NO REGISTRA' && falla.salio !== '-' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 font-bold'"
                    >
                      {{ falla.salio }}
                    </span>
                  </td>
                  <td class="py-3 px-4 text-left font-sans whitespace-nowrap">
                    <div class="space-y-0.5 max-w-[190px]">
                      <span
                        v-if="falla.estadoAmonestacion && falla.estadoAmonestacion !== 'SIN OBSERVACIÓN'"
                        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                        :class="getAmonestacionBadgeClass(falla.estadoAmonestacion)"
                      >
                        <Gavel v-if="falla.estadoAmonestacion === 'SÍ AMONESTAR'" class="w-3 h-3 text-rose-500 shrink-0" />
                        <ShieldCheck v-else-if="falla.estadoAmonestacion === 'NO AMONESTAR'" class="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>{{ falla.estadoAmonestacion }}</span>
                      </span>
                      <span v-else-if="!falla.justificado || falla.justificado.startsWith('Sin Justificar')" class="text-xs text-zinc-300 dark:text-zinc-600">—</span>
                      <p v-if="falla.justificado && !falla.justificado.startsWith('Sin Justificar')" class="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium truncate" :title="falla.justificado">
                        {{ falla.justificado }}
                      </p>
                    </div>
                  </td>
                  <td class="py-3 px-4 text-left font-sans">
                    <div class="space-y-0.5">
                      <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold" :class="getDiagBadge(falla.diagnostico)">
                        {{ falla.diagnostico }}
                      </span>
                      <p class="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 leading-snug">
                        {{ falla.explicacion }}
                      </p>
                    </div>
                  </td>
                  <td class="py-3 px-4 text-left font-sans text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    {{ falla.sucursal }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Footer del Modal Individual -->
          <div class="px-6 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 bg-zinc-50 dark:bg-zinc-950">
            <span class="text-[11px]">
              Expediente generado a partir del cruce de asistencia con marca de Permiso 'Ninguno' y JJ 'M'.
            </span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="closePersonDetail"
                class="px-4 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Repeat,
  UserX,
  Search,
  Copy,
  Check,
  FileSpreadsheet,
  Download,
  X,
  ArrowUpRight,
  Eye,
  Calendar,
  AlertTriangle,
  ShieldAlert,
  Users,
  Filter,
  RotateCcw,
  Gavel,
  ShieldCheck,
  Info
} from 'lucide-vue-next'
import ExcelJS from 'exceljs'
import saveAs from 'file-saver'
import {
  classifyJustificacionColK,
  type ReincidenteAnalytics,
  type ReincidenteFallaDetalle,
  type AsistenciaRecord,
  type DotacionCleanRecord
} from '~/composables/useJornadasAbiertasProcessor'

const props = defineProps<{
  data: ReincidenteAnalytics[]
  asistenciaList?: AsistenciaRecord[]
  dotacionList?: DotacionCleanRecord[]
}>()

const searchQuery = ref('')
const selectedNivel = ref<'ALL' | 'REINCIDENTE' | 'CRITICO' | 'SI_AMONESTAR' | 'NO_AMONESTAR' | 'REINCIDENTES_SIN_AMONESTAR'>('ALL')
const copied = ref(false)

// Estados de Modal KPI
const isKpiModalOpen = ref(false)
const kpiModalType = ref<'ALL' | 'REINCIDENTE' | 'CRITICO' | 'SI_AMONESTAR' | 'NO_AMONESTAR' | 'REINCIDENTES_SIN_AMONESTAR'>('ALL')
const kpiSearchQuery = ref('')
const kpiCopied = ref(false)
const kpiShowColFilters = ref(true)

// Filtros por columna para Modal KPI
const kpiColFilters = ref({
  rut: '',
  nombre: '',
  cargo: '',
  sucursal: '',
  gestor: '',
  zona: '',
  fallas: '',
  diagnostico: '',
  amonestacion: ''
})

const kpiActiveFiltersCount = computed(() => {
  let count = 0
  if (kpiSearchQuery.value.trim()) count++
  for (const k of Object.keys(kpiColFilters.value) as (keyof typeof kpiColFilters.value)[]) {
    if (kpiColFilters.value[k] && kpiColFilters.value[k].trim()) count++
  }
  return count
})

const clearKpiFilters = () => {
  kpiSearchQuery.value = ''
  kpiColFilters.value = {
    rut: '',
    nombre: '',
    cargo: '',
    sucursal: '',
    gestor: '',
    zona: '',
    fallas: '',
    diagnostico: '',
    amonestacion: ''
  }
}

// Estados de Modal Expediente Individual
const isDetailModalOpen = ref(false)
const selectedPerson = ref<ReincidenteAnalytics | null>(null)
const personCopied = ref(false)

// Lista principal filtrada
const filteredList = computed(() => {
  let list = props.data

  if (selectedNivel.value === 'REINCIDENTE') {
    list = list.filter(r => r.omisionesCount >= 2)
  } else if (selectedNivel.value === 'CRITICO') {
    list = list.filter(r => r.omisionesCount >= 3)
  } else if (selectedNivel.value === 'SI_AMONESTAR') {
    list = list.filter(r => r.tieneSiAmonestar || r.estadoAmonestacion === 'SÍ AMONESTAR')
  } else if (selectedNivel.value === 'NO_AMONESTAR') {
    list = list.filter(r => r.tieneNoAmonestar || r.estadoAmonestacion === 'NO AMONESTAR')
  } else if (selectedNivel.value === 'REINCIDENTES_SIN_AMONESTAR') {
    list = list.filter(r => r.omisionesCount >= 2 && !r.tieneSiAmonestar && r.estadoAmonestacion !== 'SÍ AMONESTAR')
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    list = list.filter(r =>
      r.identificador.toLowerCase().includes(q) ||
      r.nombreCompleto.toLowerCase().includes(q) ||
      r.sucursal.toLowerCase().includes(q) ||
      r.gestor.toLowerCase().includes(q) ||
      r.cargo.toLowerCase().includes(q) ||
      (r.justificacionResumen && r.justificacionResumen.toLowerCase().includes(q)) ||
      (r.estadoAmonestacion && r.estadoAmonestacion.toLowerCase().includes(q))
    )
  }

  return list
})

const reincidentesCount = computed(() =>
  props.data.filter(r => r.omisionesCount >= 2).length
)

const criticosCount = computed(() =>
  props.data.filter(r => r.omisionesCount >= 3).length
)

const casosReincidentes = computed(() =>
  props.data.filter(r => r.omisionesCount >= 2).reduce((acc, curr) => acc + curr.omisionesCount, 0)
)

const totalCasosJornadas = computed(() =>
  props.data.reduce((acc, curr) => acc + (curr.omisionesCount || 0), 0)
)

const siAmonestarCasosCount = computed(() =>
  props.data.reduce((acc, curr) => acc + (curr.casosSiAmonestarCount || (curr.tieneSiAmonestar ? 1 : 0)), 0)
)

const siAmonestarColabCount = computed(() =>
  props.data.filter(r => r.tieneSiAmonestar || r.estadoAmonestacion === 'SÍ AMONESTAR').length
)

const reincidentesSinAmonestarCount = computed(() =>
  props.data.filter(r => r.omisionesCount >= 2 && !r.tieneSiAmonestar && r.estadoAmonestacion !== 'SÍ AMONESTAR').length
)

const siAmonestarCount = siAmonestarCasosCount

const noAmonestarCount = computed(() =>
  props.data.filter(r => r.tieneNoAmonestar || r.estadoAmonestacion === 'NO AMONESTAR').length
)

const siAmonestarPct = computed(() => {
  if (!props.data || props.data.length === 0) return 0
  return Math.round((siAmonestarColabCount.value / props.data.length) * 100)
})

// Configuración del Modal KPI
const kpiModalConfig = computed(() => {
  if (kpiModalType.value === 'CRITICO') {
    return {
      title: 'Casos Críticos de Alta Reincidencia (3+ Fallas)',
      subtitle: 'Colaboradores con 3 o más omisiones de reloj en la semana. Requieren amonestación formal o reinducción.',
      badge: 'Nivel Crítico',
      icon: ShieldAlert,
      iconBg: 'bg-rose-600'
    }
  }
  if (kpiModalType.value === 'REINCIDENTE') {
    return {
      title: 'Colaboradores Reincidentes (2+ Fallas)',
      subtitle: 'Colaboradores con 2 o más omisiones de reloj control. Representan el núcleo de reincidencia semanal.',
      badge: 'Nivel Reincidente',
      icon: AlertTriangle,
      iconBg: 'bg-amber-600'
    }
  }
  if (kpiModalType.value === 'SI_AMONESTAR') {
    return {
      title: `Casos Exclusivos con Criterio SÍ AMONESTAR (${siAmonestarCasosCount.value} casos / ${siAmonestarColabCount.value} personas)`,
      subtitle: 'Colaboradores cuya justificación o instrucción de jefatura en planilla Columna K indica amonestación formal.',
      badge: 'Casos Exclusivos',
      icon: Gavel,
      iconBg: 'bg-rose-600'
    }
  }
  if (kpiModalType.value === 'REINCIDENTES_SIN_AMONESTAR') {
    return {
      title: `Reincidentes con Diagnóstico Sin Amonestar (${reincidentesSinAmonestarCount.value} colaboradores)`,
      subtitle: 'Colaboradores con 2 o más omisiones de reloj en la semana que tienen diagnóstico de fallas pero no cuentan con amonestación en Columna K.',
      badge: 'Fallas Sin Amonestar',
      icon: AlertTriangle,
      iconBg: 'bg-amber-600'
    }
  }
  if (kpiModalType.value === 'NO_AMONESTAR') {
    return {
      title: 'Colaboradores con Criterio NO AMONESTAR (Columna K)',
      subtitle: 'Colaboradores con incidencias justificadas o eximidas formalmente de sanción disciplinaria.',
      badge: 'No Amonestar',
      icon: ShieldCheck,
      iconBg: 'bg-emerald-600'
    }
  }
  return {
    title: `Nómina Total de Personas con Jornadas Abiertas (${props.data.length} personas / ${totalCasosJornadas.value} jornadas)`,
    subtitle: 'Colaboradores que registran al menos una omisión de marcación en el período evaluado.',
    badge: 'Total Auditados',
    icon: Users,
    iconBg: 'bg-zinc-800'
  }
})

const kpiBaseData = computed(() => {
  let list = props.data
  if (kpiModalType.value === 'REINCIDENTE') {
    list = list.filter(r => r.omisionesCount >= 2)
  } else if (kpiModalType.value === 'CRITICO') {
    list = list.filter(r => r.omisionesCount >= 3)
  } else if (kpiModalType.value === 'SI_AMONESTAR') {
    list = list.filter(r => r.tieneSiAmonestar || r.estadoAmonestacion === 'SÍ AMONESTAR')
  } else if (kpiModalType.value === 'NO_AMONESTAR') {
    list = list.filter(r => r.tieneNoAmonestar || r.estadoAmonestacion === 'NO AMONESTAR')
  } else if (kpiModalType.value === 'REINCIDENTES_SIN_AMONESTAR') {
    list = list.filter(r => r.omisionesCount >= 2 && !r.tieneSiAmonestar && r.estadoAmonestacion !== 'SÍ AMONESTAR')
  }
  return list
})

const kpiUniqueSucursales = computed(() => {
  const map = new Map<string, number>()
  for (const r of kpiBaseData.value) {
    const s = (r.sucursal || '').trim()
    if (s) map.set(s, (map.get(s) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const kpiUniqueGestores = computed(() => {
  const map = new Map<string, number>()
  for (const r of kpiBaseData.value) {
    const g = (r.gestor || '').trim()
    if (g) map.set(g, (map.get(g) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const kpiUniqueCargos = computed(() => {
  const map = new Map<string, number>()
  for (const r of kpiBaseData.value) {
    const c = (r.cargo || '').trim()
    if (c) map.set(c, (map.get(c) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const kpiUniqueZonas = computed(() => {
  const map = new Map<string, number>()
  for (const r of kpiBaseData.value) {
    const z = (r.zona || '').trim()
    if (z) map.set(z, (map.get(z) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const kpiUniqueDiagnosticos = computed(() => {
  const map = new Map<string, number>()
  for (const r of kpiBaseData.value) {
    const d = (r.diagnosticoPrincipal || '').trim()
    if (d) map.set(d, (map.get(d) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const kpiUniqueAmonestaciones = computed(() => {
  const map = new Map<string, number>()
  for (const r of kpiBaseData.value) {
    const a = (r.estadoAmonestacion || 'SIN OBSERVACIÓN').trim()
    if (a) map.set(a, (map.get(a) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const kpiFilteredList = computed(() => {
  let list = kpiBaseData.value

  // 1. Buscador texto
  if (kpiSearchQuery.value.trim()) {
    const q = kpiSearchQuery.value.toLowerCase()
    list = list.filter(r =>
      r.identificador.toLowerCase().includes(q) ||
      r.nombreCompleto.toLowerCase().includes(q) ||
      r.sucursal.toLowerCase().includes(q) ||
      r.gestor.toLowerCase().includes(q) ||
      r.cargo.toLowerCase().includes(q) ||
      r.zona.toLowerCase().includes(q) ||
      r.diagnosticoPrincipal.toLowerCase().includes(q) ||
      (r.estadoAmonestacion && r.estadoAmonestacion.toLowerCase().includes(q)) ||
      (r.justificacionResumen && r.justificacionResumen.toLowerCase().includes(q))
    )
  }

  // 2. Filtro RUT
  if (kpiColFilters.value.rut.trim()) {
    const q = kpiColFilters.value.rut.toLowerCase().replace(/[.\-\s]/g, '')
    list = list.filter(r => r.identificador.toLowerCase().replace(/[.\-\s]/g, '').includes(q))
  }

  // 3. Filtro Nombre
  if (kpiColFilters.value.nombre.trim()) {
    const q = kpiColFilters.value.nombre.toLowerCase().trim()
    list = list.filter(r => r.nombreCompleto.toLowerCase().includes(q))
  }

  // 4. Filtro Cargo
  if (kpiColFilters.value.cargo) {
    list = list.filter(r => (r.cargo || '').trim() === kpiColFilters.value.cargo)
  }

  // 5. Filtro Sucursal
  if (kpiColFilters.value.sucursal) {
    list = list.filter(r => (r.sucursal || '').trim() === kpiColFilters.value.sucursal)
  }

  // 6. Filtro Supervisor
  if (kpiColFilters.value.gestor) {
    list = list.filter(r => (r.gestor || '').trim() === kpiColFilters.value.gestor)
  }

  // 7. Filtro Zona
  if (kpiColFilters.value.zona) {
    list = list.filter(r => (r.zona || '').trim() === kpiColFilters.value.zona)
  }

  // 8. Filtro Fallas
  if (kpiColFilters.value.fallas) {
    const f = kpiColFilters.value.fallas
    if (f === 'CRITICO') list = list.filter(r => r.omisionesCount >= 3)
    else if (f === '2') list = list.filter(r => r.omisionesCount === 2)
    else if (f === '1') list = list.filter(r => r.omisionesCount === 1)
  }

  // 9. Filtro Diagnóstico
  if (kpiColFilters.value.diagnostico) {
    list = list.filter(r => (r.diagnosticoPrincipal || '').trim() === kpiColFilters.value.diagnostico)
  }

  // 10. Filtro Amonestación (Col K)
  if (kpiColFilters.value.amonestacion) {
    list = list.filter(r => (r.estadoAmonestacion || 'SIN OBSERVACIÓN').trim() === kpiColFilters.value.amonestacion)
  }

  return list
})

const openKpiModal = (type: 'ALL' | 'REINCIDENTE' | 'CRITICO' | 'SI_AMONESTAR' | 'NO_AMONESTAR' | 'REINCIDENTES_SIN_AMONESTAR') => {
  kpiModalType.value = type
  clearKpiFilters()
  isKpiModalOpen.value = true
}

const closeKpiModal = () => {
  isKpiModalOpen.value = false
}

// Modal Detalle Individual (Drill-Down)
const openPersonDetail = (person: ReincidenteAnalytics) => {
  selectedPerson.value = person
  isDetailModalOpen.value = true
}

const closePersonDetail = () => {
  isDetailModalOpen.value = false
  selectedPerson.value = null
}

// Extraer el listado de fallas para la persona seleccionada
const personFallasList = computed<ReincidenteFallaDetalle[]>(() => {
  if (!selectedPerson.value) return []

  // 1. Si ya viene precalculado en fallasDetalle
  if (selectedPerson.value.fallasDetalle && selectedPerson.value.fallasDetalle.length > 0) {
    return selectedPerson.value.fallasDetalle
  }

  // 2. Fallback buscando directamente en props.asistenciaList si estuviera disponible
  if (props.asistenciaList && props.asistenciaList.length > 0) {
    const rut = selectedPerson.value.identificador
    const openRows = props.asistenciaList.filter(a => a.identificador === rut && a.esJornadaAbierta)
    return openRows.map(r => {
      const hasEntro = !!r.entro && r.entro.trim() !== '' && r.entro !== '-'
      const hasSalio = !!r.salio && r.salio.trim() !== '' && r.salio !== '-'
      let diag = 'Marca Incompleta'
      let exp = 'Jornada abierta con omisión de marcación obligatoria.'
      if (hasEntro && !hasSalio) {
        diag = 'Entró sin Salida'
        exp = `Registró ingreso a las ${r.entro}, pero omitió registrar su salida al finalizar turno.`
      } else if (!hasEntro && hasSalio) {
        diag = 'Salió sin Entrada'
        exp = `Registró salida a las ${r.salio}, sin haber registrado previamente su marca de entrada.`
      } else if (hasEntro && hasSalio) {
        diag = 'Falla en Colación'
        exp = 'Registró entrada y salida de turno, pero omitió marca intermedia de colación.'
      }

      const justClass = classifyJustificacionColK(r.justificado)
      return {
        fecha: r.fecha || 'Sin Fecha',
        turno: r.turno || 'Sin Turno',
        entro: r.entro || 'NO REGISTRA',
        salio: r.salio || 'NO REGISTRA',
        atraso: r.atraso || '-',
        justificado: r.justificado || 'No justificado',
        adelanto: r.adelanto || '-',
        diagnostico: diag,
        explicacion: exp,
        sucursal: r.sucursal || selectedPerson.value!.sucursal,
        gestor: r.gestor || selectedPerson.value!.gestor,
        zona: r.zona || selectedPerson.value!.zona,
        estadoAmonestacion: justClass.estado
      }
    })
  }

  // 3. Fallback a partir de las fechas
  return selectedPerson.value.fechas.map((fecha, idx) => ({
    fecha,
    turno: 'Turno Regular',
    entro: 'NO REGISTRA',
    salio: 'NO REGISTRA',
    atraso: '-',
    justificado: selectedPerson.value!.justificacionesDetalle?.[idx] || selectedPerson.value!.justificacionResumen || 'No justificado',
    adelanto: '-',
    diagnostico: selectedPerson.value!.diagnosticos[idx] || selectedPerson.value!.diagnosticoPrincipal,
    explicacion: 'Omisión detectada en reloj control para esta jornada laboral.',
    sucursal: selectedPerson.value!.sucursal,
    gestor: selectedPerson.value!.gestor,
    zona: selectedPerson.value!.zona,
    estadoAmonestacion: selectedPerson.value!.estadoAmonestacion || 'SIN OBSERVACIÓN'
  }))
})

// Badges
const getZonaBadge = (zona: string) => {
  const map: Record<string, string> = {
    'NORTE': 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    'SANTIAGO': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    'CENTRO SUR': 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    'SUR': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
  }
  return map[zona] || 'bg-zinc-100 text-zinc-600'
}

const getDiagBadge = (diag: string) => {
  if (diag.includes('Entró sin Salida')) {
    return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
  }
  if (diag.includes('Salió sin Entrada')) {
    return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
  }
  if (diag.includes('Colación')) {
    return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20'
  }
  return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
}

const getNivelBadge = (nivel: string) => {
  if (nivel === 'CRÍTICO') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-bold'
  if (nivel === 'REINCIDENTE') return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-semibold'
  return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
}

const getAmonestacionBadgeClass = (estado?: string) => {
  if (estado === 'SÍ AMONESTAR') {
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold'
  }
  if (estado === 'NO AMONESTAR') {
    return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold'
  }
  if (estado === 'OTRA JUSTIFICACIÓN') {
    return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20'
  }
  return 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
}

// Copiar tabla al portapapeles
const copyNominaToClipboard = async () => {
  if (filteredList.value.length === 0) return

  const headers = ['RUT', 'Nombre Completo', 'Cargo', 'Sucursal', 'Supervisor', 'Zona', 'Total Omisiones', 'Diagnostico', 'Criterio Amonestación (Col K)', 'Observación Justificado', 'Nivel', 'Fechas'].join('\t')
  const rows = filteredList.value.map(r =>
    [
      r.identificador,
      r.nombreCompleto,
      r.cargo,
      r.sucursal,
      r.gestor,
      r.zona,
      r.omisionesCount,
      r.diagnosticoPrincipal,
      r.estadoAmonestacion === 'SIN OBSERVACIÓN' ? '' : (r.estadoAmonestacion || ''),
      r.justificacionResumen || '',
      r.nivelReincidencia,
      (r.fechas || []).join('; ')
    ].join('\t')
  ).join('\n')

  const tsv = `${headers}\n${rows}`
  try {
    await navigator.clipboard.writeText(tsv)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2500)
  } catch (err) {
    console.error('Error al copiar nómina:', err)
  }
}

// Copiar tabla de Modal KPI
const copyKpiTableToClipboard = async () => {
  if (kpiFilteredList.value.length === 0) return

  const headers = ['RUT', 'Nombre Completo', 'Cargo', 'Sucursal', 'Supervisor', 'Zona', 'Total Omisiones', 'Diagnostico', 'Criterio Amonestación (Col K)', 'Observación Justificado', 'Nivel'].join('\t')
  const rows = kpiFilteredList.value.map(r =>
    [
      r.identificador,
      r.nombreCompleto,
      r.cargo,
      r.sucursal,
      r.gestor,
      r.zona,
      r.omisionesCount,
      r.diagnosticoPrincipal,
      r.estadoAmonestacion === 'SIN OBSERVACIÓN' ? '' : (r.estadoAmonestacion || ''),
      r.justificacionResumen || '',
      r.nivelReincidencia
    ].join('\t')
  ).join('\n')

  const tsv = `${headers}\n${rows}`
  try {
    await navigator.clipboard.writeText(tsv)
    kpiCopied.value = true
    setTimeout(() => { kpiCopied.value = false }, 2500)
  } catch (err) {
    console.error('Error al copiar:', err)
  }
}

// Copiar Ficha de Colaborador
const copyPersonAuditToClipboard = async () => {
  if (!selectedPerson.value) return

  const p = selectedPerson.value
  let text = `EXPEDIENTE DE AUDITORÍA INDIVIDUAL\n`
  text += `=====================================\n`
  text += `Colaborador: ${p.nombreCompleto}\n`
  text += `RUT: ${p.identificador}\n`
  text += `Cargo: ${p.cargo}\n`
  text += `Sucursal: ${p.sucursal} | Zona: ${p.zona}\n`
  text += `Supervisor: ${p.gestor}\n`
  text += `Criterio Disciplinario (Col K): ${(p.estadoAmonestacion && p.estadoAmonestacion !== 'SIN OBSERVACIÓN') ? p.estadoAmonestacion : '-'}\n`
  if (p.justificacionResumen) {
    text += `Observación Justificación: ${p.justificacionResumen}\n`
  }
  text += `Nivel: ${p.nivelReincidencia} (${p.omisionesCount} fallas acumuladas)\n`
  text += `Diagnóstico Principal: ${p.diagnosticoPrincipal}\n\n`
  text += `DETALLE DE JORNADAS ABIERTAS:\n`
  text += `Fecha\tTurno\tEntrada\tSalida\tDiagnóstico\tJustificación (Col K)\tCriterio\tCausa\n`

  personFallasList.value.forEach((f) => {
    text += `${f.fecha}\t${f.turno}\t${f.entro}\t${f.salio}\t${f.diagnostico}\t${f.justificado || '-'}\t${(f.estadoAmonestacion && f.estadoAmonestacion !== 'SIN OBSERVACIÓN') ? f.estadoAmonestacion : '-'}\t${f.explicacion}\n`
  })

  try {
    await navigator.clipboard.writeText(text)
    personCopied.value = true
    setTimeout(() => { personCopied.value = false }, 2500)
  } catch (err) {
    console.error('Error al copiar ficha:', err)
  }
}

// Exportar Tabla de Reincidentes a Excel
const exportReincidentesToExcel = async () => {
  if (filteredList.value.length === 0) return

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'SmartReport Enterprise'
  workbook.created = new Date()

  const ws = workbook.addWorksheet('REINCIDENTES', { views: [{ showGridLines: true }] })
  ws.columns = [
    { header: 'RUT', key: 'rut', width: 14 },
    { header: 'Nombre Colaborador', key: 'nombre', width: 28 },
    { header: 'Cargo (Col AT)', key: 'cargo', width: 22 },
    { header: 'Sucursal', key: 'sucursal', width: 20 },
    { header: 'Supervisor', key: 'supervisor', width: 26 },
    { header: 'Zona', key: 'zona', width: 16 },
    { header: 'N° Fallas', key: 'fallas', width: 14 },
    { header: 'Diagnóstico Principal', key: 'diagnostico', width: 24 },
    { header: 'Criterio Disciplinario (Col K)', key: 'criterioAmonestacion', width: 26 },
    { header: 'Observación Justificado (Col K)', key: 'obsJustificado', width: 36 },
    { header: 'Nivel Reincidencia', key: 'nivel', width: 20 },
    { header: 'Fechas con Omisión', key: 'fechas', width: 34 }
  ]

  // Estilo Header
  const hRow = ws.getRow(1)
  hRow.height = 24
  for (let c = 1; c <= 12; c++) {
    const cell = hRow.getCell(c)
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE11D48' } }
    cell.alignment = { vertical: 'middle', horizontal: c >= 6 && c <= 9 ? 'center' : 'left' }
  }

  // Filas
  filteredList.value.forEach(r => {
    const row = ws.addRow({
      rut: r.identificador,
      nombre: r.nombreCompleto,
      cargo: r.cargo,
      sucursal: r.sucursal,
      supervisor: r.gestor,
      zona: r.zona,
      fallas: r.omisionesCount,
      diagnostico: r.diagnosticoPrincipal,
      criterioAmonestacion: (r.estadoAmonestacion === 'SIN OBSERVACIÓN' || !r.estadoAmonestacion) ? '' : r.estadoAmonestacion,
      obsJustificado: r.justificacionResumen || '',
      nivel: r.nivelReincidencia,
      fechas: (r.fechas || []).join(', ')
    })

    const cellCriterio = row.getCell(9)
    if (r.estadoAmonestacion === 'SÍ AMONESTAR') {
      cellCriterio.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
      cellCriterio.font = { bold: true, color: { argb: 'FF991B1B' } }
    } else if (r.estadoAmonestacion === 'NO AMONESTAR') {
      cellCriterio.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } }
      cellCriterio.font = { bold: true, color: { argb: 'FF065F46' } }
    }
  })

  // Hoja 2 con todas las fallas detalladas
  const wsDetalle = workbook.addWorksheet('DETALLE_OMISIONES', { views: [{ showGridLines: true }] })
  wsDetalle.columns = [
    { header: 'RUT', key: 'rut', width: 14 },
    { header: 'Nombre Colaborador', key: 'nombre', width: 28 },
    { header: 'Fecha Omisión', key: 'fecha', width: 16 },
    { header: 'Turno', key: 'turno', width: 18 },
    { header: 'Entrada', key: 'entro', width: 14 },
    { header: 'Salida', key: 'salio', width: 14 },
    { header: 'Diagnóstico', key: 'diagnostico', width: 22 },
    { header: 'Justificado (Columna K)', key: 'justificado', width: 34 },
    { header: 'Criterio Amonestación', key: 'criterio', width: 22 },
    { header: 'Explicación Causal', key: 'explicacion', width: 45 },
    { header: 'Sucursal', key: 'sucursal', width: 20 },
    { header: 'Supervisor', key: 'supervisor', width: 24 }
  ]

  const hDet = wsDetalle.getRow(1)
  hDet.height = 24
  for (let c = 1; c <= 12; c++) {
    const cell = hDet.getCell(c)
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9F1239' } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
  }

  filteredList.value.forEach(r => {
    const fallas = r.fallasDetalle || []
    fallas.forEach(f => {
      const row = wsDetalle.addRow({
        rut: r.identificador,
        nombre: r.nombreCompleto,
        fecha: f.fecha,
        turno: f.turno,
        entro: f.entro,
        salio: f.salio,
        diagnostico: f.diagnostico,
        justificado: (f.justificado && !f.justificado.startsWith('Sin Justificar')) ? f.justificado : '',
        criterio: (f.estadoAmonestacion === 'SIN OBSERVACIÓN' || !f.estadoAmonestacion) ? '' : f.estadoAmonestacion,
        explicacion: f.explicacion,
        sucursal: f.sucursal,
        supervisor: f.gestor
      })

      const cellCriterio = row.getCell(9)
      if (f.estadoAmonestacion === 'SÍ AMONESTAR') {
        cellCriterio.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
        cellCriterio.font = { bold: true, color: { argb: 'FF991B1B' } }
      } else if (f.estadoAmonestacion === 'NO AMONESTAR') {
        cellCriterio.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } }
        cellCriterio.font = { bold: true, color: { argb: 'FF065F46' } }
      }
    })
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const todayStr = new Date().toISOString().slice(0, 10)
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  saveAs(blob, `Reporte_Reincidentes_y_Diagnosticos_${todayStr}.xlsx`)
}

// Exportar Modal KPI a Excel
const exportKpiModalToExcel = async () => {
  if (kpiFilteredList.value.length === 0) return

  const workbook = new ExcelJS.Workbook()
  const ws = workbook.addWorksheet(kpiModalType.value, { views: [{ showGridLines: true }] })
  ws.columns = [
    { header: 'RUT', key: 'rut', width: 14 },
    { header: 'Nombre Colaborador', key: 'nombre', width: 28 },
    { header: 'Cargo', key: 'cargo', width: 22 },
    { header: 'Sucursal', key: 'sucursal', width: 20 },
    { header: 'Supervisor', key: 'supervisor', width: 26 },
    { header: 'Zona', key: 'zona', width: 16 },
    { header: 'N° Fallas', key: 'fallas', width: 14 },
    { header: 'Diagnóstico', key: 'diagnostico', width: 24 },
    { header: 'Criterio Amonestación (Col K)', key: 'criterio', width: 26 },
    { header: 'Observación Justificado', key: 'obs', width: 34 },
    { header: 'Nivel', key: 'nivel', width: 20 }
  ]

  const hRow = ws.getRow(1)
  hRow.height = 24
  for (let c = 1; c <= 11; c++) {
    const cell = hRow.getCell(c)
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }
    cell.alignment = { vertical: 'middle', horizontal: c >= 6 && c <= 8 ? 'center' : 'left' }
  }

  kpiFilteredList.value.forEach(r => {
    const row = ws.addRow({
      rut: r.identificador,
      nombre: r.nombreCompleto,
      cargo: r.cargo,
      sucursal: r.sucursal,
      supervisor: r.gestor,
      zona: r.zona,
      fallas: r.omisionesCount,
      diagnostico: r.diagnosticoPrincipal,
      criterio: (r.estadoAmonestacion === 'SIN OBSERVACIÓN' || !r.estadoAmonestacion) ? '' : r.estadoAmonestacion,
      obs: r.justificacionResumen || '',
      nivel: r.nivelReincidencia
    })

    const cellCriterio = row.getCell(9)
    if (r.estadoAmonestacion === 'SÍ AMONESTAR') {
      cellCriterio.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
      cellCriterio.font = { bold: true, color: { argb: 'FF991B1B' } }
    } else if (r.estadoAmonestacion === 'NO AMONESTAR') {
      cellCriterio.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } }
      cellCriterio.font = { bold: true, color: { argb: 'FF065F46' } }
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const todayStr = new Date().toISOString().slice(0, 10)
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  saveAs(blob, `Reporte_${kpiModalType.value}_${todayStr}.xlsx`)
}
</script>
