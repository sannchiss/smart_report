<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Componente Drag & Drop Reutilizable -->
    <FileUploadDropzone
      title="Subir Reporte de Asistencia / Jornadas de Personal"
      description="Arrastra el archivo Excel de Asistencia aquí o haz clic para seleccionarlo. El sistema cruzará automáticamente cada registro por su RUT contra la dotación para asignar Zona, Sucursal y Supervisor."
      button-label="Subir Archivo de Asistencia"
      badge-text="Cruce Automático RUT"
      :is-processing="isProcessing"
      :loaded-file-name="uploadedFileName"
      @file-selected="onFileSelected"
    >
      <template #extra-actions>
        <button
          type="button"
          @click.stop="loadDemo"
          :disabled="isProcessing"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-xl transition-all cursor-pointer shadow-sm disabled:opacity-50"
        >
          <Sparkles class="w-4 h-4 text-teal-500" />
          <span>Cargar Asistencia de Muestra</span>
        </button>
      </template>
    </FileUploadDropzone>

    <!-- Indicador de Cruce y Métricas -->
    <div v-if="asistenciaList.length > 0" class="space-y-4">
      <!-- Banner Informativo si hay Filtro de Dotación Activo desde Paso 1 -->
      <div
        v-if="props.activeDotacionList && props.activeDotacionList.length > 0 && props.activeDotacionList.length < props.dotacionList.length"
        class="inspira-card p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200 animate-fade-in"
      >
        <div class="flex items-center gap-2.5">
          <AlertTriangle class="w-4 h-4 shrink-0 text-amber-500" />
          <span v-if="!ignoreCohortFilter">
            <strong>Filtro de dotación activo desde Paso 1:</strong> Se está evaluando únicamente la asistencia de los <strong>{{ props.activeDotacionList.length.toLocaleString('es-CL') }}</strong> colaboradores seleccionados en el Paso 1 (de {{ props.dotacionList.length.toLocaleString('es-CL') }} totales).
          </span>
          <span v-else>
            <strong>Evaluando dotación completa:</strong> Se ha omitido la restricción de cohorte del Paso 1. Evaluando la asistencia de todos los <strong>{{ props.dotacionList.length.toLocaleString('es-CL') }}</strong> colaboradores vigentes.
          </span>
        </div>
        <button
          type="button"
          @click="toggleCohortFilter"
          class="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 rounded-lg font-bold text-amber-900 dark:text-amber-100 transition-colors cursor-pointer shrink-0"
        >
          {{ ignoreCohortFilter ? 'Reaplicar filtro de Paso 1 (' + props.activeDotacionList.length + ')' : 'Evaluar Dotación Completa (' + props.dotacionList.length.toLocaleString('es-CL') + ')' }}
        </button>
      </div>

      <!-- Barra Superior: Filtro Avanzado de Cargos (Columna AT) según Captura de Excel -->
      <div class="inspira-card p-4 relative z-40 overflow-visible flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-900/40 border-l-4 border-brand-500">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <Filter class="w-4 h-4" />
          </div>
          <div>
            <h4 class="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Filtrado de Cargos de Dotación (Columna AT)</span>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 font-semibold">
                {{ activeAsistenciaList.length.toLocaleString('es-CL') }} registros activos
              </span>
            </h4>
            <p class="text-[11px] text-zinc-500">
              Solo los colaboradores con los cargos seleccionados son incluidos en la tabla y en el cálculo de las tablas dinámicas.
            </p>
          </div>
        </div>

        <div class="flex items-center flex-wrap gap-2.5">
          <!-- Dropdown Selector de Cargos con Checkboxes -->
          <CargoFilterDropdown
            :cargos-list="allAvailableCargos"
            v-model:selected-cargos="selectedCargos"
          />

          <!-- Badge si hay cargos excluidos -->
          <span
            v-if="excludedCargosCount > 0"
            class="text-[11px] font-mono text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-2 py-1 rounded-lg"
          >
            {{ excludedCargosCount }} cargos excluidos
          </span>
        </div>
      </div>

      <!-- Métricas de cruce INTERACTIVAS (Clicables con Modal de Detalle) -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 relative z-10">
        <!-- Tarjeta 1: Total Registros -->
        <div
          @click="openModal('total')"
          class="inspira-card p-4 cursor-pointer hover:border-zinc-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver listado completo de marcas analizadas"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Total Registros</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-200 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
            {{ activeAsistenciaList.length.toLocaleString('es-CL') }}
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            Marcas activas • <span class="text-zinc-700 dark:text-zinc-300 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>

        <!-- Tarjeta 2: Cruce Exitoso por RUT -->
        <div
          @click="openModal('cruce')"
          class="inspira-card p-4 cursor-pointer hover:border-emerald-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver detalle del cruce por RUT"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Cruce Exitoso por RUT</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-500 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 mt-1">
            {{ matchRate.toFixed(1) }}%
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            {{ matchedCount.toLocaleString('es-CL') }} con zona • <span class="text-emerald-600 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>

        <!-- Tarjeta 3: Jornadas Abiertas (DESTACADA) -->
        <div
          @click="openModal('abiertas')"
          class="inspira-card p-4 cursor-pointer hover:border-rose-500/60 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative border-rose-500/20 bg-rose-50/20 dark:bg-rose-950/10"
          title="Haz clic para ver y copiar los casos de jornadas abiertas"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Jornadas Abiertas</span>
            <ExternalLink class="w-3.5 h-3.5 text-rose-400 group-hover:text-rose-600 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-rose-600 mt-1">
            {{ openShiftsCount.toLocaleString('es-CL') }}
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            Marcas incompletas • <span class="text-rose-600 font-bold group-hover:underline">Ver y Copiar</span>
          </span>
        </div>

        <!-- Tarjeta 4: Días en Periodo -->
        <div
          @click="openModal('dias')"
          class="inspira-card p-4 cursor-pointer hover:border-brand-500/50 hover:shadow-glow-sm hover:scale-[1.01] transition-all group select-none relative"
          title="Haz clic para ver marcas agrupadas por día"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Días en Periodo</span>
            <ExternalLink class="w-3.5 h-3.5 text-zinc-400 group-hover:text-brand-500 transition-colors" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-brand-600 mt-1">
            {{ uniqueDates.length }} días
          </p>
          <span class="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            {{ uniqueDates[0] || '-' }} al {{ uniqueDates[uniqueDates.length - 1] || '-' }} • <span class="text-brand-600 font-semibold group-hover:underline">Ver detalle</span>
          </span>
        </div>
      </div>

      <!-- Tabla Previsualización Enriquecida Completa (Hoja 'JA' con TODAS las 35 Columnas) -->
      <div class="inspira-card overflow-hidden relative z-10">
        <!-- Header de la Tabla con Buscador Global y Controles -->
        <div class="p-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-900/30">
          <div>
            <h4 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Sparkles class="w-4 h-4 text-teal-500" />
              Vista Previa: Asistencia Enriquecida Completa (Hoja 'JA' - 35 Columnas)
            </h4>
            <p class="text-xs text-zinc-500">
              Desplázate horizontalmente para revisar todos los campos de asistencia, cruce por RUT y validación de Jornadas Abiertas
            </p>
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

        <!-- Contenedor con Scroll Bidireccional para las 35 Columnas Completas -->
        <div class="overflow-auto max-h-[520px] relative">
          <table class="w-full text-left text-xs border-separate border-spacing-0 min-w-[3400px]">
            <!-- Encabezados de Columna Cohesivos y Fijos Arriba -->
            <thead class="sticky top-0 z-20 shadow-md">
              <tr class="bg-[#0f4c5c] text-white font-bold uppercase tracking-wider text-[11px]">
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[150px] border-b border-teal-700/60">Apellidos</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[150px] border-b border-teal-700/60">Nombre</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[130px] border-b border-teal-700/60">RUT Identificador</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[180px] border-b border-teal-700/60">Grupo</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[140px] border-b border-teal-700/60">
                  <div class="flex items-center justify-between gap-1">
                    <span>Fecha</span>
                    <DateHierarchyFilterDropdown
                      title="Fecha"
                      :dates="availableAsistenciaDates"
                      v-model="dateFilters.fecha"
                    />
                  </div>
                </th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[110px] border-b border-teal-700/60">Permiso</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[130px] border-b border-teal-700/60">Turno</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[90px] border-b border-teal-700/60">Entró</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Tipo</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Atraso</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[100px] border-b border-teal-700/60">Justificado</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[90px] border-b border-teal-700/60">Salió</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Tipo2</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Adelanto</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[100px] border-b border-teal-700/60">Justificado3</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[90px] border-b border-teal-700/60">Entró4</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Tipo5</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Atraso6</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[100px] border-b border-teal-700/60">Justificado7</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[90px] border-b border-teal-700/60">Salió8</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[70px] text-center bg-teal-800 border-b border-teal-700/60">JJ (Col 21)</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">Adelanto10</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[100px] border-b border-teal-700/60">Justificado11</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">HEA</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">HEC</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">HNT</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[80px] border-b border-teal-700/60">HT</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[130px] border-b border-teal-700/60">Cargo (Asist)</th>
                <!-- Columnas Cruzadas de Dotación -->
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[180px] bg-teal-900 border-b border-teal-700/60">Cargo Dot (Col AT)</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[110px] bg-teal-900 border-b border-teal-700/60">ZONA (Col 32)</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[180px] bg-teal-900 border-b border-teal-700/60">GESTOR (Col 33)</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[200px] bg-teal-900 border-b border-teal-700/60">NOMBRE COMPLETO</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[140px] bg-teal-900 border-b border-teal-700/60">SUCURSAL (Col 35)</th>
                <th class="py-2.5 px-3 whitespace-nowrap min-w-[130px] text-center bg-emerald-800 border-b border-teal-700/60">Estado Jornada</th>
              </tr>

              <!-- Fila de Filtros Interactivos por Columna Fijos -->
              <tr class="bg-[#082b33] text-white border-b border-teal-800 font-normal">
                <th class="p-1.5"><input v-model="colFilters.apellidos" placeholder="Apellidos..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.nombre" placeholder="Nombre..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.identificador" placeholder="Filtrar RUT..." class="col-filter-input font-mono" /></th>
                <th class="p-1.5"><input v-model="colFilters.grupo" placeholder="Grupo..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.fecha" placeholder="Fecha..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.permiso" placeholder="Permiso..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.turno" placeholder="Turno..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.entro" placeholder="Hora..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.tipo" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.atraso" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.justificado" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.salio" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.tipo2" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.adelanto" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.justificado3" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.entro4" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.tipo5" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.atraso6" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.justificado7" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.salio8" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.jj" placeholder="JJ (M)..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.adelanto10" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.justificado11" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.hea" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.hec" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.hnt" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.ht" placeholder="..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.cargo" placeholder="Cargo..." class="col-filter-input" /></th>
                <!-- Filtros para Columnas Cruzadas -->
                <th class="p-1.5"><input v-model="colFilters.cargoDot" placeholder="Cargo Dot..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.zona" placeholder="Zona..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.gestor" placeholder="Gestor..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.nombreCompleto" placeholder="Nombre completo..." class="col-filter-input" /></th>
                <th class="p-1.5"><input v-model="colFilters.sucursal" placeholder="Sucursal..." class="col-filter-input" /></th>
                <th class="p-1.5">
                  <select v-model="colFilters.estadoJornada" class="col-filter-input">
                    <option value="">Todos</option>
                    <option value="ABIERTA">ABIERTA</option>
                    <option value="CERRADA">CERRADA</option>
                  </select>
                </th>
              </tr>
            </thead>

            <!-- Cuerpo de la Tabla -->
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
              <tr
                v-for="(row, idx) in paginatedAsistencia"
                :key="idx"
                class="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                :class="row.esJornadaAbierta ? 'bg-rose-50/30 dark:bg-rose-950/20' : ''"
              >
                <td class="py-2 px-3 font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">{{ row.apellidos }}</td>
                <td class="py-2 px-3 font-sans text-zinc-800 dark:text-zinc-200 whitespace-nowrap">{{ row.nombre }}</td>
                <td class="py-2 px-3 font-semibold text-brand-600 dark:text-brand-400 whitespace-nowrap">{{ row.identificador }}</td>
                <td class="py-2 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap truncate max-w-[180px]" :title="row.grupo">{{ row.grupo }}</td>
                <td class="py-2 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{{ row.fecha }}</td>
                <td class="py-2 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{{ row.permiso || '-' }}</td>
                <td class="py-2 px-3 text-zinc-500 whitespace-nowrap truncate max-w-[130px]">{{ row.turno || '-' }}</td>
                <td class="py-2 px-3 text-zinc-500 whitespace-nowrap">{{ row.entro || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.tipo || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.atraso || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.justificado || '-' }}</td>
                <td class="py-2 px-3 text-zinc-500 whitespace-nowrap">{{ row.salio || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.tipo2 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.adelanto || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.justificado3 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-500 whitespace-nowrap">{{ row.entro4 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.tipo5 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.atraso6 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.justificado7 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-500 whitespace-nowrap">{{ row.salio8 || '-' }}</td>
                <td class="py-2 px-3 text-center font-bold" :class="row.jj === 'M' ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-400'">
                  {{ row.jj || '-' }}
                </td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.adelanto10 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap truncate max-w-[120px]">{{ row.justificado11 || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.hea || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.hec || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.hnt || '-' }}</td>
                <td class="py-2 px-3 text-zinc-400 whitespace-nowrap">{{ row.ht || '-' }}</td>
                <td class="py-2 px-3 font-sans text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{{ row.cargo || '-' }}</td>

                <!-- Columnas Cruzadas -->
                <td class="py-2 px-3 font-sans font-medium text-brand-700 dark:text-brand-300 whitespace-nowrap truncate max-w-[180px]" :title="row.cargoDot">
                  {{ row.cargoDot || '-' }}
                </td>
                <td class="py-2 px-3 font-semibold text-teal-600 dark:text-teal-400 whitespace-nowrap">
                  {{ row.zona }}
                </td>
                <td class="py-2 px-3 font-sans text-zinc-700 dark:text-zinc-300 whitespace-nowrap truncate max-w-[180px]" :title="row.gestor">
                  {{ row.gestor || '-' }}
                </td>
                <td class="py-2 px-3 font-sans text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                  {{ row.nombreCompleto || '-' }}
                </td>
                <td class="py-2 px-3 font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                  {{ row.sucursal }}
                </td>

                <!-- Estado Jornada Abierta -->
                <td class="py-2 px-3 text-center whitespace-nowrap">
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                    :class="row.esJornadaAbierta ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700' : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300'"
                  >
                    {{ row.esJornadaAbierta ? 'ABIERTA' : 'CERRADA' }}
                  </span>
                </td>
              </tr>

              <tr v-if="filteredAsistencia.length === 0">
                <td colspan="34" class="py-12 text-center text-zinc-400 font-sans">
                  <p class="text-sm font-semibold">No se encontraron registros de asistencia</p>
                  <p class="text-xs text-zinc-500 mt-1">Prueba modificando el selector de cargos o los filtros de columna.</p>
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
            <span class="font-semibold text-brand-600 font-mono">{{ filteredAsistencia.length.toLocaleString('es-CL') }}</span>
            registros
            <span v-if="filteredAsistencia.length !== activeAsistenciaList.length" class="text-[11px] text-brand-600">
              (filtrados de {{ activeAsistenciaList.length.toLocaleString('es-CL') }})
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

      <!-- Botones de navegación -->
      <div class="flex items-center justify-between pt-2">
        <button
          type="button"
          @click="$emit('prev')"
          class="px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>Volver al Paso 1</span>
        </button>

        <button
          type="button"
          @click="proceedToStep3"
          class="px-6 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 rounded-xl transition-all shadow-md hover:shadow-glow-sm flex items-center gap-2 cursor-pointer"
        >
          <span>Paso 3: Generar Tablas Dinámicas y Resumen ({{ activeAsistenciaList.length.toLocaleString('es-CL') }} registros)</span>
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
import { ref, reactive, computed, watch, onMounted } from 'vue'
import {
  FileCheck,
  FileSpreadsheet,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Search,
  RotateCcw,
  Filter,
  AlertTriangle
} from 'lucide-vue-next'
import FileUploadDropzone from '~/components/ui/FileUploadDropzone.vue'
import KpiDetailModal from '~/components/ui/KpiDetailModal.vue'
import CargoFilterDropdown from '~/components/reports/jornadas/CargoFilterDropdown.vue'
import DateHierarchyFilterDropdown from '~/components/reports/jornadas/DateHierarchyFilterDropdown.vue'
import { DEFAULT_UNCHECKED_CARGOS, MASTER_CARGO_LIST } from '~/utils/cargoConstants'
import {
  useJornadasAbiertasProcessor,
  type DotacionCleanRecord,
  type AsistenciaRecord
} from '~/composables/useJornadasAbiertasProcessor'

const props = defineProps<{
  dotacionList: DotacionCleanRecord[]
  activeDotacionList?: DotacionCleanRecord[]
  asistenciaList: AsistenciaRecord[]
}>()

const emit = defineEmits<{
  (e: 'update:activeDotacionList', val: DotacionCleanRecord[]): void
  (e: 'update:asistenciaList', val: AsistenciaRecord[]): void
  (e: 'update:activeAsistenciaList', val: AsistenciaRecord[]): void
  (e: 'next'): void
  (e: 'prev'): void
}>()

const { parseAsistenciaFile, getDemoDatasets, isProcessing, cleanRut, compareDatesDMY } = useJornadasAbiertasProcessor()
const uploadedFileName = ref<string>('')

// Control para omitir filtro de cohorte y evaluar dotación completa si el usuario lo desea
const ignoreCohortFilter = ref(false)

const toggleCohortFilter = () => {
  ignoreCohortFilter.value = !ignoreCohortFilter.value
  if (ignoreCohortFilter.value) {
    emit('update:activeDotacionList', props.dotacionList)
  }
}

// Filtros de fecha jerárquicos para asistencia
const dateFilters = reactive({
  fecha: [] as string[]
})

const availableAsistenciaDates = computed(() => {
  return props.asistenciaList.map(a => a.fecha).filter(Boolean)
})

// Paginación (20 registros por defecto)
const currentPage = ref(1)
const pageSize = ref(20)
const globalSearch = ref('')

// 1. FILTRO DE CARGOS (Columna AT de Dotación)
// Inicializar con la lista predefinida: todos los cargos operativos marcados, cargos gerenciales/supervisores desmarcados
const allAvailableCargos = computed(() => {
  const cargosFromDot = props.dotacionList.map(d => d.descripcionCargo).filter(Boolean)
  const cargosFromAsist = props.asistenciaList.map(a => a.cargoDot || a.cargo).filter(Boolean)
  const set = new Set<string>([...MASTER_CARGO_LIST, ...cargosFromDot, ...cargosFromAsist])
  return Array.from(set).sort()
})

const selectedCargos = ref<string[]>([])

// Seteo inicial de cargos según la regla de la captura y modelo oficial mercaderista
const initSelectedCargos = () => {
  selectedCargos.value = allAvailableCargos.value.filter(c => {
    const uc = c.toUpperCase()
    if (DEFAULT_UNCHECKED_CARGOS.includes(c)) return false
    return uc.startsWith('MERCADERISTA')
  })
}

onMounted(() => {
  initSelectedCargos()
})

watch([() => props.dotacionList.length, () => props.asistenciaList.length], () => {
  initSelectedCargos()
})

const excludedCargosCount = computed(() => {
  return allAvailableCargos.value.length - selectedCargos.value.length
})

// Conjunto de RUTs permitidos si el usuario filtró activamente la dotación en el Paso 1
const activeDotacionRuts = computed(() => {
  if (ignoreCohortFilter.value) {
    return null // Deshabilitado manualmente por el usuario para evaluar los 1.407
  }
  if (!props.activeDotacionList || props.activeDotacionList.length === 0 || props.activeDotacionList.length >= props.dotacionList.length) {
    return null // Sin filtro de cohorte en Paso 1 (aplica a todos)
  }
  const set = new Set<string>()
  props.activeDotacionList.forEach(d => {
    if (d.rutSinDv) set.add(d.rutSinDv.trim())
    if (d.rutCompleto) set.add(d.rutCompleto.trim())
  })
  return set
})

// 2. DATASET ACTIVO FILTRADO POR CARGO Y POR COHORTE DE DOTACIÓN
const activeAsistenciaList = computed(() => {
  if (selectedCargos.value.length === 0) return []
  const set = new Set(selectedCargos.value)
  const allowedRuts = activeDotacionRuts.value

  return props.asistenciaList.filter(row => {
    // Si hay un filtro activo en Dotación (Paso 1), evaluar sólo los colaboradores seleccionados
    if (allowedRuts) {
      const clean = cleanRut(row.identificador)
      if (!allowedRuts.has(clean.sinDv) && !allowedRuts.has(clean.completo)) {
        return false
      }
    }

    const cargoToCheck = (row.cargoDot || row.cargo || '').trim()
    // Si el cargo está en los seleccionados, incluir
    if (set.has(cargoToCheck)) return true
    // Si no tiene cargo asignado pero hay cargos activos, mantenerlo o excluirlo según regla
    if (!cargoToCheck) return false
    return false
  })
})

watch(activeAsistenciaList, (list) => {
  emit('update:activeAsistenciaList', list)
}, { immediate: true })

// Filtros por Columna
const colFilters = reactive({
  apellidos: '',
  nombre: '',
  identificador: '',
  grupo: '',
  fecha: '',
  permiso: '',
  turno: '',
  entro: '',
  tipo: '',
  atraso: '',
  justificado: '',
  salio: '',
  tipo2: '',
  adelanto: '',
  justificado3: '',
  entro4: '',
  tipo5: '',
  atraso6: '',
  justificado7: '',
  salio8: '',
  jj: '',
  adelanto10: '',
  justificado11: '',
  hea: '',
  hec: '',
  hnt: '',
  ht: '',
  cargo: '',
  cargoDot: '',
  zona: '',
  gestor: '',
  nombreCompleto: '',
  sucursal: '',
  estadoJornada: ''
})

const activeFiltersCount = computed(() => {
  return (
    Object.values(colFilters).filter(v => v.trim() !== '').length +
    (globalSearch.value.trim() ? 1 : 0) +
    (dateFilters.fecha.length > 0 ? 1 : 0)
  )
})

const hasActiveFilters = computed(() => activeFiltersCount.value > 0)

const clearAllFilters = () => {
  Object.keys(colFilters).forEach((k) => {
    (colFilters as any)[k] = ''
  })
  dateFilters.fecha = []
  globalSearch.value = ''
  currentPage.value = 1
}

// Filtrado Multicolumna sobre el activeAsistenciaList
const filteredAsistencia = computed(() => {
  return activeAsistenciaList.value.filter((row) => {
    // Filtro global
    if (globalSearch.value.trim()) {
      const q = globalSearch.value.toLowerCase()
      const matchGlobal = Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q))
      if (!matchGlobal) return false
    }

    // Filtro de fecha jerárquico estilo Excel
    if (dateFilters.fecha.length > 0) {
      if (dateFilters.fecha.includes('__NONE__')) return false
      if (!row.fecha || !dateFilters.fecha.includes(row.fecha)) return false
    }

    // Filtros por columna
    if (colFilters.apellidos && !row.apellidos.toLowerCase().includes(colFilters.apellidos.toLowerCase())) return false
    if (colFilters.nombre && !row.nombre.toLowerCase().includes(colFilters.nombre.toLowerCase())) return false
    if (colFilters.identificador && !row.identificador.toLowerCase().includes(colFilters.identificador.toLowerCase())) return false
    if (colFilters.grupo && !row.grupo.toLowerCase().includes(colFilters.grupo.toLowerCase())) return false
    if (colFilters.fecha && !row.fecha.toLowerCase().includes(colFilters.fecha.toLowerCase())) return false
    if (colFilters.permiso && !row.permiso.toLowerCase().includes(colFilters.permiso.toLowerCase())) return false
    if (colFilters.turno && !row.turno.toLowerCase().includes(colFilters.turno.toLowerCase())) return false
    if (colFilters.entro && !row.entro.toLowerCase().includes(colFilters.entro.toLowerCase())) return false
    if (colFilters.tipo && !row.tipo.toLowerCase().includes(colFilters.tipo.toLowerCase())) return false
    if (colFilters.atraso && !row.atraso.toLowerCase().includes(colFilters.atraso.toLowerCase())) return false
    if (colFilters.justificado && !row.justificado.toLowerCase().includes(colFilters.justificado.toLowerCase())) return false
    if (colFilters.salio && !row.salio.toLowerCase().includes(colFilters.salio.toLowerCase())) return false
    if (colFilters.tipo2 && !row.tipo2.toLowerCase().includes(colFilters.tipo2.toLowerCase())) return false
    if (colFilters.adelanto && !row.adelanto.toLowerCase().includes(colFilters.adelanto.toLowerCase())) return false
    if (colFilters.justificado3 && !row.justificado3.toLowerCase().includes(colFilters.justificado3.toLowerCase())) return false
    if (colFilters.entro4 && !row.entro4.toLowerCase().includes(colFilters.entro4.toLowerCase())) return false
    if (colFilters.tipo5 && !row.tipo5.toLowerCase().includes(colFilters.tipo5.toLowerCase())) return false
    if (colFilters.atraso6 && !row.atraso6.toLowerCase().includes(colFilters.atraso6.toLowerCase())) return false
    if (colFilters.justificado7 && !row.justificado7.toLowerCase().includes(colFilters.justificado7.toLowerCase())) return false
    if (colFilters.salio8 && !row.salio8.toLowerCase().includes(colFilters.salio8.toLowerCase())) return false
    if (colFilters.jj && !row.jj.toLowerCase().includes(colFilters.jj.toLowerCase())) return false
    if (colFilters.adelanto10 && !row.adelanto10.toLowerCase().includes(colFilters.adelanto10.toLowerCase())) return false
    if (colFilters.justificado11 && !row.justificado11.toLowerCase().includes(colFilters.justificado11.toLowerCase())) return false
    if (colFilters.hea && !String(row.hea || '').toLowerCase().includes(colFilters.hea.toLowerCase())) return false
    if (colFilters.hec && !String(row.hec || '').toLowerCase().includes(colFilters.hec.toLowerCase())) return false
    if (colFilters.hnt && !String(row.hnt || '').toLowerCase().includes(colFilters.hnt.toLowerCase())) return false
    if (colFilters.ht && !String(row.ht || '').toLowerCase().includes(colFilters.ht.toLowerCase())) return false
    if (colFilters.cargo && !row.cargo.toLowerCase().includes(colFilters.cargo.toLowerCase())) return false
    if (colFilters.cargoDot && !row.cargoDot.toLowerCase().includes(colFilters.cargoDot.toLowerCase())) return false
    if (colFilters.zona && !row.zona.toLowerCase().includes(colFilters.zona.toLowerCase())) return false
    if (colFilters.gestor && !row.gestor.toLowerCase().includes(colFilters.gestor.toLowerCase())) return false
    if (colFilters.nombreCompleto && !row.nombreCompleto.toLowerCase().includes(colFilters.nombreCompleto.toLowerCase())) return false
    if (colFilters.sucursal && !row.sucursal.toLowerCase().includes(colFilters.sucursal.toLowerCase())) return false

    if (colFilters.estadoJornada) {
      const isAbierta = row.esJornadaAbierta
      if (colFilters.estadoJornada === 'ABIERTA' && !isAbierta) return false
      if (colFilters.estadoJornada === 'CERRADA' && isAbierta) return false
    }

    return true
  })
})

