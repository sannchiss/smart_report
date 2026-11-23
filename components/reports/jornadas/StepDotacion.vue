<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Componente Drag & Drop Reutilizable -->
    <FileUploadDropzone
      title="Subir Reporte de Dotación (Personal Vigente)"
      description="Arrastra el archivo Excel en bruto aquí o haz clic para seleccionarlo. El sistema filtrará automáticamente las 87 columnas y conservará el esquema de 13 columnas oficiales."
      button-label="Subir Archivo DOT en Bruto"
      badge-text="Esquema 13 Col"
      :is-processing="isProcessing"
      :loaded-file-name="uploadedFileName"
      @file-selected="onFileSelected"
    >
      <template #extra-actions>
        <button
          type="button"
          @click.stop="loadRealExample"
          :disabled="isProcessing"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl transition-all cursor-pointer shadow-sm disabled:opacity-50"
        >
          <Sparkles class="w-4 h-4 text-emerald-500" />
          <span>Cargar Ejemplo Real (Semana 37 - data example)</span>
        </button>
      </template>
    </FileUploadDropzone>

    <!-- Indicador de Registros Cargados -->
    <div v-if="dotacionList.length > 0" class="space-y-4">
      <!-- Métricas rápidas de dotación INTERACTIVAS (Clicables con Modal) -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <!-- Tarjeta 1: Dotación Total -->
        <div
          @click="openModal('dotacion')"
          class="inspira-card p-4 cursor-pointer hover:border-brand-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver listado completo de colaboradores"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Dotación Total</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-brand-500 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-brand-600 mt-1">
            {{ dotacionList.length.toLocaleString('es-CL') }}
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            Colaboradores vigentes • <span class="text-brand-600 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>

        <!-- Tarjeta 2: Zonas Asignadas -->
        <div
          @click="openModal('zonas')"
          class="inspira-card p-4 cursor-pointer hover:border-zinc-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver desglose por zona"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Zonas Asignadas</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-200 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
            {{ Object.keys(zoneCounts).length }}
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            Centro Sur, Norte, Stgo, Sur • <span class="text-zinc-700 dark:text-zinc-300 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>

        <!-- Tarjeta 3: Sucursales Únicas -->
        <div
          @click="openModal('sucursales')"
          class="inspira-card p-4 cursor-pointer hover:border-emerald-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver listado de sucursales"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Sucursales Únicas</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-500 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 mt-1">
            {{ uniqueSucursales.length }}
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            Puntos de control • <span class="text-emerald-600 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>

        <!-- Tarjeta 4: Supervisores -->
        <div
          @click="openModal('supervisores')"
          class="inspira-card p-4 cursor-pointer hover:border-sky-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver listado de supervisores y dotación a cargo"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Supervisores</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-sky-500 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-sky-600 mt-1">
            {{ uniqueSupervisores.length }}
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            Gestores a cargo • <span class="text-sky-600 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>
      </div>

      <!-- Barra Superior de Filtros de Fechas Jerárquicos estilo Excel (Año > Mes > Día) -->
      <div class="inspira-card p-4 relative z-40 overflow-visible border border-emerald-500/20 bg-gradient-to-r from-emerald-50/50 via-teal-50/20 to-transparent dark:from-emerald-950/20 dark:via-zinc-900/40 dark:to-transparent">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="space-y-0.5">
            <div class="flex items-center gap-2">
              <div class="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                <Calendar class="w-3.5 h-3.5" />
              </div>
              <h4 class="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                Filtros de Fechas Contractuales (Inicio / Término de Contrato - RRHH)
                <span
                  v-if="activeDateFiltersCount > 0"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono"
                >
                  {{ activeDateFiltersCount }} activo(s)
                </span>
              </h4>
            </div>
            <p class="text-[11px] text-zinc-500 dark:text-zinc-400">
              <span class="font-semibold text-emerald-700 dark:text-emerald-300">Nota importante:</span> Estas fechas corresponden al contrato laboral del colaborador (ingreso o fin de contrato), <strong>NO</strong> a los turnos semanales de asistencia. Para auditar a todo el personal vigente en la semana, mantén estos filtros sin restricción (todos seleccionados).
            </p>
          </div>

          <!-- Controles de los 4 filtros de fecha -->
          <div class="flex items-center flex-wrap gap-2">
            <!-- 1. Inicio Contrato -->
            <div class="flex flex-col gap-0.5">
              <span class="text-[10px] font-semibold text-zinc-400">Inicio Contrato:</span>
              <DateHierarchyFilterDropdown
                title="Inicio Contrato"
                :dates="availableDatesInicio"
                v-model="dateFilters.inicioContrato"
              />
            </div>

            <!-- 2. Antigüedad -->
            <div class="flex flex-col gap-0.5">
              <span class="text-[10px] font-semibold text-zinc-400">Antigüedad:</span>
              <DateHierarchyFilterDropdown
                title="Antigüedad"
                :dates="availableDatesAntiguedad"
                v-model="dateFilters.antiguedad"
              />
            </div>

            <!-- 3. Fin Estimado -->
            <div class="flex flex-col gap-0.5">
              <span class="text-[10px] font-semibold text-zinc-400">Fin Estimado:</span>
              <DateHierarchyFilterDropdown
                title="Fin Estimado"
                :dates="availableDatesFinEstimado"
                v-model="dateFilters.finEstimado"
              />
            </div>

            <!-- 4. Fin Contrato -->
            <div class="flex flex-col gap-0.5">
              <span class="text-[10px] font-semibold text-zinc-400">Fin Contrato:</span>
              <DateHierarchyFilterDropdown
                title="Fin Contrato"
                :dates="availableDatesFinContrato"
                v-model="dateFilters.finContrato"
              />
            </div>

            <!-- Limpiar sólo fechas -->
            <button
              v-if="activeDateFiltersCount > 0"
              type="button"
              @click="clearDateFilters"
              class="self-end px-2.5 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-100 transition-colors cursor-pointer"
            >
              Reset Fechas
            </button>
          </div>
        </div>
      </div>

      <!-- Banner de Advertencia si la Dotación está Filtrada -->
      <div
        v-if="filteredDotacion.length < dotacionList.length"
        class="inspira-card p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200 animate-fade-in"
      >
        <div class="flex items-center gap-2.5">
          <AlertTriangle class="w-4 h-4 shrink-0 text-amber-500" />
          <span>
            <strong>Dotación filtrada activamente:</strong> Mostrando <strong>{{ filteredDotacion.length.toLocaleString('es-CL') }}</strong> de <strong>{{ dotacionList.length.toLocaleString('es-CL') }}</strong> colaboradores vigentes. Si avanzas al Paso 2, solo se cruzará la asistencia de estos {{ filteredDotacion.length }} colaboradores.
          </span>
        </div>
        <button
          type="button"
          @click="clearAllFilters"
          class="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 rounded-lg font-bold text-amber-900 dark:text-amber-100 transition-colors cursor-pointer shrink-0"
        >
          Restablecer Dotación Completa ({{ dotacionList.length.toLocaleString('es-CL') }})
        </button>
      </div>

      <!-- Tabla Previsualización Esquema Limpio (Hoja 'dot') con 14 Columnas Oficiales -->
      <div class="inspira-card overflow-hidden relative z-10">
        <!-- Header de la Tabla con Buscador Global y Controles -->
        <div class="p-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-900/30">
          <div>
            <h4 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <CheckCircle2 class="w-4 h-4 text-emerald-500" />
              Vista Previa: Estructura Estandarizada Completa (Hoja 'dot')
            </h4>
            <p class="text-xs text-zinc-500">Columnas oficiales con filtros jerárquicos de fechas interactivos por columna</p>
          </div>

          <div class="flex items-center flex-wrap gap-2.5">
            <!-- Limpiar Filtros -->
            <button
              v-if="hasActiveFilters"
              type="button"
              @click="clearAllFilters"
              class="px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw class="w-3 h-3" />
              <span>Limpiar Filtros ({{ activeFiltersCount }})</span>
            </button>

            <!-- Selector de Filas por Página -->
            <div class="flex items-center gap-1.5 text-xs text-zinc-500">
              <span>Filas:</span>
              <select
                v-model.number="pageSize"
                class="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-xs font-semibold focus:outline-none focus:border-brand-500"
              >
                <option :value="10">10</option>
                <option :value="20">20</option>
                <option :value="50">50</option>
                <option :value="100">100</option>
              </select>
            </div>

            <!-- Buscador Global -->
            <div class="relative w-full sm:w-60">
              <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="globalSearch"
                type="text"
                placeholder="Búsqueda rápida..."
                class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all"
              />
            </div>
          </div>
        </div>

        <!-- Contenedor con Scroll Bidireccional para las Columnas Completas -->
        <div class="overflow-auto max-h-[520px] relative">
          <table class="w-full text-left text-xs border-separate border-spacing-0 min-w-[1400px]">
            <!-- Encabezados de Columna Cohesivos y Fijos Arriba -->
            <thead class="sticky top-0 z-20 shadow-md">
              <tr class="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[11px]">
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[100px] border-b border-zinc-300 dark:border-zinc-700">Rut</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[50px] border-b border-zinc-300 dark:border-zinc-700">DV</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[120px] border-b border-zinc-300 dark:border-zinc-700">Rut Completo</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[200px] border-b border-zinc-300 dark:border-zinc-700">Nombre Completo</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[140px] border-b border-zinc-300 dark:border-zinc-700">
                  <div class="flex items-center justify-between gap-1">
                    <span>Inicio Ctto</span>
                    <DateHierarchyFilterDropdown
                      title="Inicio Ctto"
                      :dates="availableDatesInicio"
                      v-model="dateFilters.inicioContrato"
                    />
                  </div>
                </th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[140px] border-b border-zinc-300 dark:border-zinc-700">
                  <div class="flex items-center justify-between gap-1">
                    <span>Antigüedad</span>
                    <DateHierarchyFilterDropdown
                      title="Antigüedad"
                      :dates="availableDatesAntiguedad"
                      v-model="dateFilters.antiguedad"
                    />
                  </div>
                </th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[140px] border-b border-zinc-300 dark:border-zinc-700">
                  <div class="flex items-center justify-between gap-1">
                    <span>Fin Estimado</span>
                    <DateHierarchyFilterDropdown
                      title="Fin Estimado"
                      :dates="availableDatesFinEstimado"
                      v-model="dateFilters.finEstimado"
                    />
                  </div>
                </th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[140px] border-b border-zinc-300 dark:border-zinc-700">
                  <div class="flex items-center justify-between gap-1">
                    <span>Fin Contrato</span>
                    <DateHierarchyFilterDropdown
                      title="Fin Contrato"
                      :dates="availableDatesFinContrato"
                      v-model="dateFilters.finContrato"
                    />
                  </div>
                </th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[160px] border-b border-zinc-300 dark:border-zinc-700">Denominación Motivo</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[180px] border-b border-zinc-300 dark:border-zinc-700">Supervisor</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[130px] border-b border-zinc-300 dark:border-zinc-700">Sucursal</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[180px] border-b border-zinc-300 dark:border-zinc-700">Descripción Cargo</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[100px] border-b border-zinc-300 dark:border-zinc-700">Zona</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[90px] border-b border-zinc-300 dark:border-zinc-700">OBS</th>
              </tr>

              <!-- Fila de Filtros por Columna Interactivos Fijos -->
              <tr class="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-300 dark:border-zinc-700 font-normal">
                <th class="p-1.5"><input v-model="colFilters.rutSinDv" placeholder="Filtrar..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.dv" placeholder="DV..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.rutCompleto" placeholder="Filtrar RUT..." class="col-filter-input font-mono" /></th>
                <th class="p-1.5"><input v-model="colFilters.nombreCompleto" placeholder="Filtrar nombre..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.inicioContrato" placeholder="DD-MM-AAAA..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.antiguedad" placeholder="DD-MM-AAAA..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.finEstimado" placeholder="DD-MM-AAAA..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.finContrato" placeholder="DD-MM-AAAA..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.denominacionCargo" placeholder="Motivo..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.nombreSupervisor" placeholder="Supervisor..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.sucursal" placeholder="Sucursal..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.descripcionCargo" placeholder="Cargo..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.zona" placeholder="Zona..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.obs" placeholder="OBS..." class="col-filter-input" /></th>
              </tr>
            </thead>

            <!-- Cuerpo de la Tabla -->
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
              <tr
                v-for="(row, idx) in paginatedDotacion"
                :key="idx"
                class="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
              >
                <td class="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">{{ row.rutSinDv }}</td>
                <td class="py-2.5 px-3 text-center text-zinc-600 dark:text-zinc-400">{{ row.dv }}</td>
                <td class="py-2.5 px-3 font-semibold text-brand-600 dark:text-brand-400 whitespace-nowrap">{{ row.rutCompleto }}</td>
                <td class="py-2.5 px-3 font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">{{ row.nombreCompleto }}</td>
                <td class="py-2.5 px-3 text-zinc-500 whitespace-nowrap">{{ row.inicioContrato || '-' }}</td>
                <td class="py-2.5 px-3 text-zinc-500 whitespace-nowrap">{{ row.antiguedad || row.inicioContrato || '-' }}</td>
                <td class="py-2.5 px-3 text-zinc-500 whitespace-nowrap">{{ row.finEstimado || '-' }}</td>
                <td class="py-2.5 px-3 text-zinc-500 whitespace-nowrap">{{ row.finContrato || '-' }}</td>
                <td class="py-2.5 px-3 font-sans text-zinc-600 dark:text-zinc-400 truncate max-w-[160px]" :title="row.denominacionCargo">{{ row.denominacionCargo || '-' }}</td>
                <td class="py-2.5 px-3 font-sans text-zinc-700 dark:text-zinc-300 truncate max-w-[180px]" :title="row.nombreSupervisor">{{ row.nombreSupervisor || '-' }}</td>
                <td class="py-2.5 px-3 font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">{{ row.sucursal }}</td>
                <td class="py-2.5 px-3 font-sans text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{{ row.descripcionCargo || '-' }}</td>
                <td class="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">{{ row.zona }}</td>
                <td class="py-2.5 px-3 text-zinc-400 whitespace-nowrap">{{ row.obs || '-' }}</td>
              </tr>

              <tr v-if="filteredDotacion.length === 0">
                <td colspan="14" class="py-12 text-center text-zinc-400 font-sans">
                  <p class="text-sm font-semibold">No se encontraron registros de dotación</p>
                  <p class="text-xs text-zinc-500 mt-1">Prueba limpiando los filtros de fechas, columnas o la búsqueda general.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Paginador de 20 Registros por Página -->
        <div class="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-50/50 dark:bg-zinc-900/30">
          <div>
            Mostrando
            <span class="font-semibold text-zinc-900 dark:text-zinc-100 font-mono">{{ startIndex + 1 }}</span>
            a
            <span class="font-semibold text-zinc-900 dark:text-zinc-100 font-mono">{{ endIndex }}</span>
            de
            <span class="font-semibold text-brand-600 font-mono">{{ filteredDotacion.length.toLocaleString('es-CL') }}</span>
            registros
            <span v-if="filteredDotacion.length !== dotacionList.length" class="text-[11px] text-brand-600">
              (filtrados de {{ dotacionList.length.toLocaleString('es-CL') }})
            </span>
          </div>

          <!-- Controles de Navegación -->
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="currentPage === 1"
              @click="currentPage = 1"
              class="pagination-btn"
              title="Primera página"
            >
              «
            </button>
            <button
              type="button"
              :disabled="currentPage === 1"
              @click="currentPage--"
              class="pagination-btn"
            >
              Anterior
            </button>

            <!-- Números de Página -->
            <div class="flex items-center gap-1">
              <button
                v-for="p in visiblePages"
                :key="p"
                type="button"
                @click="currentPage = p"
                class="px-2.5 py-1 text-xs rounded-lg font-mono font-medium transition-colors cursor-pointer"
                :class="currentPage === p ? 'bg-brand-600 text-white font-bold shadow-sm' : 'border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'"
              >
                {{ p }}
              </button>
            </div>

            <button
              type="button"
              :disabled="currentPage >= totalPages"
              @click="currentPage++"
              class="pagination-btn"
            >
              Siguiente
            </button>
            <button
              type="button"
              :disabled="currentPage >= totalPages"
              @click="currentPage = totalPages"
              class="pagination-btn"
              title="Última página"
            >
              »
            </button>
          </div>
        </div>
      </div>

      <!-- Botón de avance al Paso 2 -->
      <div class="flex justify-end pt-2">
        <button
          type="button"
          @click="proceedToStep2"
          class="px-6 py-2.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-500 active:bg-brand-700 rounded-xl transition-all shadow-md hover:shadow-glow-sm flex items-center gap-2 cursor-pointer"
        >
          <span>Paso 2: Subir Asistencia y Realizar Cruce ({{ filteredDotacion.length.toLocaleString('es-CL') }} colaboradores)</span>
          <ArrowRight class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Modal de Detalle para las Tarjetas KPI -->
    <KpiDetailModal
      :is-open="modalState.isOpen"
      :title="modalState.title"
      :subtitle="modalState.subtitle"
      :badge="modalState.badge"
      :columns="modalState.columns"
      :data="modalState.data"
      @close="modalState.isOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import {
  UploadCloud,
  FileSpreadsheet,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Search,
  RotateCcw,
  Calendar,
  Filter,
  AlertTriangle
} from 'lucide-vue-next'
import FileUploadDropzone from '~/components/ui/FileUploadDropzone.vue'
import KpiDetailModal from '~/components/ui/KpiDetailModal.vue'
import DateHierarchyFilterDropdown from '~/components/reports/jornadas/DateHierarchyFilterDropdown.vue'
import { useJornadasAbiertasProcessor, type DotacionCleanRecord } from '~/composables/useJornadasAbiertasProcessor'

