<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Barra Superior de Acciones de Resultados -->
    <div class="inspira-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-emerald-500/10 via-brand-500/10 to-transparent border-emerald-500/20">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-0.5">
          <Sparkles class="w-3.5 h-3.5" />
          <span>Procesamiento Finalizado con Éxito</span>
        </div>
        <h3 class="text-xl font-extrabold text-zinc-900 dark:text-white">
          Tablas Dinámicas de Jornadas Abiertas & Asistencia
        </h3>
        <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Cruce consolidado entre Dotación ({{ dotacionList.length }} registros) y Asistencia ({{ asistenciaList.length.toLocaleString('es-CL') }} registros).
        </p>
      </div>

      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="$emit('prev')"
          class="px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>Modificar Archivos</span>
        </button>

        <!-- Botón Guardar en Base de Datos (SQLite) -->
        <button
          type="button"
          @click="openSaveModal"
          :disabled="isSaving"
          class="px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 active:from-brand-700 rounded-xl transition-all shadow-md hover:shadow-glow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          title="Guardar esta ejecución y sus datos en la base de datos local SQLite"
        >
          <Database class="w-4 h-4" />
          <span>Guardar en Historial</span>
        </button>

        <!-- Botón Descargar Excel con 8 Hojas -->
        <button
          type="button"
          @click="handleExport"
          :disabled="isExporting"
          class="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 rounded-xl transition-all shadow-md hover:shadow-glow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          :title="isAnyFilterActive ? `Descargar libro Excel reflejando exactamente las ${activeDates.length} fechas y ${activeZones.length} zonas filtradas` : 'Descargar libro Excel consolidado completo'"
        >
          <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
          <FileSpreadsheet v-else class="w-4 h-4" />
          <span>{{ isExporting ? 'Generando Libro Excel...' : isAnyFilterActive ? `Descargar Excel (${activeDates.length}D · ${activeZones.length}Z)` : 'Descargar Excel' }}</span>
        </button>
      </div>
    </div>

    <!-- Panel Superior de Executive Insights (Alertas Inteligentes en Tiempo Real) -->
    <ExecutiveInsightsBanner :insights="executiveInsights" />

    <!-- Banner de Diagnóstico Operacional si Casos JA = 0 -->
    <div
      v-if="tdZonaData.table1.grandTotal === 0"
      class="inspira-card p-4 bg-sky-500/10 border border-sky-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-950 dark:text-sky-200 animate-fade-in"
    >
      <div class="flex items-start sm:items-center gap-3">
        <div class="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
          <Info class="w-4 h-4" />
        </div>
        <div class="space-y-0.5">
          <p class="font-bold text-sky-900 dark:text-sky-100 flex items-center gap-2">
            <span>Diagnóstico de Datos: 0 Jornadas Abiertas detectadas en este lote</span>
            <span class="text-[10px] font-mono px-2 py-0.5 bg-sky-500/20 text-sky-700 dark:text-sky-300 rounded-full font-semibold">Conforme / Sin marcas manuales 'M'</span>
          </p>
          <p class="text-[11px] text-sky-700 dark:text-sky-300">
            Se procesaron correctamente {{ tdZonaData.table2.grandTotal.toLocaleString('es-CL') }} turnos en {{ tdZonaData.dates.length }} fecha(s) ({{ tdZonaData.dates.join(', ') }}), sin ninguna omisión de salida regularizada con marca manual 'M'.
            <span v-if="tdZonaData.dates.length === 1" class="font-semibold block sm:inline mt-0.5 sm:mt-0">
              Nota: El archivo contiene únicamente 1 fecha. Si esperaba evaluar la semana completa (ej. 30-sept al 07-oct), verifique el rango de fechas al exportar desde el reloj control / GeoVictoria.
            </span>
          </p>
        </div>
      </div>
    </div>

    <!-- Pestañas de Selector de Vista Analítica -->
    <div class="flex items-center gap-2 border-b border-zinc-200/80 dark:border-zinc-800/80 pb-3 overflow-x-auto">
      <button
        type="button"
        @click="activeTab = 'td-zona'"
        class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2"
        :class="[
          activeTab === 'td-zona'
            ? 'bg-[#1b4d2e] text-white shadow-sm'
            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
        ]"
      >
        <TableProperties class="w-4 h-4" />
        <span>TD ZONA</span>
      </button>

      <button
        type="button"
        @click="activeTab = 'td-zona-sucursal'"
        class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2"
        :class="[
          activeTab === 'td-zona-sucursal'
            ? 'bg-[#0f4c5c] text-white shadow-sm'
            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
        ]"
      >
        <Layers class="w-4 h-4" />
        <span>TD ZONA-SUCURSAL</span>
      </button>

      <!-- Nueva Pestaña 1: Supervisores -->
      <button
        type="button"
        @click="activeTab = 'supervisores'"
        class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2"
        :class="[
          activeTab === 'supervisores'
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
        ]"
      >
        <UserCheck class="w-4 h-4" />
        <span>Gestión Supervisores</span>
      </button>

      <!-- Nueva Pestaña 2: Locales Críticos Pareto -->
      <button
        type="button"
        @click="activeTab = 'locales-criticos'"
        class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2"
        :class="[
          activeTab === 'locales-criticos'
            ? 'bg-amber-600 text-white shadow-sm'
            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
        ]"
      >
        <Store class="w-4 h-4" />
        <span>Locales Críticos (Pareto)</span>
      </button>

      <!-- Nueva Pestaña 3: Reincidentes y Diagnóstico -->
      <button
        type="button"
        @click="activeTab = 'reincidentes'"
        class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2"
        :class="[
          activeTab === 'reincidentes'
            ? 'bg-rose-600 text-white shadow-sm'
            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
        ]"
      >
        <Repeat class="w-4 h-4" />
        <span>Reincidentes & Diagnóstico</span>
      </button>

      <!-- Pestaña 4: Gráficos ECharts -->
      <button
        type="button"
        @click="activeTab = 'charts'"
        class="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2"
        :class="[
          activeTab === 'charts'
            ? 'bg-purple-600 text-white shadow-sm'
            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
        ]"
      >
        <BarChart3 class="w-4 h-4" />
        <span>Dashboards ECharts</span>
      </button>
    </div>

    <!-- Barra Superior de Filtros Dinámicos de Reporte (Fechas y Zonas) -->
    <div class="inspira-card p-3 sm:p-4 bg-zinc-50/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
      <div class="flex items-center gap-2.5 flex-wrap">
        <div class="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 mr-1">
          <Filter class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Filtros Dinámicos:</span>
        </div>

        <!-- Dropdown de Filtro de Columnas de Fecha -->
        <DateColumnFilterDropdown
          :all-dates="allDetectedDates"
          v-model="selectedDates"
          :asistencia-list="props.asistenciaList"
        />

        <!-- Dropdown de Filtro de Filas por Zona -->
        <ZoneFilterDropdown
          :all-zones="allDetectedZones"
          v-model="selectedZones"
          :asistencia-list="props.asistenciaList"
        />

        <!-- Preset Rápido: Días Consolidados (excluye feriados y días sin regularizar) -->
        <button
          v-if="hasConsolidatedPreset"
          type="button"
          @click="toggle5DaysPreset"
          class="px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border shadow-sm select-none"
          :class="is5DaysPresetActive
            ? 'bg-emerald-600 text-white border-emerald-600 shadow-emerald-500/20 shadow-md ring-2 ring-emerald-500/30'
            : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700/60'"
          :title="`Excluye ${holidayDates.length} feriado(s) marcados (F) en la GA${holidayDates.length ? ': ' + holidayDates.join(', ') : ''} y ${pendingDates.length} día(s) aún sin regularizar (sin ninguna marca JJ=M)${pendingDates.length ? ': ' + pendingDates.join(', ') : ''}`"
        >
          <Sparkles class="w-3.5 h-3.5" :class="is5DaysPresetActive ? 'text-amber-300' : 'text-emerald-500'" />
          <span>{{ is5DaysPresetActive ? `✓ ${consolidatedDates.length} Días Consolidados` : `Solo días consolidados (${consolidatedDates.length})` }}</span>
        </button>

        <!-- Botón Restablecer Filtros si hay alguno activo -->
        <button
          v-if="isAnyFilterActive"
          type="button"
          @click="resetFilters"
          class="px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-xl transition-all flex items-center gap-1 cursor-pointer border border-rose-200 dark:border-rose-900/50"
          title="Restablecer todas las fechas y zonas al 100%"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>Restablecer Filtros</span>
        </button>
      </div>

      <!-- Resumen Dinámico en Tiempo Real -->
      <div class="flex items-center gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
        <span class="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>
          <b>{{ tdZonaData.dates.length }}</b> fechas · <b>{{ tdZonaData.table1.rows.length }}</b> zonas |
          <b class="text-zinc-800 dark:text-zinc-200">{{ tdZonaData.table2.grandTotal.toLocaleString('es-CL') }}</b> turnos |
          <b :class="tdZonaData.table1.grandTotal > 0 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-emerald-600'">{{ tdZonaData.table1.grandTotal }} casos JA</b>
        </span>
      </div>
    </div>

    <!-- Aviso: el archivo trae más fechas que las evaluadas (ventana semanal) -->
    <div
      v-if="hiddenDatesCount > 0 && allDetectedDates.length > 8"
      class="inspira-card px-4 py-3 border border-sky-300/70 dark:border-sky-700/60 bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
    >
      <span>
        <b>Período evaluado:</b> {{ activeDates[0] }} al {{ activeDates[activeDates.length - 1] }} ({{ activeDates.length }} días).
        El archivo contiene <b>{{ allDetectedDates.length }} días</b> ({{ allDetectedDates[0] }} al {{ allDetectedDates[allDetectedDates.length - 1] }});
        los turnos y casos se suman por día, por lo que evaluar todo el archivo multiplica los totales.
      </span>
      <button
        type="button"
        @click="showAllDates"
        class="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap cursor-pointer"
      >
        Ver los {{ allDetectedDates.length }} días
      </button>
    </div>

    <!-- Aviso de calidad de datos: días sin regularizar incluidos en el cálculo -->
    <div
      v-if="pendingDates.length > 0 && pendingDates.some(d => activeDates.includes(d))"
      class="inspira-card px-4 py-3 border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
    >
      <span>
        <b>Atención:</b> {{ pendingDates.length }} día(s) del archivo ({{ pendingDates.join(', ') }}) no tienen ninguna salida manual (JJ = M) registrada todavía.
        Probablemente aún no se regularizan en el sistema. Se cuentan en la dotación con 0 casos, lo que <b>baja artificialmente la tasa</b>.
      </span>
      <button
        type="button"
        @click="selectedDates = activeDates.filter(d => !pendingDates.includes(d))"
        class="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 whitespace-nowrap cursor-pointer"
      >
        Excluir estos días
      </button>
    </div>

    <!-- VISTA 1: TD ZONA (Exacto a Captura 3) -->
    <div v-if="activeTab === 'td-zona'" class="space-y-8 animate-fade-in">
      <!-- Tabla 1: Casos de Jornadas Abiertas -->
      <div class="inspira-card overflow-hidden">
        <div class="px-4 py-3 bg-[#1b4d2e] text-white font-bold text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Calendar class="w-4 h-4" />
            <span>Cuenta de Grupo (Casos de Jornada Abierta por Fecha)</span>
          </div>
          <span class="font-mono text-emerald-200">Total General: {{ tdZonaData.table1.grandTotal }}</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-center border-collapse">
            <thead class="bg-[#1b4d2e]/90 text-white font-semibold">
              <tr>
                <th class="py-2.5 px-4 text-left">ZONA</th>
                <th v-for="d in tdZonaData.dates" :key="d" class="py-2.5 px-3 font-mono">{{ d }}</th>
                <th class="py-2.5 px-4 font-bold bg-[#143d24]">Total general</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-xs">
              <tr v-for="r in tdZonaData.table1.rows" :key="r.rowKey" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                <td class="py-2 px-4 text-left font-sans font-bold text-zinc-800 dark:text-zinc-200">{{ r.rowKey }}</td>
                <td v-for="d in tdZonaData.dates" :key="d" class="py-2 px-3">
                  <button
                    type="button"
                    @click="openAuditTDZonaCasos(r.rowKey, d)"
                    class="px-2.5 py-1 rounded-md hover:bg-emerald-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center min-w-[28px] group"
                    :title="`Auditar cálculo de ${r.dates[d] || 0} casos en ${r.rowKey} el ${d}`"
                  >
                    <span :class="r.dates[d] > 0 ? 'font-bold text-zinc-900 dark:text-white group-hover:text-emerald-500' : 'text-zinc-300 dark:text-zinc-600'">
                      {{ r.dates[d] || '-' }}
                    </span>
                  </button>
                </td>
                <td class="py-2 px-4 font-bold">
                  <button
                    type="button"
                    @click="openAuditTDZonaCasos(r.rowKey)"
                    class="w-full py-1 rounded-md hover:opacity-80 transition-all cursor-pointer font-mono"
                    :class="r.totalGeneral > 25 ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'"
                    :title="`Auditar cálculo semanal acumulado de ${r.totalGeneral} casos en ${r.rowKey}`"
                  >
                    {{ r.totalGeneral }}
                  </button>
                </td>
              </tr>
              <!-- Fila Total General -->
              <tr class="bg-zinc-100 dark:bg-zinc-800/80 font-bold border-t-2 border-zinc-300 dark:border-zinc-700">
                <td class="py-2.5 px-4 text-left font-sans">Total general</td>
                <td v-for="d in tdZonaData.dates" :key="d" class="py-2.5 px-3">
                  <button
                    type="button"
                    @click="openAuditTDZonaCasosTotalDate(d)"
                    class="px-2.5 py-1 rounded-md hover:bg-emerald-500/20 hover:scale-105 transition-all cursor-pointer text-zinc-900 dark:text-white font-bold inline-flex items-center justify-center min-w-[28px]"
                    :title="`Auditar total nacional de ${tdZonaData.table1.totalsPerDate[d] || 0} casos el ${d}`"
                  >
                    {{ tdZonaData.table1.totalsPerDate[d] || 0 }}
                  </button>
                </td>
                <td class="py-2.5 px-4 bg-[#143d24]">
                  <button
                    type="button"
                    @click="openAuditTDZonaCasosGrandTotal()"
                    class="w-full py-1 text-white font-bold hover:bg-emerald-700/60 rounded-md transition-all cursor-pointer font-mono"
                    :title="`Auditar gran total nacional de ${tdZonaData.table1.grandTotal} casos`"
                  >
                    {{ tdZonaData.table1.grandTotal }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tabla 2: Dotación Total / Registros por Fecha -->
      <div class="inspira-card overflow-hidden">
        <div class="px-4 py-3 bg-[#1b4d2e] text-white font-bold text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Users class="w-4 h-4" />
            <span>Cuenta de Grupo (Dotación Total / Registros de Turno)</span>
          </div>
          <span class="font-mono text-emerald-200">Total General: {{ tdZonaData.table2.grandTotal.toLocaleString('es-CL') }}</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-center border-collapse">
            <thead class="bg-[#1b4d2e]/90 text-white font-semibold">
              <tr>
                <th class="py-2.5 px-4 text-left">ZONA</th>
                <th v-for="d in tdZonaData.dates" :key="d" class="py-2.5 px-3 font-mono">{{ d }}</th>
                <th class="py-2.5 px-4 font-bold bg-[#143d24]">Total general</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-xs">
              <tr v-for="r in tdZonaData.table2.rows" :key="r.rowKey" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                <td class="py-2 px-4 text-left font-sans font-bold text-zinc-800 dark:text-zinc-200">{{ r.rowKey }}</td>
                <td v-for="d in tdZonaData.dates" :key="d" class="py-2 px-3">
                  <button
                    type="button"
                    @click="openAuditTDZonaDotacion(r.rowKey, d)"
                    class="px-2.5 py-1 rounded-md hover:bg-emerald-500/20 hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center min-w-[28px] text-zinc-800 dark:text-zinc-200"
                    :title="`Auditar dotación de ${r.dates[d] || 0} colaboradores en ${r.rowKey} el ${d}`"
                  >
                    {{ r.dates[d] || 0 }}
                  </button>
                </td>
                <td class="py-2 px-4 font-bold">
                  <button
                    type="button"
                    @click="openAuditTDZonaDotacion(r.rowKey)"
                    class="w-full py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:opacity-80 transition-all cursor-pointer font-mono"
                    :title="`Auditar dotación acumulada de ${r.totalGeneral.toLocaleString('es-CL')} turnos en ${r.rowKey}`"
                  >
                    {{ r.totalGeneral.toLocaleString('es-CL') }}
                  </button>
                </td>
              </tr>
              <!-- Fila Total General -->
              <tr class="bg-zinc-100 dark:bg-zinc-800/80 font-bold border-t-2 border-zinc-300 dark:border-zinc-700">
                <td class="py-2.5 px-4 text-left font-sans">Total general</td>
                <td v-for="d in tdZonaData.dates" :key="d" class="py-2.5 px-3">
                  <button
                    type="button"
                    @click="openAuditTDZonaDotacionTotalDate(d)"
                    class="px-2.5 py-1 rounded-md hover:bg-emerald-500/20 hover:scale-105 transition-all cursor-pointer text-zinc-900 dark:text-white font-bold inline-flex items-center justify-center min-w-[28px]"
                    :title="`Auditar dotación nacional de ${tdZonaData.table2.totalsPerDate[d] || 0} turnos el ${d}`"
                  >
                    {{ tdZonaData.table2.totalsPerDate[d] || 0 }}
                  </button>
                </td>
                <td class="py-2.5 px-4 bg-[#143d24]">
                  <button
                    type="button"
                    @click="openAuditTDZonaDotacionGrandTotal()"
                    class="w-full py-1 text-white font-bold hover:bg-emerald-700/60 rounded-md transition-all cursor-pointer font-mono"
                    :title="`Auditar total general nacional de ${tdZonaData.table2.grandTotal.toLocaleString('es-CL')} turnos`"
                  >
                    {{ tdZonaData.table2.grandTotal.toLocaleString('es-CL') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tabla 3: Tasa % de Jornadas Abiertas -->
      <div class="inspira-card overflow-hidden">
        <div class="px-4 py-3 bg-[#1b4d2e] text-white font-bold text-xs flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Percent class="w-4 h-4" />
            <span>Tasa de Incidencia % (Casos Abiertos / Dotación Total)</span>
          </div>
          <span class="font-mono text-emerald-200">Tasa Global: {{ (tdZonaData.table3.grandTotal * 100).toFixed(1) }}%</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs text-center border-collapse">
            <thead class="bg-[#1b4d2e]/90 text-white font-semibold">
              <tr>
                <th class="py-2.5 px-4 text-left">ZONA</th>
                <th v-for="d in tdZonaData.dates" :key="d" class="py-2.5 px-3 font-mono">{{ d }}</th>
                <th class="py-2.5 px-4 font-bold bg-[#143d24]">Total general</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-xs">
              <tr v-for="r in tdZonaData.table3.rows" :key="r.rowKey" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                <td class="py-2 px-4 text-left font-sans font-bold text-zinc-800 dark:text-zinc-200">{{ r.rowKey }}</td>
                <td v-for="d in tdZonaData.dates" :key="d" class="py-2 px-3">
                  <button
                    type="button"
                    @click="openAuditTDZonaTasa(r.rowKey, d)"
                    class="px-2 py-0.5 rounded-md hover:scale-105 transition-all cursor-pointer inline-flex items-center justify-center min-w-[36px]"
                    :class="getPctClass(r.dates[d])"
                    :title="`Auditar fórmula de tasa ${(r.dates[d] * 100).toFixed(1)}% en ${r.rowKey} el ${d}`"
                  >
                    {{ (r.dates[d] * 100).toFixed(1) }}%
                  </button>
                </td>
                <td class="py-2 px-4 font-bold">
                  <button
                    type="button"
                    @click="openAuditTDZonaTasa(r.rowKey)"
                    class="w-full py-1 rounded-md hover:opacity-80 transition-all cursor-pointer font-mono"
                    :class="r.totalGeneral >= 0.011 ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'"
                    :title="`Auditar fórmula de tasa semanal ${(r.totalGeneral * 100).toFixed(1)}% en ${r.rowKey}`"
                  >
                    {{ (r.totalGeneral * 100).toFixed(1) }}%
                  </button>
                </td>
              </tr>
              <!-- Fila Total General -->
              <tr class="bg-zinc-100 dark:bg-zinc-800/80 font-bold border-t-2 border-zinc-300 dark:border-zinc-700">
                <td class="py-2.5 px-4 text-left font-sans">Total general</td>
                <td v-for="d in tdZonaData.dates" :key="d" class="py-2.5 px-3">
                  <button
                    type="button"
                    @click="openAuditTDZonaTasaTotalDate(d)"
                    class="px-2 py-0.5 rounded-md hover:bg-emerald-500/20 hover:scale-105 transition-all cursor-pointer text-zinc-900 dark:text-white font-bold inline-flex items-center justify-center min-w-[36px]"
                    :title="`Auditar tasa nacional el ${d}`"
                  >
                    {{ ((tdZonaData.table3.totalsPerDate[d] || 0) * 100).toFixed(1) }}%
                  </button>
                </td>
                <td class="py-2.5 px-4 bg-[#143d24]">
                  <button
                    type="button"
                    @click="openAuditTDZonaTasaGrandTotal()"
                    class="w-full py-1 text-white font-bold hover:bg-emerald-700/60 rounded-md transition-all cursor-pointer font-mono"
                    title="Auditar tasa global de toda la empresa"
                  >
                    {{ (tdZonaData.table3.grandTotal * 100).toFixed(1) }}%
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- VISTA 2: TD ZONA-SUCURSAL (Con Filtros por Zona y Sucursal en Cada Tabla) -->
    <div v-if="activeTab === 'td-zona-sucursal'" class="space-y-6 animate-fade-in">
      <!-- Barra de Control Territorial y Sincronización Superior -->
      <div class="inspira-card p-3 sm:p-4 bg-zinc-50/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm">
        <div class="flex items-center gap-2.5 flex-wrap">
          <div class="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 mr-1">
            <SlidersHorizontal class="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Filtros TD Zona-Sucursal:</span>
          </div>

          <!-- Píldoras de Filtro Rápido por Zona -->
          <div class="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              @click="resetAllTDZonaSucursalFilters"
              class="px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer select-none"
              :class="!isTDZonaSucursalFiltered
                ? 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900 shadow-sm'
                : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'"
              title="Mostrar todas las zonas y sucursales sin restricciones"
            >
              Todas ({{ allDetectedZones.length }})
            </button>
            <button
              v-for="z in allDetectedZones"
              :key="z"
              type="button"
              @click="selectSingleZone(z)"
              class="px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer select-none flex items-center gap-1"
              :class="table1Zones.length === 1 && table1Zones[0] === z
                ? 'bg-teal-600 text-white shadow-sm ring-2 ring-teal-500/30'
                : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'"
              :title="`Aislar únicamente la Zona ${z} y todas sus sucursales`"
            >
              <span>{{ z }}</span>
              <span class="text-[9px] opacity-75">({{ (allSucursalesByZone[z] || []).length }})</span>
            </button>
          </div>

          <!-- Switch de Sincronización entre Casos y Dotación -->
          <button
            type="button"
            @click="syncTables = !syncTables"
            class="px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer select-none flex items-center gap-1.5 border"
            :class="syncTables
              ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-800/80 shadow-sm'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700 hover:text-zinc-700'"
            :title="syncTables ? 'Sincronización activa: filtrar en una tabla actualiza automáticamente la otra' : 'Sincronización desactivada: puedes aplicar filtros diferentes en cada tabla'"
          >
            <Link v-if="syncTables" class="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <Unlink v-else class="w-3.5 h-3.5 text-zinc-400" />
            <span>{{ syncTables ? 'Tablas Sincronizadas' : 'Filtros Independientes' }}</span>
          </button>

          <!-- Botón Restablecer si hay algún filtro en TD Zona-Sucursal -->
          <button
            v-if="isTDZonaSucursalFiltered"
            type="button"
            @click="resetAllTDZonaSucursalFilters"
            class="px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-lg transition-all flex items-center gap-1 cursor-pointer border border-rose-200 dark:border-rose-900/50"
            title="Restablecer filtros de TD ZONA-SUCURSAL a 100%"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span>Restablecer Filtros</span>
          </button>
        </div>

        <!-- Resumen Dinámico en Tiempo Real de TD ZONA-SUCURSAL -->
        <div class="flex items-center gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex-wrap">
          <span class="inline-block w-2 h-2 rounded-full bg-teal-500 animate-pulse"></span>
          <span>
            <b>{{ table1Zones.length }}</b> zonas · <b>{{ effectiveTable1Sucursales.length }}</b> sucursales |
            <b class="text-zinc-800 dark:text-zinc-200">{{ tdZonaSucursalData.table2Grand.toLocaleString('es-CL') }}</b> turnos |
            <b :class="tdZonaSucursalData.table1Grand > 0 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-emerald-600'">{{ tdZonaSucursalData.table1Grand }} casos JA</b> |
            <b class="text-teal-600 dark:text-teal-400">{{ (tdZonaSucursalData.table3Grand * 100).toFixed(1) }}% tasa</b>
          </span>
        </div>
      </div>

      <!-- Tabla 1 Sucursales: Casos Abiertos (Celeste) -->
      <div class="inspira-card overflow-hidden">
        <!-- Cabecera de Tabla 1 con Filtros de Zona y Sucursal Integrados -->
        <div class="px-4 py-3 bg-[#0f4c5c] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <Calendar class="w-4 h-4 text-teal-200 shrink-0" />
            <div>
              <span class="font-bold text-xs block">Cuenta de Grupo (Casos Abiertos por Sucursal)</span>
              <p class="text-[10px] text-teal-200/80 font-normal">
                Permiso: Ninguno · JJ: M · Cruce de dotación vigente
              </p>
            </div>
          </div>

          <!-- Filtros de Cabecera de Tabla 1 -->
          <div class="flex items-center gap-2 flex-wrap">
            <!-- Filtro de Zonas para Tabla 1 -->
            <ZoneFilterDropdown
              variant="teal"
              label="Zona:"
              :all-zones="allDetectedZones"
              v-model="table1Zones"
              :asistencia-list="props.asistenciaList"
            />

            <!-- Filtro de Sucursales para Tabla 1 (Permite buscar y seleccionar Viña del Mar, etc.) -->
            <SucursalFilterDropdown
              variant="teal"
              label="Sucursal:"
              :all-sucursales-by-zone="allSucursalesByZone"
              :all-sucursales="allSucursalesList"
              v-model="table1Sucursales"
              :asistencia-list="props.asistenciaList"
              :only-open-shifts="true"
            />

            <!-- Buscador Rápido de Sucursal -->
            <div class="relative">
              <Search class="w-3 h-3 text-white/50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="table1SearchQuery"
                type="text"
                placeholder="Buscar sucursal..."
                class="w-32 sm:w-40 pl-7 pr-6 py-1.5 text-[11px] bg-white/10 hover:bg-white/15 focus:bg-white/20 text-white placeholder:text-white/60 border border-white/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-300 transition-all"
              />
              <button
                v-if="table1SearchQuery"
                type="button"
                @click="table1SearchQuery = ''"
                class="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
              >
                <X class="w-3 h-3" />
              </button>
            </div>

            <!-- Botón Limpiar Filtro de Tabla 1 -->
            <button
              v-if="isTable1Filtered"
              type="button"
              @click="resetTable1Filters"
              class="px-2 py-1 text-[10px] font-bold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
              title="Restablecer filtros de Casos Abiertos"
            >
              <RotateCcw class="w-3 h-3" />
              <span>Limpiar</span>
            </button>

            <!-- Total General Destacado -->
            <div class="px-2.5 py-1 rounded-xl bg-black/25 border border-white/15 font-mono text-xs font-bold text-teal-100 flex items-center gap-1.5 shrink-0">
              <span class="text-[10px] text-teal-300/80 font-sans font-semibold">Total:</span>
              <span class="text-white text-sm font-extrabold">{{ tdZonaSucursalData.table1Grand }}</span>
            </div>
          </div>
        </div>

        <div v-if="tdZonaSucursalData.table1Rows.length > 0" class="overflow-x-auto max-h-[480px]">
          <table class="w-full text-xs text-center border-collapse">
            <thead class="sticky top-0 bg-[#0f4c5c] text-white font-semibold shadow-sm">
              <tr>
                <th class="py-2.5 px-4 text-left">ZONA</th>
                <th class="py-2.5 px-4 text-left">SUCURSAL</th>
                <th v-for="d in tdZonaSucursalData.dates" :key="d" class="py-2.5 px-3 font-mono">{{ d }}</th>
                <th class="py-2.5 px-4 font-bold bg-[#0a3642]">Total general</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-[11px]">
              <tr
                v-for="(r, idx) in tdZonaSucursalData.table1Rows"
                :key="idx"
                :class="[
                  r.isSubtotal
                    ? 'bg-sky-100 dark:bg-sky-950/60 font-bold text-sky-900 dark:text-sky-200 border-t border-sky-300'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                <td class="py-1.5 px-4 text-left font-sans font-semibold">{{ r.isSubtotal ? '' : r.zona }}</td>
                <td class="py-1.5 px-4 text-left font-sans" :class="r.isSubtotal ? 'font-bold' : ''">{{ r.sucursal }}</td>
                <td v-for="d in tdZonaSucursalData.dates" :key="d" class="py-1.5 px-3">
                  <button
                    type="button"
                    @click="openAuditSucursalCasos(r.zona, r.sucursal, d, r.isSubtotal)"
                    class="px-2 py-0.5 rounded hover:bg-sky-500/20 hover:scale-105 transition-all cursor-pointer font-mono inline-flex items-center justify-center min-w-[24px]"
                    :title="`Auditar ${r.dates[d] || 0} casos en ${r.sucursal} (${d})`"
                  >
                    {{ r.dates[d] || (r.isSubtotal ? 0 : '-') }}
                  </button>
                </td>
                <td class="py-1.5 px-4 font-bold">
                  <button
                    type="button"
                    @click="openAuditSucursalCasos(r.zona, r.sucursal, undefined, r.isSubtotal)"
                    class="px-2.5 py-0.5 rounded hover:bg-sky-500/20 hover:scale-105 transition-all cursor-pointer font-mono font-bold"
                    :title="`Auditar total semanal de ${r.totalGeneral} casos en ${r.sucursal}`"
                  >
                    {{ r.totalGeneral }}
                  </button>
                </td>
              </tr>
              <!-- Total General -->
              <tr class="bg-zinc-900 text-white font-bold">
                <td colspan="2" class="py-2.5 px-4 text-left font-sans">Total general</td>
                <td v-for="d in tdZonaSucursalData.dates" :key="d" class="py-2.5 px-3 font-mono">
                  <button
                    type="button"
                    @click="openAuditTDZonaCasosTotalDate(d)"
                    class="px-2 py-0.5 rounded hover:bg-white/20 transition-all cursor-pointer"
                    :title="`Auditar total nacional el ${d}`"
                  >
                    {{ tdZonaSucursalData.table1Totals[d] || 0 }}
                  </button>
                </td>
                <td class="py-2.5 px-4 bg-[#0a3642] font-mono">
                  <button
                    type="button"
                    @click="openAuditTDZonaCasosGrandTotal()"
                    class="px-2.5 py-0.5 rounded hover:bg-teal-700/60 transition-all cursor-pointer"
                    title="Auditar gran total nacional"
                  >
                    {{ tdZonaSucursalData.table1Grand }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Estado Vacío Si el Filtro no Arroja Resultados -->
        <div v-else class="py-12 text-center text-zinc-500 dark:text-zinc-400 text-xs">
          <Store class="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
          <p class="font-bold text-zinc-700 dark:text-zinc-300">No se encontraron sucursales para los filtros seleccionados</p>
          <p class="text-[11px] text-zinc-400 mt-1">Prueba seleccionando otras zonas o restableciendo los filtros</p>
          <button
            type="button"
            @click="resetTable1Filters"
            class="mt-3 px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 rounded-xl cursor-pointer transition-all border border-teal-200 dark:border-teal-800"
          >
            Restablecer Filtros de Casos
          </button>
        </div>
      </div>

      <!-- Tabla 2 Sucursales: Dotación (Verde) -->
      <div class="inspira-card overflow-hidden">
        <!-- Cabecera de Tabla 2 con Filtros de Zona y Sucursal Integrados -->
        <div class="px-4 py-3 bg-[#1b4d2e] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <Users class="w-4 h-4 text-emerald-200 shrink-0" />
            <div>
              <span class="font-bold text-xs block">Cuenta de Grupo (Dotación Total por Sucursal)</span>
              <p class="text-[10px] text-emerald-200/80 font-normal">
                Turnos evaluados y programados en la semana
              </p>
            </div>
          </div>

          <!-- Filtros de Cabecera de Tabla 2 -->
          <div class="flex items-center gap-2 flex-wrap">
            <!-- Filtro de Zonas para Tabla 2 -->
            <ZoneFilterDropdown
              variant="green"
              label="Zona:"
              :all-zones="allDetectedZones"
              v-model="table2Zones"
              :asistencia-list="props.asistenciaList"
            />

            <!-- Filtro de Sucursales para Tabla 2 -->
            <SucursalFilterDropdown
              variant="green"
              label="Sucursal:"
              :all-sucursales-by-zone="allSucursalesByZone"
              :all-sucursales="allSucursalesList"
              v-model="table2Sucursales"
              :asistencia-list="props.asistenciaList"
              :only-open-shifts="false"
            />

            <!-- Buscador Rápido de Sucursal -->
            <div class="relative">
              <Search class="w-3 h-3 text-white/50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="table2SearchQuery"
                type="text"
                placeholder="Buscar sucursal..."
                class="w-32 sm:w-40 pl-7 pr-6 py-1.5 text-[11px] bg-white/10 hover:bg-white/15 focus:bg-white/20 text-white placeholder:text-white/60 border border-white/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-300 transition-all"
              />
              <button
                v-if="table2SearchQuery"
                type="button"
                @click="table2SearchQuery = ''"
                class="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
              >
                <X class="w-3 h-3" />
              </button>
            </div>

            <!-- Botón Limpiar Filtro de Tabla 2 -->
            <button
              v-if="isTable2Filtered"
              type="button"
              @click="resetTable2Filters"
              class="px-2 py-1 text-[10px] font-bold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
              title="Restablecer filtros de Dotación Total"
            >
              <RotateCcw class="w-3 h-3" />
              <span>Limpiar</span>
            </button>

            <!-- Total General Destacado -->
            <div class="px-2.5 py-1 rounded-xl bg-black/25 border border-white/15 font-mono text-xs font-bold text-emerald-100 flex items-center gap-1.5 shrink-0">
              <span class="text-[10px] text-emerald-300/80 font-sans font-semibold">Total:</span>
              <span class="text-white text-sm font-extrabold">{{ tdZonaSucursalData.table2Grand.toLocaleString('es-CL') }}</span>
            </div>
          </div>
        </div>

        <div v-if="tdZonaSucursalData.table2Rows.length > 0" class="overflow-x-auto max-h-[480px]">
          <table class="w-full text-xs text-center border-collapse">
            <thead class="sticky top-0 bg-[#1b4d2e] text-white font-semibold shadow-sm">
              <tr>
                <th class="py-2.5 px-4 text-left">ZONA</th>
                <th class="py-2.5 px-4 text-left">SUCURSAL</th>
                <th v-for="d in tdZonaSucursalData.dates" :key="d" class="py-2.5 px-3 font-mono">{{ d }}</th>
                <th class="py-2.5 px-4 font-bold bg-[#143d24]">Total general</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-[11px]">
              <tr
                v-for="(r, idx) in tdZonaSucursalData.table2Rows"
                :key="idx"
                :class="[
                  r.isSubtotal
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 font-bold text-emerald-900 dark:text-emerald-200 border-t border-emerald-300'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                <td class="py-1.5 px-4 text-left font-sans font-semibold">{{ r.isSubtotal ? '' : r.zona }}</td>
                <td class="py-1.5 px-4 text-left font-sans" :class="r.isSubtotal ? 'font-bold' : ''">{{ r.sucursal }}</td>
                <td v-for="d in tdZonaSucursalData.dates" :key="d" class="py-1.5 px-3">
                  <button
                    type="button"
                    @click="openAuditSucursalDotacion(r.zona, r.sucursal, d, r.isSubtotal)"
                    class="px-2 py-0.5 rounded hover:bg-emerald-500/20 hover:scale-105 transition-all cursor-pointer font-mono inline-flex items-center justify-center min-w-[24px]"
                    :title="`Auditar dotación de ${r.dates[d] || 0} en ${r.sucursal} (${d})`"
                  >
                    {{ r.dates[d] || 0 }}
                  </button>
                </td>
                <td class="py-1.5 px-4 font-bold">
                  <button
                    type="button"
                    @click="openAuditSucursalDotacion(r.zona, r.sucursal, undefined, r.isSubtotal)"
                    class="px-2.5 py-0.5 rounded hover:bg-emerald-500/20 hover:scale-105 transition-all cursor-pointer font-mono font-bold"
                    :title="`Auditar dotación acumulada de ${r.totalGeneral.toLocaleString('es-CL')} en ${r.sucursal}`"
                  >
                    {{ r.totalGeneral.toLocaleString('es-CL') }}
                  </button>
                </td>
              </tr>
              <!-- Total General -->
              <tr class="bg-zinc-900 text-white font-bold">
                <td colspan="2" class="py-2.5 px-4 text-left font-sans">Total general</td>
                <td v-for="d in tdZonaSucursalData.dates" :key="d" class="py-2.5 px-3 font-mono">
                  <button
                    type="button"
                    @click="openAuditTDZonaDotacionTotalDate(d)"
                    class="px-2 py-0.5 rounded hover:bg-white/20 transition-all cursor-pointer"
                    :title="`Auditar dotación país el ${d}`"
                  >
                    {{ tdZonaSucursalData.table2Totals[d] || 0 }}
                  </button>
                </td>
                <td class="py-2.5 px-4 bg-[#143d24] font-mono">
                  <button
                    type="button"
                    @click="openAuditTDZonaDotacionGrandTotal()"
                    class="px-2.5 py-0.5 rounded hover:bg-emerald-700/60 transition-all cursor-pointer"
                    title="Auditar gran total país de dotación"
                  >
                    {{ tdZonaSucursalData.table2Grand.toLocaleString('es-CL') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Estado Vacío Si el Filtro no Arroja Resultados -->
        <div v-else class="py-12 text-center text-zinc-500 dark:text-zinc-400 text-xs">
          <Store class="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
          <p class="font-bold text-zinc-700 dark:text-zinc-300">No se encontraron sucursales para los filtros seleccionados</p>
          <p class="text-[11px] text-zinc-400 mt-1">Prueba seleccionando otras zonas o restableciendo los filtros</p>
          <button
            type="button"
            @click="resetTable2Filters"
            class="mt-3 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 rounded-xl cursor-pointer transition-all border border-emerald-200 dark:border-emerald-800"
          >
            Restablecer Filtros de Dotación
          </button>
        </div>
      </div>

      <!-- Sección Colapsable para Tabla 3: Tasa % por Sucursal -->
      <div class="flex items-center justify-center pt-1">
        <button
          type="button"
          @click="showTable3 = !showTable3"
          class="px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 border shadow-sm select-none"
          :class="showTable3
            ? 'bg-purple-600 text-white border-purple-600 shadow-purple-500/20'
            : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700/60'"
        >
          <Percent class="w-4 h-4" :class="showTable3 ? 'text-amber-300' : 'text-purple-600'" />
          <span>{{ showTable3 ? 'Ocultar Tabla Dinámica 3: Tasa de Incidencia %' : 'Ver Tabla Dinámica 3: Tasa de Incidencia % por Sucursal' }}</span>
          <ChevronUp v-if="showTable3" class="w-3.5 h-3.5" />
          <ChevronDown v-else class="w-3.5 h-3.5" />
        </button>
      </div>

      <div v-if="showTable3" class="inspira-card overflow-hidden animate-fade-in">
        <div class="px-4 py-3 bg-[#2d6a4f] text-white flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Percent class="w-4 h-4 text-emerald-200" />
            <span class="font-bold text-xs">Cuenta de Grupo (Tasa de Incidencia % por Sucursal)</span>
          </div>
          <span class="font-mono text-emerald-200 font-bold">Tasa Global: {{ (tdZonaSucursalData.table3Grand * 100).toFixed(1) }}%</span>
        </div>

        <div v-if="tdZonaSucursalData.table3Rows.length > 0" class="overflow-x-auto max-h-[480px]">
          <table class="w-full text-xs text-center border-collapse">
            <thead class="sticky top-0 bg-[#2d6a4f] text-white font-semibold shadow-sm">
              <tr>
                <th class="py-2.5 px-4 text-left">ZONA</th>
                <th class="py-2.5 px-4 text-left">SUCURSAL</th>
                <th v-for="d in tdZonaSucursalData.dates" :key="d" class="py-2.5 px-3 font-mono">{{ d }}</th>
                <th class="py-2.5 px-4 font-bold bg-[#1b4332]">Total general</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-[11px]">
              <tr
                v-for="(r, idx) in tdZonaSucursalData.table3Rows"
                :key="idx"
                :class="[
                  r.isSubtotal
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 font-bold text-emerald-900 dark:text-emerald-200 border-t border-emerald-300'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                <td class="py-1.5 px-4 text-left font-sans font-semibold">{{ r.isSubtotal ? '' : r.zona }}</td>
                <td class="py-1.5 px-4 text-left font-sans" :class="r.isSubtotal ? 'font-bold' : ''">{{ r.sucursal }}</td>
                <td v-for="d in tdZonaSucursalData.dates" :key="d" class="py-1.5 px-3">
                  <span
                    class="px-1.5 py-0.5 rounded"
                    :class="getPctClass(r.dates[d])"
                  >
                    {{ (r.dates[d] * 100).toFixed(1) }}%
                  </span>
                </td>
                <td class="py-1.5 px-4 font-bold">
                  <span
                    class="px-2 py-0.5 rounded"
                    :class="r.totalGeneral >= 0.01 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-emerald-600'"
                  >
                    {{ (r.totalGeneral * 100).toFixed(1) }}%
                  </span>
                </td>
              </tr>
              <!-- Total General -->
              <tr class="bg-zinc-900 text-white font-bold">
                <td colspan="2" class="py-2.5 px-4 text-left font-sans">Total general</td>
                <td v-for="d in tdZonaSucursalData.dates" :key="d" class="py-2.5 px-3 font-mono">
                  <span>{{ ((tdZonaSucursalData.table3Totals[d] || 0) * 100).toFixed(1) }}%</span>
                </td>
                <td class="py-2.5 px-4 bg-[#1b4332] font-mono text-emerald-200">
                  <span>{{ (tdZonaSucursalData.table3Grand * 100).toFixed(1) }}%</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- VISTA 3: GESTIÓN DE SUPERVISORES (NUEVA) -->
    <SupervisoresTab
      v-if="activeTab === 'supervisores'"
      :data="supervisoresData"
      :asistencia-list="filteredAsistenciaList"
      :dotacion-list="filteredDotacionList"
      @inspect="handleExternalAudit"
    />

    <!-- VISTA 4: TOP LOCALES CRÍTICOS & PARETO (NUEVA) -->
    <LocalesCriticosTab
      v-if="activeTab === 'locales-criticos'"
      :data="localesCriticosData"
      :asistencia-list="filteredAsistenciaList"
      :dotacion-list="filteredDotacionList"
      @inspect="handleExternalAudit"
    />

    <!-- VISTA 5: AUDITORÍA DE REINCIDENTES & DIAGNÓSTICO (NUEVA) -->
    <ReincidentesTab
      v-if="activeTab === 'reincidentes'"
      :data="reincidentesData"
      :asistencia-list="filteredAsistenciaList"
      :dotacion-list="filteredDotacionList"
    />

    <!-- VISTA 6: DASHBOARDS ECHARTS EXPANDIDOS (4 GRÁFICOS) -->
    <div v-if="activeTab === 'charts'" class="space-y-6 animate-fade-in">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Gráfico 1: Evolución Diaria -->
        <ReportChart
          title="Evolución Diaria de Casos de Jornada Abierta por Zona"
          subtitle="Seguimiento temporal a lo largo de las fechas de la semana"
          :option="chartOptionEvolucion"
          height="360px"
        />

        <!-- Gráfico 2: Tasa de Incidencia Zonal -->
        <ReportChart
          title="Tasa de Incidencia (%) por Zona"
          subtitle="Proporción de jornadas abiertas vs dotación efectiva"
          :option="chartOptionTasa"
          height="360px"
        />

        <!-- Gráfico 3: Heatmap Semanal Día x Zona -->
        <ReportChart
          title="Heatmap Semanal: Concentración de Casos por Día y Zona"
          subtitle="Mapa de calor que resalta en color cálido los días y zonas con mayor volumen de fallas"
          :option="chartOptionHeatmap"
          height="360px"
        />

        <!-- Gráfico 4: Distribución por Cargo Columna AT -->
        <ReportChart
          title="Distribución de Jornadas Abiertas por Cargo (Columna AT)"
          subtitle="Proporción de omisiones según cargo de dotación"
          :option="chartOptionCargos"
          height="360px"
        />
      </div>
    </div>

    <!-- Banner Toast de Éxito al Guardar en SQLite -->
    <div
      v-if="saveSuccessMessage"
      class="inspira-card p-4 bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-4 animate-scale-up"
    >
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 class="w-5 h-5" />
        </div>
        <div>
          <h4 class="font-bold text-xs">¡Reporte guardado en la Base de Datos SQLite con éxito!</h4>
          <p class="text-[11px] text-emerald-600/80 dark:text-emerald-400/80">{{ saveSuccessMessage }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <NuxtLink
          to="/reports/history"
          class="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm transition-all flex items-center gap-1.5"
        >
          <History class="w-3.5 h-3.5" />
          <span>Ver en Historial</span>
        </NuxtLink>
        <button
          type="button"
          @click="saveSuccessMessage = ''"
          class="p-1.5 text-emerald-500 hover:text-emerald-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Modal para Guardar en Base de Datos Local SQLite -->
    <Teleport to="body">
      <div
        v-if="isSaveModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
      >
        <div class="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm" @click="isSaveModalOpen = false"></div>
        <div class="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10 animate-scale-up">
          <div class="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/40 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                <Database class="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">Guardar Reporte en Base de Datos</h3>
                <p class="text-[11px] text-zinc-500">Persistir ejecución en SQLite local con compresión automática</p>
              </div>
            </div>
            <button type="button" @click="isSaveModalOpen = false" class="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer">
              <X class="w-4 h-4" />
            </button>
          </div>

          <form @submit.prevent="saveReportToDatabase" class="p-6 space-y-4 text-xs">
            <div>
              <label class="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Título del Reporte *</label>
              <input
                v-model="saveForm.title"
                required
                type="text"
                placeholder="Ej: Reporte Jornadas - Semana 37 Septiembre 2026"
                class="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>

            <div>
              <label class="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Período Analizado</label>
              <input
                v-model="saveForm.period"
                type="text"
                placeholder="Ej: 07 al 13 de Septiembre 2026"
                class="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>

            <div>
              <label class="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Notas / Observaciones (Opcional)</label>
              <textarea
                v-model="saveForm.notes"
                rows="2"
                placeholder="Ej: Excluidos cargos de gestión según política..."
                class="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              ></textarea>
            </div>

            <!-- Resumen de datos a persistir -->
            <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1.5 font-mono text-[11px]">
              <div class="flex justify-between text-zinc-500">
                <span>Dotación Vigente:</span>
                <span class="font-bold text-zinc-800 dark:text-zinc-200">{{ dotacionList.length }} registros</span>
              </div>
              <div class="flex justify-between text-zinc-500">
                <span>Marcas de Asistencia:</span>
                <span class="font-bold text-zinc-800 dark:text-zinc-200">{{ asistenciaList.length }} registros</span>
              </div>
              <div class="flex justify-between text-zinc-500">
                <span>Jornadas Abiertas detectadas:</span>
                <span class="font-bold text-rose-600">{{ tdZonaData.table1.grandTotal }} casos</span>
              </div>
              <div class="flex justify-between text-zinc-500">
                <span>Almacenamiento:</span>
                <span class="font-bold text-emerald-600">SQLite (Gzip BLOB)</span>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                @click="isSaveModalOpen = false"
                class="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                :disabled="isSaving"
                class="px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" />
                <Database v-else class="w-4 h-4" />
                <span>{{ isSaving ? 'Guardando en SQLite...' : 'Confirmar y Guardar' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Modal de Auditoría Drill-down por Celda -->
    <DrillDownAuditModal
      v-if="isAuditModalOpen && activeAuditContext"
      :context="activeAuditContext"
      @close="isAuditModalOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  FileSpreadsheet,
  TableProperties,
  Layers,
  BarChart3,
  Calendar,
  Users,
  Percent,
  Sparkles,
  ArrowLeft,
  Loader2,
  Database,
  CheckCircle2,
  History,
  X,
  UserCheck,
  Store,
  Repeat,
  Filter,
  RotateCcw,
  Link,
  Unlink,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Info
} from 'lucide-vue-next'
import ReportChart from '~/components/charts/ReportChart.vue'
import ExecutiveInsightsBanner from '~/components/reports/jornadas/analytics/ExecutiveInsightsBanner.vue'
import SupervisoresTab from '~/components/reports/jornadas/analytics/SupervisoresTab.vue'
import LocalesCriticosTab from '~/components/reports/jornadas/analytics/LocalesCriticosTab.vue'
import ReincidentesTab from '~/components/reports/jornadas/analytics/ReincidentesTab.vue'
import DrillDownAuditModal, { type AuditContext } from '~/components/reports/jornadas/analytics/DrillDownAuditModal.vue'
import DateColumnFilterDropdown from '~/components/reports/jornadas/analytics/DateColumnFilterDropdown.vue'
import ZoneFilterDropdown from '~/components/reports/jornadas/analytics/ZoneFilterDropdown.vue'
import SucursalFilterDropdown from '~/components/reports/jornadas/analytics/SucursalFilterDropdown.vue'
import {
  useJornadasAbiertasProcessor,
  type DotacionCleanRecord,
  type AsistenciaRecord
} from '~/composables/useJornadasAbiertasProcessor'

const props = defineProps<{
  dotacionList: DotacionCleanRecord[]
  asistenciaList: AsistenciaRecord[]
}>()

defineEmits<{
  (e: 'prev'): void
}>()

const activeTab = ref<'td-zona' | 'td-zona-sucursal' | 'supervisores' | 'locales-criticos' | 'reincidentes' | 'charts'>('td-zona')
const {
  generateTDZona,
  generateTDZonaSucursal,
  computeSupervisoresAnalytics,
  computeLocalesCriticosAnalytics,
  computeReincidentesAnalytics,
  computeHeatmapDiaZona,
  computeExecutiveInsights,
  exportWorkbook,
  isExporting
} = useJornadasAbiertasProcessor()

// Fechas y Zonas únicas detectadas en el dataset de asistencia
const allDetectedDates = computed(() => {
  const set = new Set<string>()
  props.asistenciaList.forEach(a => {
    if (a.fecha) set.add(a.fecha)
  })
  return Array.from(set).sort((a, b) => {
    const [d1, m1, y1] = a.split('-').map(Number)
    const [d2, m2, y2] = b.split('-').map(Number)
    return new Date(y1, m1 - 1, d1).getTime() - new Date(y2, m2 - 1, d2).getTime()
  })
})

const allDetectedZones = computed(() => {
  const defaultOrder = ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR']
  const set = new Set<string>()
  props.asistenciaList.forEach(a => {
    if (a.zona) set.add(a.zona)
  })
  const detected = Array.from(set)
  const canonical = defaultOrder.filter(z => detected.includes(z))
  detected.forEach(z => {
    if (!canonical.includes(z)) canonical.push(z)
  })
  return canonical.length > 0 ? canonical : defaultOrder
})

// Filtros reactivos de selección
const selectedDates = ref<string[]>([])
const selectedZones = ref<string[]>([])

// Ventana semanal por defecto: el reporte es semanal (7 días). Si el archivo trae un día adicional (8) se
// respeta completo; si trae más (p. ej. 14 días = dos semanas) se parte con los últimos 7 días para no
// duplicar la dotación/turnos (14 días × ~1.140 turnos ≠ 7 días × ~1.150). El usuario puede ampliar a todos.
const WEEK_DAYS = 7
const MAX_DAYS_BEFORE_WINDOWING = 8
const defaultDateWindow = (dates: string[]): string[] =>
  dates.length > MAX_DAYS_BEFORE_WINDOWING ? dates.slice(-WEEK_DAYS) : [...dates]

// Sincronizar selección inicial cuando se detecten fechas y zonas
watch(
  allDetectedDates,
  (dates) => {
    if (selectedDates.value.length === 0 || selectedDates.value.some(d => !dates.includes(d))) {
      selectedDates.value = defaultDateWindow(dates)
    }
  },
  { immediate: true }
)

watch(
  allDetectedZones,
  (zones) => {
    if (selectedZones.value.length === 0 || selectedZones.value.some(z => !zones.includes(z))) {
      selectedZones.value = [...zones]
    }
  },
  { immediate: true }
)

const isAnyFilterActive = computed(() => {
  const defaultDates = defaultDateWindow(allDetectedDates.value)
  const datesFiltered = selectedDates.value.length > 0 &&
    (selectedDates.value.length !== defaultDates.length || defaultDates.some(d => !selectedDates.value.includes(d)))
  const zonesFiltered = selectedZones.value.length > 0 && selectedZones.value.length < allDetectedZones.value.length
  return datesFiltered || zonesFiltered
})

const resetFilters = () => {
  selectedDates.value = defaultDateWindow(allDetectedDates.value)
  selectedZones.value = [...allDetectedZones.value]
}

// El archivo trae más fechas que las evaluadas actualmente (ventana semanal por defecto o filtro manual)
const hiddenDatesCount = computed(() => allDetectedDates.value.length - activeDates.value.length)
const showAllDates = () => { selectedDates.value = [...allDetectedDates.value] }

// Preset Oficial: Días Consolidados (excluye feriados "(F)" de la GA y días aún sin regularizar)
// Feriados: fechas que la GA marca con sufijo "(F)".
const holidayDates = computed(() => {
  const set = new Set<string>()
  props.asistenciaList.forEach(a => { if ((a as any).esFeriado && a.fecha) set.add(a.fecha) })
  return allDetectedDates.value.filter(d => set.has(d))
})

// Días pendientes de regularización: fechas FINALES del archivo con dotación pero sin NINGUNA marca JJ = "M".
// Las salidas manuales se cargan días después; si la GA se extrae antes del cierre, esos días quedan
// con 0 casos y diluyen artificialmente la tasa (caso típico: últimos 3-4 días del archivo).
const pendingDates = computed(() => {
  const marksByDate = new Map<string, number>()
  props.asistenciaList.forEach(a => {
    if (!a.fecha) return
    const isM = String(a.jj || '').trim().toUpperCase() === 'M' ? 1 : 0
    marksByDate.set(a.fecha, (marksByDate.get(a.fecha) || 0) + isM)
  })
  const dates = allDetectedDates.value
  const pending: string[] = []
  for (let i = dates.length - 1; i >= 0; i--) {
    if ((marksByDate.get(dates[i]) || 0) > 0) break
    pending.unshift(dates[i])
  }
  // Si ninguna fecha tiene marcas, no se puede inferir nada: no marcar como pendientes
  return pending.length === dates.length ? [] : pending
})

const consolidatedDates = computed(() => {
  const excluded = new Set([...holidayDates.value, ...pendingDates.value])
  return allDetectedDates.value.filter(d => !excluded.has(d))
})

const hasConsolidatedPreset = computed(() =>
  consolidatedDates.value.length > 0 && consolidatedDates.value.length < allDetectedDates.value.length
)

const is5DaysPresetActive = computed(() => {
  if (!hasConsolidatedPreset.value) return false
  const target = consolidatedDates.value
  if (selectedDates.value.length !== target.length) return false
  return target.every(d => selectedDates.value.includes(d))
})

const toggle5DaysPreset = () => {
  if (is5DaysPresetActive.value) {
    selectedDates.value = [...allDetectedDates.value]
  } else if (hasConsolidatedPreset.value) {
    selectedDates.value = [...consolidatedDates.value]
  }
}

// Fechas y Zonas activas efectivas
const activeDates = computed(() =>
  selectedDates.value.length > 0 ? selectedDates.value : allDetectedDates.value
)
const activeZones = computed(() =>
  selectedZones.value.length > 0 ? selectedZones.value : allDetectedZones.value
)

// Datasets filtrados reactivamente
const filteredAsistenciaList = computed(() => {
  const dSet = new Set(activeDates.value)
  const zSet = new Set(activeZones.value)
  return props.asistenciaList.filter(a => dSet.has(a.fecha) && zSet.has(a.zona))
})

const filteredDotacionList = computed(() => {
  const zSet = new Set(activeZones.value)
  return props.dotacionList.filter(d => zSet.has(d.zona))
})

const tdZonaData = computed(() =>
  generateTDZona(filteredAsistenciaList.value, {
    selectedDates: activeDates.value,
    selectedZones: activeZones.value
  })
)

// Detección y Mapeo Completo de Sucursales por Zona
const allSucursalesByZone = computed(() => {
  const map: Record<string, Set<string>> = {}
  allDetectedZones.value.forEach(z => { map[z] = new Set() })

  // Sucursales base del modelo corporativo
  const baseMap: Record<string, string[]> = {
    'CENTRO SUR': ['CHILLAN', 'CURICO', 'TALCA'],
    'NORTE': ['ANTOFAGASTA', 'ARICA', 'CALAMA', 'COPIAPO', 'IQUIQUE', 'LA SERENA', 'VIÑA DEL MAR'],
    'SANTIAGO': ['SANTIAGO'],
    'SUR': ['CASTRO', 'COYHAIQUE', 'LOS ÁNGELES', 'OSORNO', 'PUERTO MONTT', 'TEMUCO', 'VALDIVIA']
  }
  Object.entries(baseMap).forEach(([z, sucs]) => {
    if (!map[z]) map[z] = new Set()
    sucs.forEach(s => map[z].add(s))
  })

  // Sucursales descubiertas desde Asistencia
  props.asistenciaList.forEach(a => {
    const z = (a.zona || '').trim().toUpperCase()
    const s = (a.sucursal || '').trim().toUpperCase()
    if (z && s) {
      if (!map[z]) map[z] = new Set()
      map[z].add(s)
    }
  })

  // Sucursales descubiertas desde Dotación
  props.dotacionList.forEach(d => {
    const z = (d.zona || '').trim().toUpperCase()
    const s = (d.sucursal || '').trim().toUpperCase()
    if (z && s) {
      if (!map[z]) map[z] = new Set()
      map[z].add(s)
    }
  })

  const result: Record<string, string[]> = {}
  Object.entries(map).forEach(([z, set]) => {
    result[z] = Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))
  })
  return result
})

const allSucursalesList = computed(() => {
  const set = new Set<string>()
  Object.values(allSucursalesByZone.value).forEach(sucs => {
    sucs.forEach(s => set.add(s))
  })
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'))
})

// Estado de Filtros Exclusivos para TD ZONA-SUCURSAL
const syncTables = ref(true) // Sincronización entre Casos y Dotación (habilitada por defecto)
const showTable3 = ref(false) // Toggle para mostrar Tabla 3 (Tasa %)

// Tabla 1: Casos Abiertos por Sucursal
const table1Zones = ref<string[]>([])
const table1Sucursales = ref<string[]>([])
const table1SearchQuery = ref('')

// Tabla 2: Dotación Total por Sucursal
const table2Zones = ref<string[]>([])
const table2Sucursales = ref<string[]>([])
const table2SearchQuery = ref('')

// Inicialización de filtros con todas las zonas y sucursales disponibles
watch(
  allDetectedZones,
  (zones) => {
    if (table1Zones.value.length === 0 || table1Zones.value.some(z => !zones.includes(z))) {
      table1Zones.value = [...zones]
    }
    if (table2Zones.value.length === 0 || table2Zones.value.some(z => !zones.includes(z))) {
      table2Zones.value = [...zones]
    }
  },
  { immediate: true }
)

watch(
  allSucursalesList,
  (sucs) => {
    if (table1Sucursales.value.length === 0 || table1Sucursales.value.some(s => !sucs.includes(s))) {
      table1Sucursales.value = [...sucs]
    }
    if (table2Sucursales.value.length === 0 || table2Sucursales.value.some(s => !sucs.includes(s))) {
      table2Sucursales.value = [...sucs]
    }
  },
  { immediate: true }
)

// Sincronización bidireccional armónica entre Tabla 1 y Tabla 2 cuando syncTables está activo
watch(table1Zones, (newVal) => {
  if (syncTables.value && JSON.stringify(table2Zones.value) !== JSON.stringify(newVal)) {
    table2Zones.value = [...newVal]
  }
})
watch(table2Zones, (newVal) => {
  if (syncTables.value && JSON.stringify(table1Zones.value) !== JSON.stringify(newVal)) {
    table1Zones.value = [...newVal]
  }
})

watch(table1Sucursales, (newVal) => {
  if (syncTables.value && JSON.stringify(table2Sucursales.value) !== JSON.stringify(newVal)) {
    table2Sucursales.value = [...newVal]
  }
})
watch(table2Sucursales, (newVal) => {
  if (syncTables.value && JSON.stringify(table1Sucursales.value) !== JSON.stringify(newVal)) {
    table1Sucursales.value = [...newVal]
  }
})

watch(table1SearchQuery, (newVal) => {
  if (syncTables.value && table2SearchQuery.value !== newVal) {
    table2SearchQuery.value = newVal
  }
})
watch(table2SearchQuery, (newVal) => {
  if (syncTables.value && table1SearchQuery.value !== newVal) {
    table1SearchQuery.value = newVal
  }
})

// Normalizador insensible a acentos y mayúsculas
const normalizeFilterText = (s: string) =>
  (s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Sucursales efectivas después de aplicar el buscador rápido en cada tabla
const effectiveTable1Sucursales = computed(() => {
  let list = table1Sucursales.value.length > 0 ? table1Sucursales.value : allSucursalesList.value
  if (table1SearchQuery.value.trim()) {
    const q = normalizeFilterText(table1SearchQuery.value)
    list = list.filter(s => normalizeFilterText(s).includes(q))
  }
  return list
})

const effectiveTable2Sucursales = computed(() => {
  let list = table2Sucursales.value.length > 0 ? table2Sucursales.value : allSucursalesList.value
  if (table2SearchQuery.value.trim()) {
    const q = normalizeFilterText(table2SearchQuery.value)
    list = list.filter(s => normalizeFilterText(s).includes(q))
  }
  return list
})

// Banderas de estado de filtrado en TD ZONA-SUCURSAL
const isTable1Filtered = computed(() => {
  const zonesFiltered = table1Zones.value.length > 0 && table1Zones.value.length < allDetectedZones.value.length
  const sucsFiltered = table1Sucursales.value.length > 0 && table1Sucursales.value.length < allSucursalesList.value.length
  const searchFiltered = !!table1SearchQuery.value.trim()
  return zonesFiltered || sucsFiltered || searchFiltered
})

const isTable2Filtered = computed(() => {
  const zonesFiltered = table2Zones.value.length > 0 && table2Zones.value.length < allDetectedZones.value.length
  const sucsFiltered = table2Sucursales.value.length > 0 && table2Sucursales.value.length < allSucursalesList.value.length
  const searchFiltered = !!table2SearchQuery.value.trim()
  return zonesFiltered || sucsFiltered || searchFiltered
})

const isTDZonaSucursalFiltered = computed(() => isTable1Filtered.value || isTable2Filtered.value)

const resetTable1Filters = () => {
  table1Zones.value = [...allDetectedZones.value]
  table1Sucursales.value = [...allSucursalesList.value]
  table1SearchQuery.value = ''
  if (syncTables.value) {
    table2Zones.value = [...allDetectedZones.value]
    table2Sucursales.value = [...allSucursalesList.value]
    table2SearchQuery.value = ''
  }
}

const resetTable2Filters = () => {
  table2Zones.value = [...allDetectedZones.value]
  table2Sucursales.value = [...allSucursalesList.value]
  table2SearchQuery.value = ''
  if (syncTables.value) {
    table1Zones.value = [...allDetectedZones.value]
    table1Sucursales.value = [...allSucursalesList.value]
    table1SearchQuery.value = ''
  }
}

const resetAllTDZonaSucursalFilters = () => {
  table1Zones.value = [...allDetectedZones.value]
  table1Sucursales.value = [...allSucursalesList.value]
  table1SearchQuery.value = ''
  table2Zones.value = [...allDetectedZones.value]
  table2Sucursales.value = [...allSucursalesList.value]
  table2SearchQuery.value = ''
}

// Acción Rápida: Aislar una única Zona en TD ZONA-SUCURSAL con un solo clic
const selectSingleZone = (zona: string) => {
  table1Zones.value = [zona]
  const sucsOfZone = allSucursalesByZone.value[zona] || []
  if (sucsOfZone.length > 0) {
    table1Sucursales.value = [...sucsOfZone]
  }
  if (syncTables.value) {
    table2Zones.value = [zona]
    if (sucsOfZone.length > 0) {
      table2Sucursales.value = [...sucsOfZone]
    }
  }
}

// Datos calculados dinámicamente para TD ZONA-SUCURSAL con filtros independientes o sincronizados
const tdZonaSucursalData = computed(() =>
  generateTDZonaSucursal(filteredAsistenciaList.value, {
    selectedDates: activeDates.value,
    selectedZones: activeZones.value,
    table1Zones: table1Zones.value,
    table1Sucursales: effectiveTable1Sucursales.value,
    table2Zones: table2Zones.value,
    table2Sucursales: effectiveTable2Sucursales.value
  })
)

// Estado del Modal de Auditoría Drill-down por Celda
const isAuditModalOpen = ref(false)
const activeAuditContext = ref<AuditContext | null>(null)

const handleExternalAudit = (ctx: AuditContext) => {
  activeAuditContext.value = ctx
  isAuditModalOpen.value = true
}

// 1. TD ZONA - Casos Abiertos (Tabla 1)
const openAuditTDZonaCasos = (zona: string, fecha?: string) => {
  let openRecords: AsistenciaRecord[]
  let allRecords: AsistenciaRecord[]

  if (fecha) {
    openRecords = filteredAsistenciaList.value.filter(a => a.zona === zona && a.fecha === fecha && a.esJornadaAbierta)
    allRecords = filteredAsistenciaList.value.filter(a => a.zona === zona && a.fecha === fecha)
    activeAuditContext.value = {
      title: `Auditoría: Casos de Jornada Abierta - Zona ${zona}`,
      subtitle: `Fecha de Operación: ${fecha}`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Fecha', value: fecha },
        { label: 'Tipo', value: 'Jornadas Abiertas' }
      ],
      metricValue: `${openRecords.length} casos`,
      formulaExplanation: `Conteo exacto de colaboradores con jornada abierta (marca manual 'M' o turno incompleto de entrada/salida) en la Zona ${zona} para el día ${fecha}. Se excluyen automáticamente los cargos no operativos según el filtro de la Columna AT.`,
      mathematicalBreakdown: {
        formula: `Σ (Registros en ${zona} el ${fecha} con esJornadaAbierta = true)`,
        numeratorLabel: 'Casos Abiertos Encontrados',
        numeratorValue: openRecords.length,
        denominatorLabel: 'Turnos Totales de la Zona ese Día',
        denominatorValue: allRecords.length,
        result: `${openRecords.length} casos`
      },
      primaryRecords: openRecords,
      primaryLabel: `Casos de Falla (${openRecords.length})`,
      secondaryRecords: allRecords,
      secondaryLabel: `Todos los Turnos (${allRecords.length})`
    }
  } else {
    openRecords = filteredAsistenciaList.value.filter(a => a.zona === zona && a.esJornadaAbierta)
    allRecords = filteredAsistenciaList.value.filter(a => a.zona === zona)
    activeAuditContext.value = {
      title: `Auditoría: Total Casos Semanales - Zona ${zona}`,
      subtitle: `Período Completo`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Período', value: 'Semana Completa' },
        { label: 'Tipo', value: 'Total Acumulado' }
      ],
      metricValue: `${openRecords.length} casos`,
      formulaExplanation: `Suma acumulada de todas las jornadas abiertas detectadas en la Zona ${zona} a lo largo de todas las fechas analizadas. Representa el impacto total de la zona en el informe semanal.`,
      mathematicalBreakdown: {
        formula: `Σ Casos (${tdZonaData.value.dates.join(' + ')}) en ${zona}`,
        numeratorLabel: 'Total Casos Semanales',
        numeratorValue: openRecords.length,
        denominatorLabel: 'Total Marcas Semanales',
        denominatorValue: allRecords.length,
        result: `${openRecords.length} casos`
      },
      primaryRecords: openRecords,
      primaryLabel: `Casos Semanales (${openRecords.length})`,
      secondaryRecords: allRecords,
      secondaryLabel: `Todos los Turnos Semanales (${allRecords.length})`
    }
  }
  isAuditModalOpen.value = true
}

const openAuditTDZonaCasosTotalDate = (fecha: string) => {
  const openRecords = filteredAsistenciaList.value.filter(a => a.fecha === fecha && a.esJornadaAbierta)
  const allRecords = filteredAsistenciaList.value.filter(a => a.fecha === fecha)
  activeAuditContext.value = {
    title: `Auditoría: Total Nacional el día ${fecha}`,
    subtitle: `Casos de Jornada Abierta en todas las zonas`,
    scopeBadges: [
      { label: 'Fecha', value: fecha },
      { label: 'Cobertura', value: 'Nacional' },
      { label: 'Tipo', value: 'Total Diario' }
    ],
    metricValue: `${openRecords.length} casos`,
    formulaExplanation: `Suma de todas las jornadas abiertas registradas en el país el día ${fecha}, sumando los casos de CENTRO SUR, NORTE, SANTIAGO y SUR.`,
    mathematicalBreakdown: {
      formula: `CENTRO SUR + NORTE + SANTIAGO + SUR el día ${fecha}`,
      numeratorLabel: 'Casos Nacionales del Día',
      numeratorValue: openRecords.length,
      denominatorLabel: 'Dotación Activa País ese Día',
      denominatorValue: allRecords.length,
      result: `${openRecords.length} casos`
    },
    primaryRecords: openRecords,
    primaryLabel: `Casos Nacionales (${openRecords.length})`,
    secondaryRecords: allRecords,
    secondaryLabel: `Dotación Nacional (${allRecords.length})`
  }
  isAuditModalOpen.value = true
}

const openAuditTDZonaCasosGrandTotal = () => {
  const openRecords = filteredAsistenciaList.value.filter(a => a.esJornadaAbierta)
  const allRecords = filteredAsistenciaList.value
  activeAuditContext.value = {
    title: `Auditoría: Gran Total Nacional de Jornadas Abiertas`,
    subtitle: `Consolidado de todo el informe semanal`,
    scopeBadges: [
      { label: 'Nivel', value: 'Gran Total País' },
      { label: 'Período', value: 'Semana Operacional' }
    ],
    metricValue: `${openRecords.length} casos`,
    formulaExplanation: `Gran total nacional acumulado de todas las jornadas abiertas detectadas en la base de datos de asistencia, cruzadas con la dotación vigente y habiendo aplicado los filtros de cargo de la Columna AT.`,
    mathematicalBreakdown: {
      formula: `Σ de todas las zonas y todas las fechas`,
      numeratorLabel: 'Gran Total Casos JA',
      numeratorValue: openRecords.length,
      denominatorLabel: 'Gran Total Marcas Registradas',
      denominatorValue: allRecords.length,
      result: `${openRecords.length} casos`
    },
    primaryRecords: openRecords,
    primaryLabel: `Todas las Jornadas Abiertas (${openRecords.length})`,
    secondaryRecords: allRecords,
    secondaryLabel: `Universo Completo de Marcas (${allRecords.length})`
  }
  isAuditModalOpen.value = true
}

// 2. TD ZONA - Dotación Total (Tabla 2)
const openAuditTDZonaDotacion = (zona: string, fecha?: string) => {
  let records: AsistenciaRecord[]
  if (fecha) {
    records = filteredAsistenciaList.value.filter(a => a.zona === zona && a.fecha === fecha)
    activeAuditContext.value = {
      title: `Auditoría Dotación Activa: Zona ${zona}`,
      subtitle: `Fecha: ${fecha}`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Fecha', value: fecha },
        { label: 'Tipo', value: 'Dotación Activa' }
      ],
      metricValue: `${records.length.toLocaleString('es-CL')} colaboradores`,
      formulaExplanation: `Total de colaboradores y turnos programados y activos en la Zona ${zona} para la fecha ${fecha}, excluyendo los cargos no operativos desmarcados en el filtro de la Columna AT.`,
      primaryRecords: records,
      primaryLabel: `Turnos / Colaboradores (${records.length})`
    }
  } else {
    records = filteredAsistenciaList.value.filter(a => a.zona === zona)
    activeAuditContext.value = {
      title: `Auditoría Dotación Semanal Acumulada: Zona ${zona}`,
      subtitle: `Período Completo`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Período', value: 'Semana Completa' }
      ],
      metricValue: `${records.length.toLocaleString('es-CL')} turnos`,
      formulaExplanation: `Suma total de turnos registrados y controlados en la Zona ${zona} durante todas las fechas analizadas en el informe.`,
      primaryRecords: records,
      primaryLabel: `Turnos Semanales (${records.length})`
    }
  }
  isAuditModalOpen.value = true
}

const openAuditTDZonaDotacionTotalDate = (fecha: string) => {
  const records = filteredAsistenciaList.value.filter(a => a.fecha === fecha)
  activeAuditContext.value = {
    title: `Auditoría Dotación Nacional el día ${fecha}`,
    subtitle: `Todos los colaboradores activos en el país`,
    scopeBadges: [
      { label: 'Fecha', value: fecha },
      { label: 'Cobertura', value: 'Nacional' }
    ],
    metricValue: `${records.length.toLocaleString('es-CL')} colaboradores`,
    formulaExplanation: `Conteo total de colaboradores con turno programado y registrado en todo el país para el día ${fecha}.`,
    primaryRecords: records,
    primaryLabel: `Colaboradores del Día (${records.length})`
  }
  isAuditModalOpen.value = true
}

const openAuditTDZonaDotacionGrandTotal = () => {
  const records = filteredAsistenciaList.value
  activeAuditContext.value = {
    title: `Auditoría: Gran Total de Turnos de Dotación`,
    subtitle: `Consolidado Nacional`,
    scopeBadges: [
      { label: 'Cobertura', value: 'Nacional Completa' }
    ],
    metricValue: `${records.length.toLocaleString('es-CL')} turnos`,
    formulaExplanation: `Total de turnos evaluados y procesados en todo el reporte consolidado semanal.`,
    primaryRecords: records,
    primaryLabel: `Total Turnos (${records.length})`
  }
  isAuditModalOpen.value = true
}

// 3. TD ZONA - Tasa de Incidencia % (Tabla 3)
const openAuditTDZonaTasa = (zona: string, fecha?: string) => {
  let openRecords: AsistenciaRecord[]
  let totalRecords: AsistenciaRecord[]

  if (fecha) {
    openRecords = filteredAsistenciaList.value.filter(a => a.zona === zona && a.fecha === fecha && a.esJornadaAbierta)
    totalRecords = filteredAsistenciaList.value.filter(a => a.zona === zona && a.fecha === fecha)
    const rate = totalRecords.length > 0 ? (openRecords.length / totalRecords.length) : 0
    activeAuditContext.value = {
      title: `Auditoría Tasa % de Incidencia: Zona ${zona}`,
      subtitle: `Día: ${fecha}`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Fecha', value: fecha },
        { label: 'Métrica', value: 'Tasa %' }
      ],
      metricValue: `${(rate * 100).toFixed(1)}%`,
      formulaExplanation: `Tasa porcentual de fallas calculada dividiendo los casos de jornada abierta (${openRecords.length}) entre la dotación activa total (${totalRecords.length}) de la Zona ${zona} el día ${fecha}, multiplicada por 100.`,
      mathematicalBreakdown: {
        formula: `(${openRecords.length} casos JA / ${totalRecords.length} dotación) × 100`,
        numeratorLabel: 'Casos Abiertos (Numerador)',
        numeratorValue: openRecords.length,
        denominatorLabel: 'Dotación Total (Denominador)',
        denominatorValue: totalRecords.length,
        result: `${(rate * 100).toFixed(1)}%`
      },
      primaryRecords: openRecords,
      primaryLabel: `Casos de Falla (${openRecords.length})`,
      secondaryRecords: totalRecords,
      secondaryLabel: `Dotación Total del Día (${totalRecords.length})`
    }
  } else {
    openRecords = filteredAsistenciaList.value.filter(a => a.zona === zona && a.esJornadaAbierta)
    totalRecords = filteredAsistenciaList.value.filter(a => a.zona === zona)
    const rate = totalRecords.length > 0 ? (openRecords.length / totalRecords.length) : 0
    activeAuditContext.value = {
      title: `Auditoría Tasa % Consolidada: Zona ${zona}`,
      subtitle: `Período Semanal Completo`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Período', value: 'Semana Completa' }
      ],
      metricValue: `${(rate * 100).toFixed(1)}%`,
      formulaExplanation: `Tasa porcentual global de la Zona ${zona} durante toda la semana, calculada como el total acumulado de jornadas abiertas (${openRecords.length}) dividido por el total acumulado de turnos de dotación (${totalRecords.length}).`,
      mathematicalBreakdown: {
        formula: `(${openRecords.length} casos / ${totalRecords.length} turnos) × 100`,
        numeratorLabel: 'Casos Semanales Zona',
        numeratorValue: openRecords.length,
        denominatorLabel: 'Turnos Semanales Zona',
        denominatorValue: totalRecords.length,
        result: `${(rate * 100).toFixed(1)}%`
      },
      primaryRecords: openRecords,
      primaryLabel: `Casos de Falla (${openRecords.length})`,
      secondaryRecords: totalRecords,
      secondaryLabel: `Todos los Turnos (${totalRecords.length})`
    }
  }
  isAuditModalOpen.value = true
}

const openAuditTDZonaTasaTotalDate = (fecha: string) => {
  const openRecords = filteredAsistenciaList.value.filter(a => a.fecha === fecha && a.esJornadaAbierta)
  const totalRecords = filteredAsistenciaList.value.filter(a => a.fecha === fecha)
  const rate = totalRecords.length > 0 ? (openRecords.length / totalRecords.length) : 0
  activeAuditContext.value = {
    title: `Auditoría Tasa % Nacional el día ${fecha}`,
    subtitle: `Promedio ponderado país`,
    scopeBadges: [
      { label: 'Fecha', value: fecha },
      { label: 'Nivel', value: 'Nacional' }
    ],
    metricValue: `${(rate * 100).toFixed(1)}%`,
    formulaExplanation: `Tasa porcentual del país en la fecha ${fecha}, calculada como el total país de jornadas abiertas dividido por la dotación activa nacional del día.`,
    mathematicalBreakdown: {
      formula: `(${openRecords.length} casos país / ${totalRecords.length} dotación país) × 100`,
      numeratorLabel: 'Casos Nacionales del Día',
      numeratorValue: openRecords.length,
      denominatorLabel: 'Dotación Nacional del Día',
      denominatorValue: totalRecords.length,
      result: `${(rate * 100).toFixed(1)}%`
    },
    primaryRecords: openRecords,
    primaryLabel: `Casos de Falla (${openRecords.length})`,
    secondaryRecords: totalRecords,
    secondaryLabel: `Dotación Nacional (${totalRecords.length})`
  }
  isAuditModalOpen.value = true
}

const openAuditTDZonaTasaGrandTotal = () => {
  const openRecords = filteredAsistenciaList.value.filter(a => a.esJornadaAbierta)
  const totalRecords = filteredAsistenciaList.value
  const rate = totalRecords.length > 0 ? (openRecords.length / totalRecords.length) : 0
  activeAuditContext.value = {
    title: `Auditoría: Tasa de Incidencia Global Nacional`,
    subtitle: `Indicador Maestro del Reporte`,
    scopeBadges: [
      { label: 'Nivel', value: 'Nacional' },
      { label: 'Período', value: 'Semana Completa' }
    ],
    metricValue: `${(rate * 100).toFixed(1)}%`,
    formulaExplanation: `Tasa global corporativa de jornadas abiertas de toda la empresa en el período analizado. Representa el porcentaje de turnos que presentaron omisiones de marcaje respecto a la dotación total evaluada.`,
    mathematicalBreakdown: {
      formula: `(${openRecords.length} casos país / ${totalRecords.length} turnos país) × 100`,
      numeratorLabel: 'Gran Total Casos JA',
      numeratorValue: openRecords.length,
      denominatorLabel: 'Gran Total Dotación Evaluada',
      denominatorValue: totalRecords.length,
      result: `${(rate * 100).toFixed(1)}%`
    },
    primaryRecords: openRecords,
    primaryLabel: `Todas las Jornadas Abiertas (${openRecords.length})`,
    secondaryRecords: totalRecords,
    secondaryLabel: `Todas las Marcas País (${totalRecords.length})`
  }
  isAuditModalOpen.value = true
}

// 4. TD ZONA-SUCURSAL (Casos y Dotación)
const normalizeSucursal = (s: string) => (s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const openAuditSucursalCasos = (zona: string, sucursal: string, fecha?: string, isSubtotal?: boolean) => {
  const matchSuc = (a: AsistenciaRecord) => {
    if (isSubtotal) {
      if (a.zona !== zona) return false
      const visibleSet = new Set(effectiveTable1Sucursales.value.map(s => normalizeSucursal(s)))
      return visibleSet.has(normalizeSucursal(a.sucursal))
    }
    const normTarget = normalizeSucursal(sucursal)
    return a.zona === zona && normalizeSucursal(a.sucursal) === normTarget
  }

  let openRecords: AsistenciaRecord[]
  let allRecords: AsistenciaRecord[]

  if (fecha) {
    openRecords = filteredAsistenciaList.value.filter(a => matchSuc(a) && a.fecha === fecha && a.esJornadaAbierta)
    allRecords = filteredAsistenciaList.value.filter(a => matchSuc(a) && a.fecha === fecha)
    activeAuditContext.value = {
      title: isSubtotal ? `Auditoría Subtotal: ${sucursal}` : `Auditoría Sucursal: ${sucursal}`,
      subtitle: `Zona: ${zona} | Fecha: ${fecha}`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Sucursal', value: sucursal },
        { label: 'Fecha', value: fecha }
      ],
      metricValue: `${openRecords.length} casos`,
      formulaExplanation: isSubtotal
        ? `Subtotal de jornadas abiertas sumando todas las sucursales pertenecientes a la Zona ${zona} el día ${fecha}.`
        : `Conteo de jornadas abiertas detectadas en el local ${sucursal} (${zona}) para el día ${fecha}.`,
      primaryRecords: openRecords,
      primaryLabel: `Casos de Falla (${openRecords.length})`,
      secondaryRecords: allRecords,
      secondaryLabel: `Todos los Turnos (${allRecords.length})`
    }
  } else {
    openRecords = filteredAsistenciaList.value.filter(a => matchSuc(a) && a.esJornadaAbierta)
    allRecords = filteredAsistenciaList.value.filter(a => matchSuc(a))
    activeAuditContext.value = {
      title: isSubtotal ? `Auditoría Subtotal Semanal: ${sucursal}` : `Auditoría Sucursal Semanal: ${sucursal}`,
      subtitle: `Zona: ${zona} | Período Completo`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Sucursal', value: sucursal },
        { label: 'Período', value: 'Semana Completa' }
      ],
      metricValue: `${openRecords.length} casos`,
      formulaExplanation: `Suma acumulada de casos de jornada abierta durante toda la semana analizada en ${sucursal} (${zona}).`,
      primaryRecords: openRecords,
      primaryLabel: `Casos de Falla (${openRecords.length})`,
      secondaryRecords: allRecords,
      secondaryLabel: `Todos los Turnos (${allRecords.length})`
    }
  }
  isAuditModalOpen.value = true
}