watch([globalSearch, colFilters, dateFilters, pageSize, selectedCargos], () => {
  currentPage.value = 1
})

const totalPages = computed(() => Math.ceil(filteredAsistencia.value.length / pageSize.value) || 1)
const startIndex = computed(() => (currentPage.value - 1) * pageSize.value)
const endIndex = computed(() => Math.min(startIndex.value + pageSize.value, filteredAsistencia.value.length))

const paginatedAsistencia = computed(() => {
  return filteredAsistencia.value.slice(startIndex.value, endIndex.value)
})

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
    const parsed = await parseAsistenciaFile(file, props.dotacionList)
    emit('update:asistenciaList', parsed)
  } catch (err: any) {
    alert(`Error al procesar archivo de asistencia: ${err.message}`)
  }
}

const loadDemo = () => {
  uploadedFileName.value = 'GestióndeAsistencia_Demo.xlsx'
  const { demoAsistencia } = getDemoDatasets()
  emit('update:asistenciaList', demoAsistencia)
}

// Métricas reactivas basadas en activeAsistenciaList
const matchedCount = computed(() => {
  return activeAsistenciaList.value.filter(a => !a.sinDotacion).length
})

const matchRate = computed(() => {
  if (activeAsistenciaList.value.length === 0) return 100
  return (matchedCount.value / activeAsistenciaList.value.length) * 100
})