const props = withDefaults(
  defineProps<{
    dotacionList: DotacionCleanRecord[]
    activeDotacionList?: DotacionCleanRecord[]
  }>(),
  {
    activeDotacionList: () => []
  }
)

const emit = defineEmits<{
  (e: 'update:dotacionList', val: DotacionCleanRecord[]): void
  (e: 'update:activeDotacionList', val: DotacionCleanRecord[]): void
  (e: 'update:asistenciaList', val: any[]): void
  (e: 'next'): void
}>()

const { parseDotacionFile, isProcessing } = useJornadasAbiertasProcessor()
const uploadedFileName = ref<string>('')

// Paginación (20 registros por defecto)
const currentPage = ref(1)
const pageSize = ref(20)
const globalSearch = ref('')

// Filtros Jerárquicos de Fecha (Año > Mes > Día)
const dateFilters = reactive({
  inicioContrato: [] as string[],
  antiguedad: [] as string[],
  finEstimado: [] as string[],
  finContrato: [] as string[]
})

// Fechas disponibles extraídas dinámicamente de la dotación (lista completa para conteos reales en el árbol)
const availableDatesInicio = computed(() => {
  return props.dotacionList.map(d => d.inicioContrato).filter(Boolean)
})

const availableDatesAntiguedad = computed(() => {
  return props.dotacionList.map(d => d.antiguedad || d.inicioContrato).filter(Boolean)
})