const openAuditSucursalDotacion = (zona: string, sucursal: string, fecha?: string, isSubtotal?: boolean) => {
  const matchSuc = (a: AsistenciaRecord) => {
    if (isSubtotal) {
      if (a.zona !== zona) return false
      const visibleSet = new Set(effectiveTable2Sucursales.value.map(s => normalizeSucursal(s)))
      return visibleSet.has(normalizeSucursal(a.sucursal))
    }
    const normTarget = normalizeSucursal(sucursal)
    return a.zona === zona && normalizeSucursal(a.sucursal) === normTarget
  }

  let records: AsistenciaRecord[]
  if (fecha) {
    records = filteredAsistenciaList.value.filter(a => matchSuc(a) && a.fecha === fecha)
    activeAuditContext.value = {
      title: isSubtotal ? `Auditoría Dotación Subtotal: ${sucursal}` : `Auditoría Dotación Local: ${sucursal}`,
      subtitle: `Zona: ${zona} | Fecha: ${fecha}`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Sucursal', value: sucursal },
        { label: 'Fecha', value: fecha }
      ],
      metricValue: `${records.length.toLocaleString('es-CL')} colaboradores`,
      formulaExplanation: `Total de colaboradores con turno programado y activo en ${sucursal} (${zona}) para el día ${fecha}.`,
      primaryRecords: records,
      primaryLabel: `Turnos / Colaboradores (${records.length})`
    }
  } else {
    records = filteredAsistenciaList.value.filter(a => matchSuc(a))
    activeAuditContext.value = {
      title: isSubtotal ? `Auditoría Dotación Acumulada: ${sucursal}` : `Auditoría Dotación Acumulada: ${sucursal}`,
      subtitle: `Zona: ${zona} | Período Completo`,
      scopeBadges: [
        { label: 'Zona', value: zona },
        { label: 'Sucursal', value: sucursal }
      ],
      metricValue: `${records.length.toLocaleString('es-CL')} turnos`,
      formulaExplanation: `Suma acumulada de turnos registrados en ${sucursal} (${zona}) durante la semana.`,
      primaryRecords: records,
      primaryLabel: `Turnos Semanales (${records.length})`
    }
  }
  isAuditModalOpen.value = true
}