const openShiftsCount = computed(() => {
  return activeAsistenciaList.value.filter(a => a.esJornadaAbierta).length
})

const uniqueDates = computed(() => {
  return Array.from(new Set(activeAsistenciaList.value.map(a => a.fecha))).sort(compareDatesDMY)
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

const openModal = (type: 'total' | 'cruce' | 'abiertas' | 'dias') => {
  if (type === 'abiertas') {
    modalState.title = 'Casos Detectados de Jornadas Abiertas'
    modalState.subtitle = 'Marcas manuales ("JJ" = M y Permiso = "Ninguno") que requieren regularización'
    modalState.badge = `${openShiftsCount.value} Casos`
    modalState.columns = [
      { key: 'identificador', label: 'RUT' },
      { key: 'nombreCompleto', label: 'Nombre Completo' },
      { key: 'fecha', label: 'Fecha' },
      { key: 'turno', label: 'Turno' },
      { key: 'entradaEfectiva', label: 'Entró' },
      { key: 'salidaEfectiva', label: 'Salió' },
      { key: 'marcaManualTipo', label: 'Marca Manual (M)' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'gestor', label: 'Supervisor' },
      { key: 'cargoDot', label: 'Cargo Dot' }
    ]
    modalState.data = activeAsistenciaList.value.filter(a => a.esJornadaAbierta)
  } else if (type === 'total') {
    modalState.title = 'Total de Registros de Asistencia Analizados'
    modalState.subtitle = 'Padrón de marcas en sala cruzadas con dotación'
    modalState.badge = 'Asistencia Activa'
    modalState.columns = [
      { key: 'identificador', label: 'RUT' },
      { key: 'nombreCompleto', label: 'Nombre Completo' },
      { key: 'fecha', label: 'Fecha' },
      { key: 'zona', label: 'Zona' },
      { key: 'sucursal', label: 'Sucursal' },
      { key: 'turno', label: 'Turno' },
      { key: 'cargoDot', label: 'Cargo Dot' }
    ]
    modalState.data = activeAsistenciaList.value
  } else if (type === 'cruce') {
    modalState.title = 'Auditoría de Cruce por RUT con Dotación'
    modalState.subtitle = 'Detalle de correlación y registros con zona asignada'
    modalState.badge = `${matchRate.value.toFixed(1)}% Éxito`
    modalState.columns = [
      { key: 'identificador', label: 'RUT Asistencia' },
      { key: 'apellidos', label: 'Apellidos' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'zona', label: 'Zona Asignada' },
      { key: 'sucursal', label: 'Sucursal Asignada' },
      { key: 'gestor', label: 'Supervisor Asignado' }
    ]
    modalState.data = activeAsistenciaList.value
  } else if (type === 'dias') {
    modalState.title = 'Distribución de Asistencia por Días'
    modalState.subtitle = 'Volumen de marcas analizadas en cada fecha del periodo'
    modalState.badge = 'Calendario'
    modalState.columns = [
      { key: 'fecha', label: 'Fecha' },
      { key: 'total', label: 'Marcas Registradas' },
      { key: 'abiertas', label: 'Jornadas Abiertas' },
      { key: 'tasa', label: 'Tasa %' }
    ]
    const dateCounts: Record<string, { total: number; abiertas: number }> = {}
    activeAsistenciaList.value.forEach(a => {
      if (!dateCounts[a.fecha]) dateCounts[a.fecha] = { total: 0, abiertas: 0 }
      dateCounts[a.fecha].total++
      if (a.esJornadaAbierta) dateCounts[a.fecha].abiertas++
    })
    modalState.data = Object.entries(dateCounts).map(([fecha, counts]) => ({
      fecha,
      total: counts.total,
      abiertas: counts.abiertas,
      tasa: counts.total > 0 ? `${((counts.abiertas / counts.total) * 100).toFixed(1)}%` : '0.0%'
    }))
  }
  modalState.isOpen = true
}

// Al pasar al Paso 3, pasar la data activa filtrada por cargos
const proceedToStep3 = () => {
  emit('update:asistenciaList', activeAsistenciaList.value)
  emit('next')
}
</script>

<style scoped>
.col-filter-input {
  @apply w-full px-2 py-1 text-[10px] bg-white dark:bg-zinc-950 border border-teal-700/60 dark:border-zinc-800 rounded text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-teal-400 font-sans;
}
.pagination-btn {
  @apply px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer;
}
</style>