const availableDatesFinEstimado = computed(() => {
  return props.dotacionList.map(d => d.finEstimado).filter(Boolean)
})

const availableDatesFinContrato = computed(() => {
  return props.dotacionList.map(d => d.finContrato).filter(Boolean)
})

const activeDateFiltersCount = computed(() => {
  let count = 0
  if (dateFilters.inicioContrato.length > 0) count++
  if (dateFilters.antiguedad.length > 0) count++
  if (dateFilters.finEstimado.length > 0) count++
  if (dateFilters.finContrato.length > 0) count++
  return count
})

const clearDateFilters = () => {
  dateFilters.inicioContrato = []
  dateFilters.antiguedad = []
  dateFilters.finEstimado = []
  dateFilters.finContrato = []
  currentPage.value = 1
}

// Filtros por Columna de Texto
const colFilters = reactive({
  rutSinDv: '',
  dv: '',
  rutCompleto: '',
  nombreCompleto: '',
  inicioContrato: '',
  antiguedad: '',
  finEstimado: '',
  finContrato: '',
  denominacionCargo: '',
  nombreSupervisor: '',
  sucursal: '',
  descripcionCargo: '',
  zona: '',
  obs: ''
})

const activeFiltersCount = computed(() => {
  return (
    Object.values(colFilters).filter(v => v.trim() !== '').length +
    (globalSearch.value.trim() ? 1 : 0) +
    activeDateFiltersCount.value
  )
})