// Métricas y Auditorías Analíticas Avanzadas
const supervisoresData = computed(() =>
  computeSupervisoresAnalytics(filteredAsistenciaList.value, filteredDotacionList.value)
)
const localesCriticosData = computed(() =>
  computeLocalesCriticosAnalytics(filteredAsistenciaList.value, filteredDotacionList.value)
)
const reincidentesData = computed(() =>
  computeReincidentesAnalytics(filteredAsistenciaList.value)
)
const heatmapData = computed(() =>
  computeHeatmapDiaZona(filteredAsistenciaList.value)
)
const executiveInsights = computed(() =>
  computeExecutiveInsights(filteredAsistenciaList.value, filteredDotacionList.value)
)

const getPctClass = (val: number) => {
  if (val >= 0.03) return 'font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-1 rounded'
  if (val >= 0.015) return 'font-semibold text-amber-600'
  return 'text-zinc-600 dark:text-zinc-400'
}

// Opciones ECharts: 1. Evolución Diaria
const chartOptionEvolucion = computed(() => {
  const dates = tdZonaData.value.dates
  const zones = tdZonaData.value.table1.rows.map(r => r.rowKey)
  const series = tdZonaData.value.table1.rows.map((r, idx) => {
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e']
    return {
      name: r.rowKey,
      type: 'line',
      smooth: true,
      data: dates.map(d => r.dates[d] || 0),
      itemStyle: { color: colors[idx % colors.length] },
      lineStyle: { width: 3 }
    }
  })

  return {
    tooltip: { trigger: 'axis' },
    legend: { data: zones, top: '2%', textStyle: { color: '#94a3b8' } },
    grid: { left: '3%', right: '4%', bottom: '8%', top: '16%', containLabel: true },
    xAxis: { type: 'category', data: dates, axisLabel: { color: '#94a3b8' } },
    yAxis: { type: 'value', name: 'Casos Abiertos', axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } } },
    series
  }
})

