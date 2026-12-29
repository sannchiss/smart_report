<template>
  <div class="space-y-5 animate-fade-in relative min-h-[85vh]">
    <ReportHeader
      title="Asignación de Salas — Consolidado Multi-Semana"
      description="Agrupa y proyecta la totalidad de fechas y semanas calendario (Lunes a Domingo) contenidas en GeoVictoria, cruzadas contra toda la Dotación Vigente por RUT normalizado."
      category="Dotación & Cobertura en Sala"
      badge="Multi-Semana + Auditoría"
      @refresh="resetData"
    />

    <!-- Barra de vistas principales -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="activeTab = 'matriz'"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="activeTab === 'matriz' ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/60'"
        >
          Carga y Matriz ({{ weeks.length }} sem.)
        </button>
        <button
          type="button"
          @click="activeTab = 'supervisores'"
          :disabled="rows.length === 0"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          :class="activeTab === 'supervisores' ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-blue-500/60'"
        >
          Resumen por Supervisor ({{ supervisorSummary.length }})
        </button>
        <button
          type="button"
          @click="activeTab = 'historial'; fetchHistory()"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
          :class="activeTab === 'historial' ? 'bg-purple-600 text-white border-purple-600 shadow-sm' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-purple-500/60'"
        >
          Historial Supabase ({{ historyList.length }})
        </button>
      </div>

      <div v-if="rows.length > 0 && activeTab !== 'historial'" class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :disabled="isSaving"
          @click="saveToCloud"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow cursor-pointer disabled:opacity-60"
        >
          <Database class="w-3.5 h-3.5" />
          <span>{{ isSaving ? 'Guardando...' : 'Guardar en Supabase' }}</span>
        </button>
        <button
          type="button"
          :disabled="isExporting"
          @click="handleExportExcel"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow cursor-pointer disabled:opacity-60"
        >
          <FileSpreadsheet class="w-3.5 h-3.5" />
          <span>{{ isExporting ? 'Generando...' : 'Exportar Excel (.xlsx)' }}</span>
        </button>
      </div>
    </div>

    <!-- Banner de estado -->
    <div
      v-if="statusMsg"
      class="px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2"
      :class="statusError ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'"
    >
      <span>{{ statusMsg }}</span>
      <button type="button" @click="statusMsg = ''" class="opacity-70 hover:opacity-100 cursor-pointer">
        <X class="w-3.5 h-3.5" />
      </button>
    </div>

    <!-- TAB 1: CARGA Y MATRIZ MULTI-SEMANA -->
    <div v-if="activeTab === 'matriz'" class="space-y-4">
      <!-- Zona Dual Drag & Drop -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          class="inspira-card p-4 border-2 border-dashed transition-all cursor-pointer"
          :class="dotacionData ? 'border-emerald-500/50 bg-emerald-500/5' : dragOverBox === 'dot' ? 'border-brand-500 bg-brand-500/5' : 'border-zinc-300 dark:border-zinc-700 hover:border-brand-500/60'"
          @dragover.prevent="dragOverBox = 'dot'"
          @dragleave="dragOverBox = null"
          @drop.prevent="onDropFile"
          @click="dotInputRef?.click()"
        >
          <input ref="dotInputRef" type="file" accept=".xlsx,.xls" class="hidden" @change="onFileInputChange" />
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users class="w-5 h-5" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">1. Dotación Vigente (.xlsx)</h3>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" :class="dotacionData ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'">
                  {{ dotacionData ? `${dotacionData.workers.length} trabajadores` : 'Pendiente' }}
                </span>
              </div>
              <p class="text-[11px] text-zinc-500 mt-0.5 truncate">
                {{ dotacionData ? dotacionData.fileName : 'Detectado por columnas internas (RUT, Inicio Contrato, Supervisor).' }}
              </p>
            </div>
          </div>
        </div>

        <div
          class="inspira-card p-4 border-2 border-dashed transition-all cursor-pointer"
          :class="geoData ? 'border-emerald-500/50 bg-emerald-500/5' : dragOverBox === 'geo' ? 'border-purple-500 bg-purple-500/5' : 'border-zinc-300 dark:border-zinc-700 hover:border-purple-500/60'"
          @dragover.prevent="dragOverBox = 'geo'"
          @dragleave="dragOverBox = null"
          @drop.prevent="onDropFile"
          @click="geoInputRef?.click()"
        >
          <input ref="geoInputRef" type="file" accept=".xlsx,.xls" class="hidden" @change="onFileInputChange" />
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <CalendarCheck class="w-5 h-5" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">2. Asistencia / Planificación GeoVictoria (.xlsx)</h3>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold" :class="geoData ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'">
                  {{ geoData ? `${geoData.totalRows.toLocaleString('es-CL')} turnos · ${geoData.weeks.length} sem.` : 'Pendiente' }}
                </span>
              </div>
              <p class="text-[11px] text-zinc-500 mt-0.5 truncate">
                {{ geoData ? `${geoData.fileName} (${periodLabel})` : 'Detectado por columnas internas (Identificador, Grupo, Fecha, Turno).' }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div v-if="isParsing" class="inspira-card p-6 text-center text-xs text-zinc-500">
        <Loader2 class="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
        <span>Barriendo todas las semanas y fechas de GeoVictoria (40.000+ filas)...</span>
      </div>

      <template v-if="rows.length > 0">
        <!-- KPI Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div class="inspira-card p-4">
            <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Dotación Vigente</div>
            <div class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
              {{ summary.totalDotacion.toLocaleString('es-CL') }}
            </div>
            <div class="text-[11px] text-zinc-500 mt-0.5">
              {{ periodLabel }}
            </div>
          </div>

          <div class="inspira-card p-4">
            <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Con Asignación (Mes)</div>
            <div class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {{ summary.conAsignacion.toLocaleString('es-CL') }}
            </div>
            <div class="text-[11px] text-zinc-500 mt-0.5">
              {{ summary.multiSala }} multi-sala · {{ summary.conPermiso }} c/permiso
            </div>
          </div>

          <div class="inspira-card p-4">
            <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Sin Asignación (Mes)</div>
            <div class="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
              {{ summary.sinAsignacion.toLocaleString('es-CL') }}
            </div>
            <div class="text-[11px] text-zinc-500 mt-0.5">
              0 turnos en todo el período
            </div>
          </div>

          <button
            type="button"
            @click="filters.jornada = filters.jornada === 'noche' ? 'all' : 'noche'"
            class="inspira-card p-4 text-left transition-all cursor-pointer"
            :class="filters.jornada === 'noche' ? 'border-violet-500 ring-2 ring-violet-500/30 bg-violet-500/10' : 'hover:border-violet-500/50'"
            title="Clic para filtrar trabajadores con Turno Noche (inicio ≥ 21:00 o < 05:00)"
          >
            <div class="text-[10px] font-bold uppercase tracking-wider text-violet-500 dark:text-violet-400">
              🌙 Turno Noche (≥ 21:00)
            </div>
            <div class="text-2xl font-extrabold font-mono text-violet-600 dark:text-violet-300 mt-1">
              {{ nightShiftCount.toLocaleString('es-CL') }}
            </div>
            <div class="text-[11px] text-zinc-500 mt-0.5">
              {{ filters.jornada === 'noche' ? 'Filtro activo (clic quitar)' : 'Clic para filtrar' }}
            </div>
          </button>

          <div class="inspira-card p-4">
            <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">% Cobertura Período</div>
            <div class="text-2xl font-extrabold font-mono mt-1" :class="summary.coberturaPct >= 0.85 ? 'text-emerald-600 dark:text-emerald-400' : summary.coberturaPct >= 0.7 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'">
              {{ (summary.coberturaPct * 100).toFixed(1) }}%
            </div>
            <div class="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 mt-2 overflow-hidden">
              <div
                class="h-full rounded-full transition-all"
                :class="summary.coberturaPct >= 0.85 ? 'bg-emerald-500' : summary.coberturaPct >= 0.7 ? 'bg-amber-500' : 'bg-rose-500'"
                :style="{ width: `${Math.min(100, summary.coberturaPct * 100)}%` }"
              />
            </div>
          </div>
        </div>

        <!-- Tabs rápidos de Semana + Leyenda -->
        <div class="inspira-card p-3 space-y-2.5">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              @click="selectedWeekKey = 'all'"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
              :class="selectedWeekKey === 'all' ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600 shadow-sm' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/50'"
            >
              Todas las Semanas (Mes Completo) · {{ summary.conAsignacion }}
            </button>
            <button
              v-for="(wk, wi) in weeks"
              :key="wk.key"
              type="button"
              @click="selectedWeekKey = wk.key"
              class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
              :class="selectedWeekKey === wk.key ? weekTabActiveClass(wi) : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'"
            >
              {{ wk.name }} ({{ wk.shortRange }}) · {{ wk.assignedWorkersCount }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">● Turno día</span>
            <span class="px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-600 dark:text-violet-300">🌙 Noche (inicio ≥21:00 o &lt;05:00)</span>
            <span class="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">● Libre / No Planif.</span>
            <span class="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400">● Permiso / Vac.</span>
            <span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">● Sin registro</span>
            <span class="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800/60 text-zinc-400">— Fuera del rango archivo</span>
          </div>
        </div>

        <!-- Buscador Instantáneo + Toggle Turno Noche + Filtros -->
        <div class="inspira-card p-3.5 space-y-2.5 text-xs">
          <div class="flex flex-col lg:flex-row lg:items-center gap-2.5">
            <div class="relative flex-1">
              <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="filters.search"
                type="text"
                placeholder="Buscar por Nombre, Apellido o RUT..."
                class="w-full pl-9 pr-9 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              <button
                v-if="filters.search"
                type="button"
                @click="filters.search = ''"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X class="w-3.5 h-3.5" />
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                @click="filters.jornada = 'all'"
                class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
                :class="filters.jornada === 'all' ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-slate-900 dark:border-zinc-100' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'"
              >
                Todos
              </button>
              <button
                type="button"
                @click="filters.jornada = 'noche'"
                class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
                :class="filters.jornada === 'noche' ? 'bg-violet-600 text-white border-violet-600 shadow-sm' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-violet-500/60'"
              >
                🌙 Turno Noche (≥ 21:00)
              </button>
              <button
                type="button"
                @click="filters.jornada = 'dia'"
                class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer"
                :class="filters.jornada === 'dia' ? 'bg-amber-500 text-white border-amber-500 shadow-sm' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-amber-500/60'"
              >
                ☀️ Turno Día
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <select v-model="filters.supervisor" class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
              <option value="">Supervisor: Todos</option>
              <option v-for="s in supervisorOptions" :key="s" :value="s">{{ s }}</option>
            </select>
            <select v-model="filters.cargo" class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
              <option value="">Cargo: Todos</option>
              <option v-for="c in cargoOptions" :key="c" :value="c">{{ c }}</option>
            </select>
            <select v-model="filters.sala" class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
              <option value="">Sala: Todas</option>
              <option v-for="sl in salaOptions" :key="sl" :value="sl">{{ sl }}</option>
            </select>
            <select v-model="filters.sindicalizado" class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
              <option value="all">Sindicalizado: Todos</option>
              <option value="si">Sí</option>
              <option value="no">No</option>
            </select>
            <select v-model="filters.estado" class="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
              <option value="all">Estado: Todos</option>
              <option value="con_asignacion">Con Asignación</option>
              <option value="sin_asignacion">Sin Asignación</option>
              <option value="multi_sala">Multi-sala</option>
              <option value="permiso">Con Permiso/Vac.</option>
            </select>
          </div>
        </div>

        <!-- Tabla Matriz Multi-Semana con Navegación Horizontal Avanzada -->
        <div class="inspira-card overflow-hidden">
          <!-- Barra de control superior: conteo, salto por semanas, flechas, vista compacta y paginación -->
          <div class="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-zinc-600 dark:text-zinc-300">
                Mostrando <strong class="font-mono">{{ paginatedRows.length }}</strong> de <strong class="font-mono">{{ filteredRows.length }}</strong>
              </span>

              <!-- Salto rápido por semana (solo cuando hay >1 semana visible) -->
              <div v-if="activeWeeks.length > 1" class="flex flex-wrap items-center gap-1 pl-2 border-l border-zinc-300 dark:border-zinc-700">
                <button
                  type="button"
                  @click="scrollByWeek(-1)"
                  class="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold cursor-pointer"
                  title="Desplazar 1 semana a la izquierda"
                >
                  ◀
                </button>
                <button
                  v-for="(wk, wi) in activeWeeks"
                  :key="`jump-${wk.key}`"
                  type="button"
                  @click="scrollToWeek(wi)"
                  class="px-2 py-1 rounded-md border text-[11px] font-bold transition-all cursor-pointer"
                  :class="visibleWeekIdx === wi
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 hover:border-emerald-500/60'"
                  :title="`Ir a ${wk.label}`"
                >
                  Sem {{ wk.index }}
                </button>
                <button
                  type="button"
                  @click="scrollByWeek(1)"
                  class="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold cursor-pointer"
                  title="Desplazar 1 semana a la derecha"
                >
                  ▶
                </button>
              </div>

              <!-- Toggle Modo Enfoque Calendario -->
              <button
                type="button"
                @click="toggleCompactMode"
                class="px-2.5 py-1 rounded-md border text-[11px] font-bold transition-all cursor-pointer"
                :class="compactMode
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 hover:border-indigo-500/60'"
                title="Ocultar Supervisor/Cargo y Salas del Período para ampliar los días"
              >
                ↔ {{ compactMode ? 'Vista Expandida' : 'Vista Compacta' }}
              </button>
            </div>

            <div class="flex items-center gap-2 font-mono">
              <span class="hidden xl:inline text-[10px] font-sans text-zinc-400">Shift+Rueda o arrastra</span>
              <button
                type="button"
                :disabled="page <= 1"
                @click="page--"
                class="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 disabled:opacity-40 cursor-pointer"
              >
                ‹ Ant.
              </button>
              <span>Pág. {{ page }} / {{ totalPages }}</span>
              <button
                type="button"
                :disabled="page >= totalPages"
                @click="page++"
                class="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 disabled:opacity-40 cursor-pointer"
              >
                Sig. ›
              </button>
            </div>
          </div>

          <!-- Scrollbar horizontal superior sincronizado -->
          <div
            ref="topScrollRef"
            class="overflow-x-auto overflow-y-hidden h-3 bg-zinc-100 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800"
            @scroll="syncFromTopScroll"
          >
            <div :style="{ width: `${tableScrollWidth}px`, height: '1px' }" />
          </div>

          <div
            ref="tableScrollRef"
            class="overflow-auto max-h-[68vh] select-none"
            :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
            @scroll="syncFromTableScroll"
            @wheel="onTableWheel"
            @mousedown="onDragStart"
            @mousemove="onDragMove"
            @mouseup="onDragEnd"
            @mouseleave="onDragEnd"
          >
            <table ref="tableElRef" class="w-full text-[11px] border-collapse">
              <thead class="sticky top-0 z-30 text-white">
                <!-- Fila 1: Encabezados agrupados por Semana -->
                <tr>
                  <th
                    :colspan="compactMode ? 2 : 4"
                    class="py-1.5 px-3 text-left sticky left-0 z-40 bg-slate-950 border-r-2 border-slate-600 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.45)] text-[10px] uppercase tracking-wider"
                  >
                    Resumen Trabajador — {{ selectedWeekKey === 'all' ? periodLabel : activeWeeks[0]?.label }}
                  </th>
                  <th
                    v-for="(wk, wi) in activeWeeks"
                    :key="`grp-${wk.key}`"
                    colspan="7"
                    class="py-1.5 px-2 text-center border-r-2 border-white/30 text-[10px] font-extrabold uppercase tracking-wider"
                    :class="weekHeaderBgClass(wi)"
                  >
                    {{ wk.label }}
                  </th>
                </tr>
                <!-- Fila 2: Columnas fijas + días Lun..Dom -->
                <tr class="bg-slate-900">
                  <th class="py-2 px-3 text-left sticky left-0 z-40 bg-slate-900 min-w-[210px] w-[210px] border-r border-slate-700">
                    Trabajador / RUT
                  </th>
                  <th
                    v-if="!compactMode"
                    class="py-2 px-3 text-left sticky left-[210px] z-40 bg-slate-900 min-w-[180px] w-[180px] border-r border-slate-700"
                  >
                    Supervisor / Cargo
                  </th>
                  <th
                    v-if="!compactMode"
                    class="py-2 px-2.5 text-left sticky left-[390px] z-40 bg-slate-900 min-w-[185px] w-[185px] border-r border-slate-700"
                  >
                    Salas del Período
                  </th>
                  <th
                    class="py-2 px-2 text-center sticky z-40 bg-slate-900 min-w-[78px] w-[78px] border-r-2 border-slate-600 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.45)]"
                    :class="compactMode ? 'left-[210px]' : 'left-[575px]'"
                  >
                    Días Plan.
                  </th>
                  <template v-for="(wk, wi) in activeWeeks" :key="`sub-${wk.key}`">
                    <th
                      v-for="(wd, di) in wk.days"
                      :key="`${wk.key}-${wd.isoDate}`"
                      class="py-2 px-1.5 text-center min-w-[125px] w-[125px] font-mono text-[10px]"
                      :class="[
                        di === 6 ? 'border-r-2 border-slate-500' : 'border-r border-slate-700',
                        !wd.inFileRange ? 'opacity-50' : ''
                      ]"
                    >
                      {{ wd.label }}
                    </th>
                  </template>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                <tr
                  v-for="r in paginatedRows"
                  :key="r.rut"
                  @click="onRowClick(r)"
                  class="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 cursor-pointer transition-colors"
                >
                  <td class="py-2 px-3 sticky left-0 z-20 bg-inherit border-r border-zinc-200 dark:border-zinc-800 min-w-[210px] w-[210px]">
                    <div class="font-bold text-zinc-900 dark:text-zinc-100 leading-tight truncate max-w-[195px]" :title="r.nombre">
                      {{ r.nombre }}
                    </div>
                    <div class="flex flex-wrap items-center gap-1 mt-0.5 font-mono text-[10px] text-zinc-500">
                      <span>{{ r.rutDisplay || r.rut }}</span>
                      <span
                        v-if="r.multiSala"
                        class="px-1 py-0.2 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400 font-bold"
                        :title="r.salasUnicas.join(' | ')"
                      >
                        {{ r.salasUnicas.length }}s
                      </span>
                      <span
                        v-if="isRowNight(r)"
                        class="px-1 py-0.2 rounded bg-violet-600/20 text-violet-700 dark:text-violet-300 font-bold"
                        title="Tiene al menos un Turno Nocturno (inicio ≥ 21:00 o < 05:00)"
                      >
                        🌙
                      </span>
                    </div>
                  </td>
                  <td
                    v-if="!compactMode"
                    class="py-2 px-3 sticky left-[210px] z-20 bg-inherit border-r border-zinc-200 dark:border-zinc-800 min-w-[180px] w-[180px]"
                  >
                    <div class="font-semibold text-zinc-800 dark:text-zinc-200 truncate max-w-[165px]" :title="r.supervisor">
                      {{ r.supervisor }}
                    </div>
                    <div class="text-[10px] text-zinc-500 truncate max-w-[165px]" :title="`${r.cargo} · ${r.sucursal}`">
                      {{ r.cargo }}
                    </div>
                  </td>
                  <td
                    v-if="!compactMode"
                    class="py-2 px-2.5 sticky left-[390px] z-20 bg-inherit border-r border-zinc-200 dark:border-zinc-800 min-w-[185px] w-[185px]"
                  >
                    <div v-if="r.salasUnicas.length > 0" class="text-[10px] text-zinc-700 dark:text-zinc-300 line-clamp-2" :title="r.salasUnicas.join(' | ')">
                      {{ r.salasUnicas[0] }}<span v-if="r.salasUnicas.length > 1" class="text-purple-600 dark:text-purple-400 font-bold"> +{{ r.salasUnicas.length - 1 }}</span>
                    </div>
                    <span v-else class="text-[10px] text-zinc-400">—</span>
                  </td>
                  <td
                    class="py-2 px-2 text-center sticky z-20 bg-inherit border-r-2 border-zinc-300 dark:border-slate-700 shadow-[4px_0_12px_-4px_rgba(0,0,0,0.28)] font-mono font-extrabold text-xs min-w-[78px] w-[78px]"
                    :class="[
                      compactMode ? 'left-[210px]' : 'left-[575px]',
                      getDisplayedDaysCount(r) > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'
                    ]"
                  >
                    {{ getDisplayedDaysCount(r) }}
                  </td>
                  <template v-for="wk in activeWeeks" :key="`row-${r.rut}-${wk.key}`">
                    <td
                      v-for="(wd, di) in wk.days"
                      :key="`${r.rut}-${wd.isoDate}`"
                      class="py-1.5 px-1 text-center align-middle"
                      :class="di === 6 ? 'border-r-2 border-zinc-300 dark:border-zinc-700' : 'border-r border-zinc-200/60 dark:border-zinc-800/60'"
                    >
                      <div
                        v-if="r.days[wd.isoDate]?.status === 'asignado'"
                        class="px-1.5 py-1 rounded-lg border"
                        :class="isDayNight(r.days[wd.isoDate])
                          ? 'bg-violet-600/20 dark:bg-violet-950/70 border-violet-500/50 text-violet-900 dark:text-violet-200'
                          : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200'"
                        :title="`${r.days[wd.isoDate].horarioRaw} | ${r.days[wd.isoDate].sala}${r.days[wd.isoDate].permiso && r.days[wd.isoDate].permiso !== 'Ninguno' ? ' | Permiso: ' + r.days[wd.isoDate].permiso : ''}`"
                      >
                        <div class="font-mono font-bold text-[10px]">
                          <span v-if="isDayNight(r.days[wd.isoDate])" class="mr-0.5">🌙</span>{{ r.days[wd.isoDate].horarioClean }}
                        </div>
                        <div
                          class="text-[9px] truncate max-w-[112px] mx-auto"
                          :class="isDayNight(r.days[wd.isoDate]) ? 'text-violet-800/80 dark:text-violet-300/80' : 'text-emerald-700/80 dark:text-emerald-300/80'"
                        >
                          {{ r.days[wd.isoDate].sala }}
                        </div>
                      </div>
                      <span
                        v-else-if="r.days[wd.isoDate]?.status === 'libre'"
                        class="inline-block px-2 py-0.5 rounded-md bg-slate-200/90 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px]"
                      >
                        LIBRE
                      </span>
                      <span
                        v-else-if="r.days[wd.isoDate]?.status === 'no_planificado'"
                        class="inline-block px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-medium text-[9px]"
                        title="GeoVictoria: Turno = No Planificado"
                      >
                        Libre / No Planif.
                      </span>
                      <span
                        v-else-if="r.days[wd.isoDate]?.status === 'permiso'"
                        class="inline-block px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold text-[10px] truncate max-w-[112px]"
                        :title="r.days[wd.isoDate].permiso"
                      >
                        {{ r.days[wd.isoDate].permiso }}
                      </span>
                      <span
                        v-else-if="r.days[wd.isoDate]?.status === 'fuera_rango'"
                        class="text-zinc-300 dark:text-zinc-600 text-[10px]"
                      >
                        —
                      </span>
                      <span
                        v-else
                        class="inline-block px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold text-[9px]"
                      >
                        Sin registro
                      </span>
                    </td>
                  </template>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </div>

    <!-- TAB 2: RESUMEN POR SUPERVISOR -->
    <div v-else-if="activeTab === 'supervisores'" class="inspira-card overflow-hidden">
      <div class="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
          Cobertura Multi-Semana por Supervisor ({{ periodLabel }})
        </h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-xs border-collapse">
          <thead class="bg-slate-900 text-white">
            <tr>
              <th class="py-2.5 px-4 text-left">Supervisor</th>
              <th class="py-2.5 px-3 text-left">Zona</th>
              <th class="py-2.5 px-3 text-center">Dotación</th>
              <th class="py-2.5 px-3 text-center">Con Turno</th>
              <th class="py-2.5 px-3 text-center">Sin Turno</th>
              <th class="py-2.5 px-3 text-center">🌙 Noche</th>
              <th class="py-2.5 px-3 text-center">% Mes</th>
              <th v-for="wk in weeks" :key="`sh-${wk.key}`" class="py-2.5 px-2.5 text-center font-mono text-[11px]">
                {{ wk.name }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
            <tr
              v-for="s in supervisorSummary"
              :key="`${s.supervisor}-${s.zona}`"
              class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer"
              @click="filters.supervisor = s.supervisor; activeTab = 'matriz'"
            >
              <td class="py-2.5 px-4 font-bold text-zinc-900 dark:text-zinc-100">{{ s.supervisor }}</td>
              <td class="py-2.5 px-3 text-zinc-500">{{ s.zona }}</td>
              <td class="py-2.5 px-3 text-center font-mono">{{ s.totalDotacion }}</td>
              <td class="py-2.5 px-3 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold">{{ s.conAsignacion }}</td>
              <td class="py-2.5 px-3 text-center font-mono text-rose-600 dark:text-rose-400 font-bold">{{ s.sinAsignacion }}</td>
              <td class="py-2.5 px-3 text-center font-mono text-violet-600 dark:text-violet-400 font-bold">{{ s.turnoNoche }}</td>
              <td class="py-2.5 px-3 text-center font-mono font-extrabold" :class="s.coberturaPct >= 0.85 ? 'text-emerald-600 dark:text-emerald-400' : s.coberturaPct >= 0.7 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'">
                {{ (s.coberturaPct * 100).toFixed(1) }}%
              </td>
              <td v-for="wk in weeks" :key="`sc-${s.supervisor}-${wk.key}`" class="py-2.5 px-2.5 text-center font-mono text-[11px]">
                {{ s.totalDotacion > 0 ? `${(((s.byWeekAssigned?.[wk.key] || 0) / s.totalDotacion) * 100).toFixed(0)}%` : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB 3: HISTORIAL SUPABASE -->
    <div v-else class="space-y-3">
      <div v-if="historyLoading" class="inspira-card py-10 text-center text-xs text-zinc-400">
        Cargando historial desde Supabase...
      </div>
      <div v-else-if="historyList.length === 0" class="inspira-card p-10 text-center text-xs text-zinc-500">
        Aún no hay períodos guardados en Supabase. Procesa Dotación Vigente + GeoVictoria y pulsa <strong>Guardar en Supabase</strong>.
      </div>
      <div v-else class="space-y-2.5">
        <div
          v-for="h in historyList"
          :key="h.weekStart"
          class="inspira-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <div class="text-sm font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ h.weekLabel }}</div>
            <div class="text-[11px] text-zinc-500 mt-0.5">
              {{ h.summary?.totalDotacion ?? 0 }} trabajadores ·
              <span class="text-emerald-600 dark:text-emerald-400 font-bold">{{ h.summary?.conAsignacion ?? 0 }} asignados</span> ·
              <span class="text-rose-600 dark:text-rose-400 font-bold">{{ h.summary?.sinAsignacion ?? 0 }} sin asignar</span> ·
              Cobertura: <strong class="font-mono">{{ ((h.summary?.coberturaPct ?? 0) * 100).toFixed(1) }}%</strong>
            </div>
            <div class="text-[10px] text-zinc-400 font-mono mt-0.5">
              {{ h.dotacionFileName }} · {{ h.geoFileName }}
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              @click="loadHistoryWeek(h.weekStart)"
              class="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
            >
              Abrir Período
            </button>
            <button
              type="button"
              @click="deleteHistoryWeek(h.weekStart)"
              class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
              title="Eliminar período"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Drill-Down Trabajador (Todas las Semanas) -->
    <div
      v-if="selectedWorker"
      class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 backdrop-blur-sm p-4"
      @click.self="selectedWorker = null"
    >
      <div class="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        <div class="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 class="text-sm font-extrabold">{{ selectedWorker.nombre }}</h3>
            <p class="text-[11px] text-slate-300 font-mono">
              {{ selectedWorker.rutDisplay || selectedWorker.rut }} · {{ selectedWorker.cargo }} · {{ selectedWorker.diasAsignados }} días planificados
            </p>
          </div>
          <button type="button" @click="selectedWorker = null" class="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer">
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="p-5 overflow-y-auto space-y-4 text-xs">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div class="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div class="text-[10px] text-zinc-400 uppercase">Supervisor</div>
              <div class="font-bold mt-0.5">{{ selectedWorker.supervisor }}</div>
            </div>
            <div class="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div class="text-[10px] text-zinc-400 uppercase">Contrato</div>
              <div class="font-mono mt-0.5">{{ selectedWorker.inicioContrato || '—' }} → {{ selectedWorker.finEstimado || selectedWorker.claseContrato || 'Indef.' }}</div>
            </div>
            <div class="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div class="text-[10px] text-zinc-400 uppercase">Sindicalizado</div>
              <div class="font-bold mt-0.5">{{ selectedWorker.sindicalizado ? `Sí (${selectedWorker.sindicatoNombre})` : 'No' }}</div>
            </div>
          </div>

          <div v-for="wk in weeks" :key="`mw-${wk.key}`" class="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div class="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 font-bold flex items-center justify-between">
              <span>{{ wk.label }}</span>
              <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                {{ selectedWorker.byWeek?.[wk.key]?.diasAsignados ?? 0 }} días plan.
              </span>
            </div>
            <table class="w-full text-[11px]">
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr v-for="wd in wk.days" :key="`md-${wd.isoDate}`">
                  <td class="py-1.5 px-3 font-mono font-bold w-24">{{ wd.label }}</td>
                  <td class="py-1.5 px-3 font-mono w-44">
                    <span v-if="selectedWorker.days[wd.isoDate]?.status === 'asignado'" :class="isDayNight(selectedWorker.days[wd.isoDate]) ? 'text-violet-600 dark:text-violet-400 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-bold'">
                      <span v-if="isDayNight(selectedWorker.days[wd.isoDate])">🌙 </span>{{ selectedWorker.days[wd.isoDate].horarioClean }}
                    </span>
                    <span v-else-if="selectedWorker.days[wd.isoDate]?.status === 'libre'" class="text-slate-500 font-bold">LIBRE</span>
                    <span v-else-if="selectedWorker.days[wd.isoDate]?.status === 'no_planificado'" class="text-slate-400">Libre / No Planif.</span>
                    <span v-else-if="selectedWorker.days[wd.isoDate]?.status === 'permiso'" class="text-sky-600 dark:text-sky-400 font-bold">{{ selectedWorker.days[wd.isoDate].permiso }}</span>
                    <span v-else-if="selectedWorker.days[wd.isoDate]?.status === 'fuera_rango'" class="text-zinc-400">—</span>
                    <span v-else class="text-rose-500 font-semibold">Sin registro</span>
                  </td>
                  <td class="py-1.5 px-3">{{ selectedWorker.days[wd.isoDate]?.sala || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="flex justify-end">
            <button
              type="button"
              @click="copyWorkerSummary(selectedWorker)"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <Copy class="w-3.5 h-3.5" />
              <span>{{ copiedWorker ? '¡Copiado!' : 'Copiar resumen completo' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, reactive, computed, watch, onMounted, nextTick } from 'vue'
import {
  CalendarCheck,
  Copy,
  Database,
  FileSpreadsheet,
  Loader2,
  Search,
  Trash2,
  Users,
  X
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import {
  parseAsignacionFile,
  buildAsignacionFullMatrix,
  exportAsignacionSalasExcel,
  isNightShift,
  normalizeSearchText,
  type DotacionParsedData,
  type GeoParsedData,
  type GeoWeekBlock,
  type GeoDayTurn,
  type AsignacionRow,
  type AsignacionSummary,
  type SupervisorSummaryRow
} from '~/composables/useAsignacionSalas'

const activeTab = ref<'matriz' | 'supervisores' | 'historial'>('matriz')
const dotInputRef = ref<HTMLInputElement | null>(null)
const geoInputRef = ref<HTMLInputElement | null>(null)
const dragOverBox = ref<'dot' | 'geo' | null>(null)

const dotacionData = shallowRef<DotacionParsedData | null>(null)
const geoData = shallowRef<GeoParsedData | null>(null)

const weeks = shallowRef<GeoWeekBlock[]>([])
const periodLabel = ref('')
const selectedWeekKey = ref<'all' | string>('all')
const rows = shallowRef<AsignacionRow[]>([])
const supervisorSummary = shallowRef<SupervisorSummaryRow[]>([])
const summary = reactive<AsignacionSummary>({
  totalDotacion: 0,
  conAsignacion: 0,
  sinAsignacion: 0,
  conPermiso: 0,
  multiSala: 0,
  turnoNoche: 0,
  coberturaPct: 0
})

const isParsing = ref(false)
const isSaving = ref(false)
const isExporting = ref(false)
const statusMsg = ref('')
const statusError = ref(false)

const historyList = ref<any[]>([])
const historyLoading = ref(false)
const selectedWorker = shallowRef<AsignacionRow | null>(null)
const copiedWorker = ref(false)

const filters = reactive({
  search: '',
  supervisor: '',
  cargo: '',
  sala: '',
  sindicalizado: 'all' as 'all' | 'si' | 'no',
  estado: 'all' as 'all' | 'con_asignacion' | 'sin_asignacion' | 'multi_sala' | 'permiso',
  jornada: 'all' as 'all' | 'noche' | 'dia'
})

const page = ref(1)
const pageSize = 100

// Navegación horizontal avanzada + Modo Enfoque Calendario
const WEEK_SCROLL_WIDTH = 7 * 125 // 7 columnas min-w-[125px]
const topScrollRef = ref<HTMLElement | null>(null)
const tableScrollRef = ref<HTMLElement | null>(null)
const tableElRef = ref<HTMLTableElement | null>(null)
const tableScrollWidth = ref(1800)
const visibleWeekIdx = ref(0)
const compactMode = ref(false)
const isDragging = ref(false)
let syncLock = false
let dragStartX = 0
let dragStartScrollLeft = 0
let didDragMove = false

const updateScrollWidth = async () => {
  await nextTick()
  if (tableElRef.value) {
    tableScrollWidth.value = tableElRef.value.scrollWidth
  }
}

const syncFromTopScroll = () => {
  if (syncLock || !topScrollRef.value || !tableScrollRef.value) return
  syncLock = true
  tableScrollRef.value.scrollLeft = topScrollRef.value.scrollLeft
  visibleWeekIdx.value = Math.min(
    Math.max(0, activeWeeks.value.length - 1),
    Math.floor((topScrollRef.value.scrollLeft + WEEK_SCROLL_WIDTH * 0.35) / WEEK_SCROLL_WIDTH)
  )
  syncLock = false
}

const syncFromTableScroll = () => {
  if (syncLock || !tableScrollRef.value) return
  syncLock = true
  if (topScrollRef.value) {
    topScrollRef.value.scrollLeft = tableScrollRef.value.scrollLeft
  }
  visibleWeekIdx.value = Math.min(
    Math.max(0, activeWeeks.value.length - 1),
    Math.floor((tableScrollRef.value.scrollLeft + WEEK_SCROLL_WIDTH * 0.35) / WEEK_SCROLL_WIDTH)
  )
  syncLock = false
}

const scrollToWeek = (idx: number) => {
  if (!tableScrollRef.value) return
  visibleWeekIdx.value = idx
  tableScrollRef.value.scrollTo({ left: idx * WEEK_SCROLL_WIDTH, behavior: 'smooth' })
}

const scrollByWeek = (dir: -1 | 1) => {
  if (!tableScrollRef.value) return
  const target = Math.max(0, tableScrollRef.value.scrollLeft + dir * WEEK_SCROLL_WIDTH)
  tableScrollRef.value.scrollTo({ left: target, behavior: 'smooth' })
}

const toggleCompactMode = async () => {
  compactMode.value = !compactMode.value
  await updateScrollWidth()
}

const onTableWheel = (e: WheelEvent) => {
  if (!tableScrollRef.value) return
  if (e.shiftKey && Math.abs(e.deltaY) > 0) {
    e.preventDefault()
    tableScrollRef.value.scrollLeft += e.deltaY
  }
}

const onDragStart = (e: MouseEvent) => {
  if (!tableScrollRef.value || e.button !== 0) return
  isDragging.value = true
  didDragMove = false
  dragStartX = e.clientX
  dragStartScrollLeft = tableScrollRef.value.scrollLeft
}

const onDragMove = (e: MouseEvent) => {
  if (!isDragging.value || !tableScrollRef.value) return
  const dx = e.clientX - dragStartX
  if (Math.abs(dx) > 6) didDragMove = true
  tableScrollRef.value.scrollLeft = dragStartScrollLeft - dx
}

const onDragEnd = () => {
  isDragging.value = false
}

const onRowClick = (r: AsignacionRow) => {
  if (didDragMove) {
    didDragMove = false
    return
  }
  selectedWorker.value = r
}

const activeWeeks = computed(() => {
  if (selectedWeekKey.value === 'all') return weeks.value
  return weeks.value.filter((w) => w.key === selectedWeekKey.value)
})

watch([activeWeeks, page, () => rows.value.length], () => {
  updateScrollWidth()
})

const weekHeaderBgClass = (idx: number) => {
  const palette = ['bg-blue-700', 'bg-teal-700', 'bg-violet-700', 'bg-amber-700', 'bg-rose-700', 'bg-sky-700']
  return palette[idx % palette.length]
}

const weekTabActiveClass = (idx: number) => {
  const palette = [
    'bg-blue-700 text-white border-blue-700 shadow-sm',
    'bg-teal-700 text-white border-teal-700 shadow-sm',
    'bg-violet-700 text-white border-violet-700 shadow-sm',
    'bg-amber-700 text-white border-amber-700 shadow-sm',
    'bg-rose-700 text-white border-rose-700 shadow-sm'
  ]
  return palette[idx % palette.length]
}

const isDayNight = (turn: GeoDayTurn | undefined): boolean => {
  if (!turn || turn.status !== 'asignado') return false
  return isNightShift(turn.horarioRaw || turn.horarioClean)
}

const isRowNight = (r: AsignacionRow): boolean => {
  return activeWeeks.value.some((wk) => wk.days.some((wd) => isDayNight(r.days[wd.isoDate])))
}

const getDisplayedDaysCount = (r: AsignacionRow): number => {
  if (selectedWeekKey.value === 'all') return r.diasAsignados
  return r.byWeek?.[selectedWeekKey.value]?.diasAsignados ?? 0
}

const nightShiftCount = computed(() => rows.value.filter((r) => isRowNight(r)).length)

const runCross = () => {
  if (!dotacionData.value || !geoData.value) return
  const res = buildAsignacionFullMatrix(dotacionData.value.workers, geoData.value)
  weeks.value = res.weeks
  periodLabel.value = res.periodLabel
  rows.value = res.rows
  supervisorSummary.value = res.supervisorSummary
  Object.assign(summary, res.summary)
  selectedWeekKey.value = 'all'
  page.value = 1
}

const processFiles = async (files: FileList | File[]) => {
  isParsing.value = true
  statusMsg.value = ''
  statusError.value = false
  try {
    for (const file of Array.from(files)) {
      if (file.name.startsWith('~$')) continue
      const parsed = await parseAsignacionFile(file)
      if (parsed.type === 'dotacion') {
        dotacionData.value = parsed.data
        statusMsg.value = `Dotación Vigente cargada: ${parsed.data.workers.length} trabajadores.`
      } else {
        geoData.value = parsed.data
        periodLabel.value = `${parsed.data.minDate} al ${parsed.data.maxDate}`
        statusMsg.value = `GeoVictoria cargado: ${parsed.data.totalRows.toLocaleString('es-CL')} registros en ${parsed.data.weeks.length} semanas.`
      }
    }
    if (dotacionData.value && geoData.value) {
      runCross()
      statusMsg.value = `Cruce completo (${periodLabel.value}): ${summary.totalDotacion} trabajadores, ${weeks.value.length} semanas (${(summary.coberturaPct * 100).toFixed(1)}% cobertura).`
    }
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = err?.message || 'Error leyendo el archivo Excel.'
  } finally {
    isParsing.value = false
    dragOverBox.value = null
  }
}

const onDropFile = (e: DragEvent) => {
  if (e.dataTransfer?.files?.length) processFiles(e.dataTransfer.files)
}

const onFileInputChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (input.files?.length) processFiles(input.files)
  input.value = ''
}

const supervisorOptions = computed(() =>
  Array.from(new Set(rows.value.map((r) => r.supervisor))).sort((a, b) => a.localeCompare(b, 'es'))
)
const cargoOptions = computed(() =>
  Array.from(new Set(rows.value.map((r) => r.cargo))).sort((a, b) => a.localeCompare(b, 'es'))
)
const salaOptions = computed(() =>
  Array.from(new Set(rows.value.flatMap((r) => r.salasUnicas))).sort((a, b) => a.localeCompare(b, 'es'))
)

const filteredRows = computed(() => {
  const qNorm = normalizeSearchText(filters.search)
  const qRut = qNorm.replace(/[.\-\s]/g, '')
  return rows.value.filter((r) => {
    if (qNorm) {
      const nameNorm = normalizeSearchText(r.nombre)
      const rutClean = `${r.rut || ''}${r.rutDisplay || ''}`.toLowerCase().replace(/[.\-\s]/g, '')
      if (!nameNorm.includes(qNorm) && !(qRut && rutClean.includes(qRut))) return false
    }
    if (filters.supervisor && r.supervisor !== filters.supervisor) return false
    if (filters.cargo && r.cargo !== filters.cargo) return false
    if (filters.sala && !r.salasUnicas.includes(filters.sala)) return false
    if (filters.sindicalizado === 'si' && !r.sindicalizado) return false
    if (filters.sindicalizado === 'no' && r.sindicalizado) return false
    if (filters.estado === 'con_asignacion' && !r.tieneAsignacion) return false
    if (filters.estado === 'sin_asignacion' && r.tieneAsignacion) return false
    if (filters.estado === 'multi_sala' && !r.multiSala) return false
    if (filters.estado === 'permiso' && r.diasPermiso === 0) return false
    if (filters.jornada === 'noche' && !isRowNight(r)) return false
    if (filters.jornada === 'dia' && (!r.tieneAsignacion || isRowNight(r))) return false
    return true
  })
})

watch(filteredRows, () => { page.value = 1 })

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
const paginatedRows = computed(() => {
  const start = (page.value - 1) * pageSize
  return filteredRows.value.slice(start, start + pageSize)
})

const handleExportExcel = async () => {
  isExporting.value = true
  try {
    await exportAsignacionSalasExcel(periodLabel.value, weeks.value, filteredRows.value, supervisorSummary.value)
    statusError.value = false
    statusMsg.value = `Excel exportado: Consolidado Mes + ${weeks.value.length} hojas semanales + Resumen Supervisores + Turnos Nocturnos + Sábana Auditoría.`
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = err?.message || 'Error exportando Excel.'
  } finally {
    isExporting.value = false
  }
}

const saveToCloud = async () => {
  if (weeks.value.length === 0) return
  isSaving.value = true
  statusError.value = false
  try {
    const res: any = await $fetch('/api/asignacion-salas/reports', {
      method: 'POST',
      body: {
        weekStart: weeks.value[0].weekStart,
        weekEnd: weeks.value[weeks.value.length - 1].weekEnd,
        weekLabel: `Período ${periodLabel.value} (${weeks.value.length} sem.)`,
        dotacionFileName: dotacionData.value?.fileName || '',
        geoFileName: geoData.value?.fileName || '',
        summary: { ...summary },
        supervisorSummary: supervisorSummary.value,
        weekDates: weeks.value,
        rows: rows.value
      }
    })
    statusMsg.value = res?.syncedSupabase
      ? `Período ${periodLabel.value} guardado en Supabase.`
      : `Período ${periodLabel.value} guardado localmente.`
    await fetchHistory()
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = err?.data?.statusMessage || err.message || 'Error guardando en Supabase.'
  } finally {
    isSaving.value = false
  }
}

const fetchHistory = async () => {
  historyLoading.value = true
  try {
    const res: any = await $fetch('/api/asignacion-salas/reports')
    historyList.value = Array.isArray(res?.reports) ? res.reports : []
  } catch {
    historyList.value = []
  } finally {
    historyLoading.value = false
  }
}

const loadHistoryWeek = async (weekStart: string) => {
  statusMsg.value = ''
  try {
    const res: any = await $fetch(`/api/asignacion-salas/reports?week=${encodeURIComponent(weekStart)}`)
    const rep = res?.report
    if (!rep) return
    if (Array.isArray(rep.weekDates) && rep.weekDates[0]?.days) {
      weeks.value = rep.weekDates
    }
    periodLabel.value = rep.weekLabel || rep.weekStart
    rows.value = rep.rows || []
    supervisorSummary.value = rep.supervisorSummary || []
    if (rep.summary) Object.assign(summary, rep.summary)
    selectedWeekKey.value = 'all'
    activeTab.value = 'matriz'
    statusError.value = false
    statusMsg.value = `Período histórico cargado: ${periodLabel.value}.`
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = err?.data?.statusMessage || 'Error cargando período histórico.'
  }
}

const deleteHistoryWeek = async (weekStart: string) => {
  if (!confirm(`¿Eliminar el período ${weekStart} de Supabase?`)) return
  try {
    await $fetch(`/api/asignacion-salas/reports?week=${encodeURIComponent(weekStart)}`, { method: 'DELETE' })
    await fetchHistory()
    statusError.value = false
    statusMsg.value = `Período ${weekStart} eliminado.`
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = err?.data?.statusMessage || 'Error eliminando período.'
  }
}

const copyWorkerSummary = async (w: AsignacionRow) => {
  const lines = [
    `${w.nombre} (${w.rutDisplay || w.rut}) | ${w.cargo} | Supervisor: ${w.supervisor} | ${w.diasAsignados} días plan.`
  ]
  for (const wk of weeks.value) {
    lines.push(`--- ${wk.label} ---`)
    for (const d of wk.days) {
      const t = w.days[d.isoDate]
      if (!t || t.status === 'fuera_rango') continue
      if (t.status === 'sin_registro') lines.push(`${d.label}: Sin registro`)
      else if (t.status === 'libre') lines.push(`${d.label}: LIBRE`)
      else if (t.status === 'no_planificado') lines.push(`${d.label}: Libre / No Planif.`)
      else if (t.status === 'permiso') lines.push(`${d.label}: PERMISO (${t.permiso})`)
      else lines.push(`${d.label}: ${t.horarioClean} — ${t.sala}`)
    }
  }
  try {
    await navigator.clipboard.writeText(lines.join('\n'))
    copiedWorker.value = true
    setTimeout(() => { copiedWorker.value = false }, 2000)
  } catch {}
}

const resetData = () => {
  dotacionData.value = null
  geoData.value = null
  weeks.value = []
  rows.value = []
  supervisorSummary.value = []
  periodLabel.value = ''
  selectedWeekKey.value = 'all'
  statusMsg.value = ''
}

onMounted(fetchHistory)
</script>