const hasActiveFilters = computed(() => activeFiltersCount.value > 0)

const clearAllFilters = () => {
  Object.keys(colFilters).forEach((k) => {
    (colFilters as any)[k] = ''
  })
  dateFilters.inicioContrato = []
  dateFilters.antiguedad = []
  dateFilters.finEstimado = []
  dateFilters.finContrato = []
  globalSearch.value = ''
  currentPage.value = 1
}

// Filtrado Reactivo Multicolumna (Global + Fechas Jerárquicas + Columnas de texto)
const filteredDotacion = computed(() => {
  return props.dotacionList.filter((row) => {
    // 1. Filtro global
    if (globalSearch.value.trim()) {
      const q = globalSearch.value.toLowerCase()
      const matchGlobal = Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q))
      if (!matchGlobal) return false
    }

    // 2. Filtros de Fecha Jerárquicos estilo Excel (Año > Mes > Día)
    if (dateFilters.inicioContrato.length > 0) {
      if (dateFilters.inicioContrato.includes('__NONE__')) return false
      if (!row.inicioContrato || !dateFilters.inicioContrato.includes(row.inicioContrato)) return false
    }
    if (dateFilters.antiguedad.length > 0) {
      if (dateFilters.antiguedad.includes('__NONE__')) return false
      const rowAntig = row.antiguedad || row.inicioContrato
      if (!rowAntig || !dateFilters.antiguedad.includes(rowAntig)) return false
    }
    if (dateFilters.finEstimado.length > 0) {
      if (dateFilters.finEstimado.includes('__NONE__')) return false
      if (!row.finEstimado || !dateFilters.finEstimado.includes(row.finEstimado)) return false
    }
    if (dateFilters.finContrato.length > 0) {
      if (dateFilters.finContrato.includes('__NONE__')) return false
      if (!row.finContrato || !dateFilters.finContrato.includes(row.finContrato)) return false
    }

    // 3. Filtros específicos por columna
    if (colFilters.rutSinDv && !row.rutSinDv.toLowerCase().includes(colFilters.rutSinDv.toLowerCase())) return false
    if (colFilters.dv && !row.dv.toLowerCase().includes(colFilters.dv.toLowerCase())) return false
    if (colFilters.rutCompleto && !row.rutCompleto.toLowerCase().includes(colFilters.rutCompleto.toLowerCase())) return false
    if (colFilters.nombreCompleto && !row.nombreCompleto.toLowerCase().includes(colFilters.nombreCompleto.toLowerCase())) return false
    if (colFilters.inicioContrato && !row.inicioContrato.toLowerCase().includes(colFilters.inicioContrato.toLowerCase())) return false
    if (colFilters.antiguedad && !(row.antiguedad || '').toLowerCase().includes(colFilters.antiguedad.toLowerCase())) return false
    if (colFilters.finEstimado && !row.finEstimado.toLowerCase().includes(colFilters.finEstimado.toLowerCase())) return false
    if (colFilters.finContrato && !row.finContrato.toLowerCase().includes(colFilters.finContrato.toLowerCase())) return false
    if (colFilters.denominacionCargo && !row.denominacionCargo.toLowerCase().includes(colFilters.denominacionCargo.toLowerCase())) return false
    if (colFilters.nombreSupervisor && !row.nombreSupervisor.toLowerCase().includes(colFilters.nombreSupervisor.toLowerCase())) return false
    if (colFilters.sucursal && !row.sucursal.toLowerCase().includes(colFilters.sucursal.toLowerCase())) return false
    if (colFilters.descripcionCargo && !row.descripcionCargo.toLowerCase().includes(colFilters.descripcionCargo.toLowerCase())) return false
    if (colFilters.zona && !row.zona.toLowerCase().includes(colFilters.zona.toLowerCase())) return false
    if (colFilters.obs && !(row.obs || '').toLowerCase().includes(colFilters.obs.toLowerCase())) return false

    return true
  })
})