// Opciones ECharts: 2. Tasa % por Zona
const chartOptionTasa = computed(() => {
  const zones = tdZonaData.value.table3.rows.map(r => r.rowKey)
  const rates = tdZonaData.value.table3.rows.map(r => +(r.totalGeneral * 100).toFixed(2))

  return {
    tooltip: { trigger: 'axis', formatter: '{b}: {c}%' },
    grid: { left: '3%', right: '4%', bottom: '8%', top: '12%', containLabel: true },
    xAxis: { type: 'category', data: zones, axisLabel: { color: '#94a3b8' } },
    yAxis: { type: 'value', axisLabel: { formatter: '{value}%', color: '#94a3b8' }, splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.1)' } } },
    series: [
      {
        name: 'Tasa Incidencia %',
        type: 'bar',
        data: rates.map(val => ({
          value: val,
          itemStyle: {
            color: val >= 1.2 ? '#f43f5e' : val >= 1.0 ? '#f59e0b' : '#10b981',
            borderRadius: [4, 4, 0, 0]
          }
        })),
        barMaxWidth: 35
      }
    ]
  }
})

// Opciones ECharts: 3. Heatmap Semanal Día x Zona
const chartOptionHeatmap = computed(() => {
  const data = heatmapData.value
  return {
    tooltip: {
      position: 'top',
      formatter: (params: any) => {
        const d = data.dates[params.value[0]]
        const z = data.zones[params.value[1]]
        const v = params.value[2]
        return `<strong>${z}</strong> (${d})<br/>Casos Abiertos: <b>${v}</b>`
      }
    },
    grid: { left: '3%', right: '4%', bottom: '16%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.dates,
      splitArea: { show: true },
      axisLabel: { color: '#94a3b8', fontSize: 10 }
    },
    yAxis: {
      type: 'category',
      data: data.zones,
      splitArea: { show: true },
      axisLabel: { color: '#94a3b8', fontSize: 11 }
    },
    visualMap: {
      min: 0,
      max: Math.max(data.maxVal, 5),
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      inRange: {
        color: ['#0f766e', '#eab308', '#f43f5e']
      },
      textStyle: { color: '#94a3b8', fontSize: 10 }
    },
    series: [
      {
        name: 'Casos Abiertos',
        type: 'heatmap',
        data: data.matrix,
        label: {
          show: true,
          formatter: (p: any) => (p.value[2] > 0 ? p.value[2] : ''),
          color: '#ffffff',
          fontWeight: 'bold',
          fontSize: 11
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  }
})

// Opciones ECharts: 4. Distribución por Cargo (Columna AT)
const chartOptionCargos = computed(() => {
  const cargoCounts: Record<string, number> = {}
  filteredAsistenciaList.value.filter(a => a.esJornadaAbierta).forEach(a => {
    const c = a.cargoDot || a.cargo || 'SIN CARGO'
    cargoCounts[c] = (cargoCounts[c] || 0) + 1
  })

  const pieData = Object.entries(cargoCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 7)

  return {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: <b>{c}</b> casos ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: '2%',
      top: 'middle',
      textStyle: { color: '#94a3b8', fontSize: 11 }
    },
    series: [
      {
        name: 'Casos por Cargo',
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['40%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#18181b',
          borderWidth: 2
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold',
            color: '#e2e8f0',
            formatter: '{b}\n{c} ({d}%)'
          }
        },
        data: pieData
      }
    ]
  }
})

const handleExport = async () => {
  const isFiltered = isAnyFilterActive.value || isTDZonaSucursalFiltered.value
  let filterSuffix = ''
  if (isFiltered) {
    filterSuffix = `_Filtrado_${activeDates.value.length}D_${table1Zones.value.length}Z`
    if (effectiveTable1Sucursales.value.length < allSucursalesList.value.length) {
      filterSuffix += `_${effectiveTable1Sucursales.value.length}Sucs`
    }
  }
  const filename = `Reporte_Jornadas_Abiertas_Consolidado${filterSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`
  await exportWorkbook(
    props.dotacionList,
    props.asistenciaList,
    filename,
    {
      selectedDates: activeDates.value,
      selectedZones: table1Zones.value,
      selectedSucursales: effectiveTable1Sucursales.value,
      table1Zones: table1Zones.value,
      table1Sucursales: effectiveTable1Sucursales.value,
      table2Zones: table2Zones.value,
      table2Sucursales: effectiveTable2Sucursales.value
    }
  )
}

// Estado del Modal de Guardado en SQLite
const isSaveModalOpen = ref(false)
const isSaving = ref(false)
const saveSuccessMessage = ref('')
const saveForm = ref({
  title: '',
  period: '',
  notes: ''
})

const openSaveModal = () => {
  const dates = tdZonaData.value.dates
  const dateRange = dates.length > 0 ? `${dates[0]} al ${dates[dates.length - 1]}` : ''
  saveForm.value = {
    title: `Reporte Jornadas Abiertas - ${dateRange || 'Semana ' + new Date().toLocaleDateString('es-CL')}${isAnyFilterActive.value ? ' (Filtrado)' : ''}`,
    period: dateRange || 'Semana Operacional',
    notes: isAnyFilterActive.value
      ? `Filtros activos: ${activeDates.value.length} fechas, ${activeZones.value.length} zonas seleccionadas.`
      : 'Excluidos cargos de gestión según regla (Columna AT)'
  }
  isSaveModalOpen.value = true
}

const saveReportToDatabase = async () => {
  if (!saveForm.value.title.trim()) return

  isSaving.value = true
  saveSuccessMessage.value = ''

  try {
    const payload = {
      reportType: 'jornadas',
      title: saveForm.value.title.trim(),
      period: saveForm.value.period.trim(),
      notes: saveForm.value.notes.trim(),
      sourceFiles: ['Dotación Vigente', 'Gestión de Asistencia'],
      summaryKpis: {
        totalDotacion: filteredDotacionList.value.length,
        totalAsistencia: filteredAsistenciaList.value.length,
        totalJornadasAbiertas: tdZonaData.value.table1.grandTotal,
        totalDotacionActiva: tdZonaData.value.table2.grandTotal,
        tasaIncidencia: tdZonaData.value.table3.grandTotal,
        datesCount: tdZonaData.value.dates.length
      },
      excelFilename: `Reporte_JA_${saveForm.value.title.replace(/\s+/g, '_')}.xlsx`,
      datasets: {
        dotacion: filteredDotacionList.value,
        asistencia: filteredAsistenciaList.value
      }
    }

    const res = await $fetch<{ success: boolean; id: string; message: string }>('/api/reports/save', {
      method: 'POST',
      body: payload
    })

    if (res && res.success) {
      isSaveModalOpen.value = false
      saveSuccessMessage.value = `"${saveForm.value.title}" registrado con ID ${res.id.slice(0, 8)}... (${filteredDotacionList.value.length} dotación + ${filteredAsistenciaList.value.length} asistencia).`
    }
  } catch (err: any) {
    console.error('Error al guardar reporte:', err)
    alert(err?.data?.message || err?.message || 'Error al guardar el reporte en la base de datos.')
  } finally {
    isSaving.value = false
  }
}
</script>