// Sincronizar dotación activa en tiempo real hacia componentes padres e hijos
watch(
  filteredDotacion,
  (newList) => {
    emit('update:activeDotacionList', newList)
  },
  { immediate: true }
)

const proceedToStep2 = () => {
  emit('update:activeDotacionList', filteredDotacion.value)
  emit('next')
}

// Reiniciar a página 1 cuando cambia cualquier filtro
watch([globalSearch, colFilters, dateFilters, pageSize], () => {
  currentPage.value = 1
})

const totalPages = computed(() => Math.ceil(filteredDotacion.value.length / pageSize.value) || 1)

const startIndex = computed(() => (currentPage.value - 1) * pageSize.value)
const endIndex = computed(() => Math.min(startIndex.value + pageSize.value, filteredDotacion.value.length))

const paginatedDotacion = computed(() => {
  return filteredDotacion.value.slice(startIndex.value, endIndex.value)
})

// Páginas visibles en el paginador
const visiblePages = computed(() => {
  const pages: number[] = []
  const max = 5
  let start = Math.max(1, currentPage.value - Math.floor(max / 2))
  let end = Math.min(totalPages.value, start + max - 1)

  if (end - start + 1 < max) {
    start = Math.max(1, end - max + 1)
  }

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  return pages
})

const onFileSelected = async (file: File) => {
  uploadedFileName.value = file.name
  try {
    const parsed = await parseDotacionFile(file)
    emit('update:dotacionList', parsed)
  } catch (err: any) {
    alert(`Error al procesar archivo de dotación: ${err.message}`)
  }
}

const loadRealExample = async () => {
  try {
    const res = await $fetch<any>('/api/reports/load-example-jornadas')
    if (res && res.dotacionList) {
      uploadedFileName.value = 'DOT 15-09-2026.XLSX (Semana 37)'
      emit('update:dotacionList', res.dotacionList)
      if (res.asistenciaList) {
        emit('update:asistenciaList', res.asistenciaList)
      }
    }
  } catch (err: any) {
    alert(`Error al cargar ejemplo: ${err.message}`)
  }
}

// Estadísticas de Dotación
const zoneCounts = computed(() => {
  const counts: Record<string, number> = {}
  props.dotacionList.forEach(d => {
    counts[d.zona] = (counts[d.zona] || 0) + 1
  })
  return counts
})

const uniqueSucursales = computed(() => {
  return Array.from(new Set(props.dotacionList.map(d => d.sucursal))).sort()
})

const uniqueSupervisores = computed(() => {
  return Array.from(new Set(props.dotacionList.map(d => d.nombreSupervisor))).filter(Boolean).sort()
})

// Modal de detalle de KPIs
const modalState = reactive({
  isOpen: false,
  title: '',
  subtitle: '',
  badge: '',
  columns: [] as { key: string; label: string }[],
  data: [] as any[]
})

const openModal = (type: 'dotacion' | 'zonas' | 'sucursales' | 'supervisores') => {
  if (type === 'dotacion') {
    modalState.title = 'Colaboradores Vigentes (Dotación Completa)'
    modalState.subtitle = 'Padrón activo procesado de la dotación con RUT, Sucursal y Cargo'
    modalState.badge = 'Dotación Total'
    modalState.columns = [
      { key: 'rutCompleto', label: 'RUT' },
      { key: 'nombreCompleto', label: 'Nombre Completo' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'zona', label: 'Zona' },
      { key: 'nombreSupervisor', label: 'Supervisor' },
      { key: 'descripcionCargo', label: 'Cargo' }
    ]
    modalState.data = props.dotacionList
  } else if (type === 'zonas') {
    modalState.title = 'Distribución de Colaboradores por Zona'
    modalState.subtitle = 'Conteo y sucursales asignadas por macrozona'
    modalState.badge = 'Zonas'
    modalState.columns = [
      { key: 'zona', label: 'Zona' },
      { key: 'colaboradores', label: 'Colaboradores' },
      { key: 'sucursales', label: 'Sucursales Asignadas' }
    ]
    modalState.data = Object.entries(zoneCounts.value).map(([zona, count]) => {
      const sucs = Array.from(new Set(props.dotacionList.filter(d => d.zona === zona).map(d => d.sucursal))).join(', ')
      return {
        zona,
        colaboradores: count,
        sucursales: sucs
      }
    })
  } else if (type === 'sucursales') {
    modalState.title = 'Listado de Sucursales Únicas'
    modalState.subtitle = 'Puntos de control operacional y dotación asignada'
    modalState.badge = 'Sucursales'
    modalState.columns = [
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'zona', label: 'Zona' },
      { key: 'colaboradores', label: 'Colaboradores' },
      { key: 'supervisores', label: 'Supervisores a Cargo' }
    ]
    modalState.data = uniqueSucursales.value.map(suc => {
      const items = props.dotacionList.filter(d => d.sucursal === suc)
      const zona = items[0]?.zona || '-'
      const sups = Array.from(new Set(items.map(d => d.nombreSupervisor))).filter(Boolean).join(', ')
      return {
        sucursal: suc,
        zona,
        colaboradores: items.length,
        supervisores: sups
      }
    })
  } else if (type === 'supervisores') {
    modalState.title = 'Supervisores y Dotación a Cargo'
    modalState.subtitle = 'Gestores operacionales y equipo de mercaderistas asignados'
    modalState.badge = 'Supervisores'
    modalState.columns = [
      { key: 'supervisor', label: 'Nombre Supervisor' },
      { key: 'colaboradores', label: 'Colaboradores a Cargo' },
      { key: 'sucursales', label: 'Sucursales Cubiertas' },
      { key: 'zonas', label: 'Zonas' }
    ]
    modalState.data = uniqueSupervisores.value.map(sup => {
      const items = props.dotacionList.filter(d => d.nombreSupervisor === sup)
      const sucs = Array.from(new Set(items.map(d => d.sucursal))).join(', ')
      const zonas = Array.from(new Set(items.map(d => d.zona))).join(', ')
      return {
        supervisor: sup,
        colaboradores: items.length,
        sucursales: sucs,
        zonas
      }
    })
  }
  modalState.isOpen = true
}
</script>

<style scoped>
.col-filter-input {
  @apply w-full px-2 py-1 text-[10px] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500 font-sans;
}
.pagination-btn {
  @apply px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer;
}
</style>
