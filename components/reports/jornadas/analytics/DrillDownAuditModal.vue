<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <!-- Backdrop con desenfoque suave -->
      <div
        class="fixed inset-0 bg-zinc-950/75 backdrop-blur-sm transition-opacity"
        @click="$emit('close')"
      ></div>

      <!-- Contenedor del Modal -->
      <div
        class="relative w-full max-w-5xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh] animate-scale-up"
      >
        <!-- 1. Cabecera del Modal -->
        <div class="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-950/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 border border-brand-500/20">
              <Calculator class="w-5 h-5" />
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                  {{ context.title }}
                </h3>
                <!-- Badges de contexto / jerarquía -->
                <span
                  v-for="(badge, idx) in context.scopeBadges"
                  :key="idx"
                  class="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono border"
                  :class="badge.color || 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20'"
                >
                  {{ badge.label }}: {{ badge.value }}
                </span>
              </div>
              <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {{ context.subtitle || 'Trazabilidad de cálculo y registros subyacentes del informe' }}
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="$emit('close')"
            class="self-start sm:self-center p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
            title="Cerrar ventana"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- 2. Cuerpo con Scroll -->
        <div class="p-6 space-y-5 overflow-y-auto">
          <!-- Tarjeta de Memoria de Cálculo y Fórmula de Negocio -->
          <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                <FileCode2 class="w-4 h-4 text-brand-500" />
                <span>Memoria de Cálculo & Regla de Negocio</span>
              </div>
              <div class="flex items-center gap-1.5 font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span>Resultado Celda:</span>
                <span class="text-sm">{{ context.metricValue }}</span>
              </div>
            </div>

            <!-- Explicación Textual -->
            <p class="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed font-sans">
              {{ context.formulaExplanation }}
            </p>

            <!-- Desglose Matemático (Si aplica: Numerador / Denominador / Resultado) -->
            <div
              v-if="context.mathematicalBreakdown"
              class="pt-2 border-t border-zinc-200/60 dark:border-zinc-800/60"
            >
              <div class="text-[11px] font-semibold text-zinc-500 mb-2">
                Desglose Aritmético:
                <code class="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono text-[10px]">
                  {{ context.mathematicalBreakdown.formula }}
                </code>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <!-- Tarjeta Numerador -->
                <div class="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                  <div>
                    <span class="text-[10px] text-zinc-400 block font-medium">
                      {{ context.mathematicalBreakdown.numeratorLabel || 'Numerador (Casos)' }}
                    </span>
                    <span class="text-base font-bold font-mono text-rose-600 dark:text-rose-400">
                      {{ context.mathematicalBreakdown.numeratorValue ?? '-' }}
                    </span>
                  </div>
                  <AlertCircle class="w-4 h-4 text-rose-500/60" />
                </div>

                <!-- Tarjeta Denominador -->
                <div class="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                  <div>
                    <span class="text-[10px] text-zinc-400 block font-medium">
                      {{ context.mathematicalBreakdown.denominatorLabel || 'Denominador (Dotación)' }}
                    </span>
                    <span class="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {{ context.mathematicalBreakdown.denominatorValue?.toLocaleString('es-CL') ?? '-' }}
                    </span>
                  </div>
                  <Users class="w-4 h-4 text-emerald-500/60" />
                </div>

                <!-- Tarjeta Tasa / Resultado -->
                <div class="p-2.5 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-between">
                  <div>
                    <span class="text-[10px] text-brand-600 dark:text-brand-400 block font-medium">
                      Tasa Resultante
                    </span>
                    <span class="text-base font-bold font-mono text-brand-600 dark:text-brand-400">
                      {{ context.mathematicalBreakdown.result }}
                    </span>
                  </div>
                  <Percent class="w-4 h-4 text-brand-500" />
                </div>
              </div>
            </div>
          </div>

          <!-- Selector de Registros y Barra de Filtros -->
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <!-- Datasets Primario / Secundario -->
            <div class="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                @click="activeDataset = 'primary'"
                class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                :class="[
                  activeDataset === 'primary'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                ]"
              >
                <AlertOctagon class="w-3.5 h-3.5" />
                <span>{{ context.primaryLabel }}</span>
              </button>

              <button
                v-if="context.secondaryRecords && context.secondaryRecords.length > 0"
                type="button"
                @click="activeDataset = 'secondary'"
                class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                :class="[
                  activeDataset === 'secondary'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
                ]"
              >
                <Users class="w-3.5 h-3.5" />
                <span>{{ context.secondaryLabel || 'Población Total Evaluada' }}</span>
              </button>

              <!-- Botón Toggle Filtros por Columna -->
              <button
                type="button"
                @click="showColumnFilters = !showColumnFilters"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer"
                :class="[
                  showColumnFilters
                    ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:text-zinc-900'
                ]"
                :title="showColumnFilters ? 'Ocultar fila de filtros por columna' : 'Mostrar filtros detallados por columna'"
              >
                <Filter class="w-3.5 h-3.5" />
                <span>Filtros Columna</span>
                <span
                  v-if="activeFiltersCount > 0"
                  class="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-brand-500 text-white font-mono"
                >
                  {{ activeFiltersCount }}
                </span>
              </button>

              <!-- Botón Limpiar Todos los Filtros -->
              <button
                v-if="activeFiltersCount > 0"
                type="button"
                @click="clearAllFilters"
                class="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all flex items-center gap-1 cursor-pointer"
                title="Restablecer todos los filtros y búsqueda"
              >
                <RotateCcw class="w-3.5 h-3.5" />
                <span>Limpiar ({{ activeFiltersCount }})</span>
              </button>
            </div>

            <!-- Buscador global en los registros del modal -->
            <div class="relative w-full sm:w-64">
              <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Buscar RUT, nombre, cargo..."
                class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>
          </div>

          <!-- 3. Grilla Detallada de Registros -->
          <div class="inspira-card overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div class="overflow-x-auto max-h-[390px] relative">
              <table class="w-full text-xs text-left border-collapse font-sans">
                <!-- Encabezado Sticky con Títulos y Filtros por Columna -->
                <thead class="sticky top-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase tracking-wider text-[10px] z-20 shadow-xs">
                  <!-- Fila 1: Nombres de Columna -->
                  <tr>
                    <th class="py-2.5 px-3 w-12 text-center">#</th>
                    <th class="py-2.5 px-3 min-w-[110px]">RUT Identificador</th>
                    <th class="py-2.5 px-3 min-w-[170px]">Nombre Colaborador</th>
                    <th class="py-2.5 px-3 min-w-[140px]">Sucursal</th>
                    <th class="py-2.5 px-3 min-w-[150px]">Supervisor / Gestor</th>
                    <th class="py-2.5 px-3 min-w-[150px]">Cargo (Col AT)</th>
                    <th class="py-2.5 px-3 min-w-[100px] text-center">Fecha</th>
                    <th class="py-2.5 px-3 min-w-[100px] text-center">Turno</th>
                    <th class="py-2.5 px-3 min-w-[105px] text-center">Entró</th>
                    <th class="py-2.5 px-3 min-w-[105px] text-center">Salió</th>
                    <th class="py-2.5 px-3 min-w-[170px] text-center">Diagnóstico Falla</th>
                  </tr>

                  <!-- Fila 2: Inputs y Selects de Filtro por Columna -->
                  <tr
                    v-if="showColumnFilters"
                    class="bg-zinc-50/95 dark:bg-zinc-900/95 border-t border-zinc-200 dark:border-zinc-700/80 normal-case tracking-normal text-[11px]"
                  >
                    <!-- # Reset -->
                    <th class="py-1.5 px-2 text-center">
                      <button
                        v-if="activeFiltersCount > 0"
                        type="button"
                        @click="clearAllFilters"
                        class="p-1 rounded text-rose-500 hover:text-rose-700 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer transition-colors"
                        title="Limpiar todos los filtros"
                      >
                        <RotateCcw class="w-3.5 h-3.5 mx-auto" />
                      </button>
                      <Filter v-else class="w-3.5 h-3.5 text-zinc-400 mx-auto" />
                    </th>

                    <!-- RUT -->
                    <th class="py-1.5 px-2">
                      <input
                        v-model="columnFilters.rut"
                        type="text"
                        placeholder="Filtrar..."
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        :class="columnFilters.rut ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20' : 'border-zinc-200 dark:border-zinc-700'"
                      />
                    </th>

                    <!-- Nombre -->
                    <th class="py-1.5 px-2">
                      <input
                        v-model="columnFilters.nombre"
                        type="text"
                        placeholder="Filtrar nombre..."
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        :class="columnFilters.nombre ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20' : 'border-zinc-200 dark:border-zinc-700'"
                      />
                    </th>

                    <!-- Sucursal -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.sucursal"
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer truncate"
                        :class="columnFilters.sucursal ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todas ({{ uniqueSucursales.length }})</option>
                        <option v-for="item in uniqueSucursales" :key="item.val" :value="item.val">
                          {{ item.label }}
                        </option>
                      </select>
                    </th>

                    <!-- Supervisor / Gestor -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.gestor"
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer truncate"
                        :class="columnFilters.gestor ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todos ({{ uniqueGestores.length }})</option>
                        <option v-for="item in uniqueGestores" :key="item.val" :value="item.val">
                          {{ item.label }}
                        </option>
                      </select>
                    </th>

                    <!-- Cargo -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.cargo"
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer truncate"
                        :class="columnFilters.cargo ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todos ({{ uniqueCargos.length }})</option>
                        <option v-for="item in uniqueCargos" :key="item.val" :value="item.val">
                          {{ item.label }}
                        </option>
                      </select>
                    </th>

                    <!-- Fecha -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.fecha"
                        class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer truncate"
                        :class="columnFilters.fecha ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todas ({{ uniqueFechas.length }})</option>
                        <option v-for="item in uniqueFechas" :key="item.val" :value="item.val">
                          {{ item.label }}
                        </option>
                      </select>
                    </th>

                    <!-- Turno -->
                    <th class="py-1.5 px-2">
                      <input
                        v-model="columnFilters.turno"
                        type="text"
                        placeholder="Filtrar..."
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                        :class="columnFilters.turno ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20' : 'border-zinc-200 dark:border-zinc-700'"
                      />
                    </th>

                    <!-- Entró -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.entro"
                        class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
                        :class="columnFilters.entro ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todos</option>
                        <option value="M">Manual (M)</option>
                        <option value="CON_MARCA">Con Marca</option>
                        <option value="NORMAL">Normal</option>
                        <option value="SIN_MARCA">Sin Marca (-)</option>
                      </select>
                    </th>

                    <!-- Salió -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.salio"
                        class="w-full px-1.5 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
                        :class="columnFilters.salio ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todos</option>
                        <option value="M">Manual (M)</option>
                        <option value="CON_MARCA">Con Marca</option>
                        <option value="NORMAL">Normal</option>
                        <option value="SIN_MARCA">Sin Marca (-)</option>
                      </select>
                    </th>

                    <!-- Diagnóstico Falla -->
                    <th class="py-1.5 px-2">
                      <select
                        v-model="columnFilters.diagnostico"
                        class="w-full px-2 py-1 text-[11px] font-normal bg-white dark:bg-zinc-950 border rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer truncate"
                        :class="columnFilters.diagnostico ? 'border-brand-500 ring-1 ring-brand-500/20 bg-brand-50/20 dark:bg-brand-950/20 font-semibold text-brand-600 dark:text-brand-400' : 'border-zinc-200 dark:border-zinc-700'"
                      >
                        <option value="">Todos ({{ uniqueDiagnosticos.length }})</option>
                        <option v-for="item in uniqueDiagnosticos" :key="item.val" :value="item.val">
                          {{ item.label }}
                        </option>
                      </select>
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 font-mono text-[11px]">
                  <tr
                    v-for="(row, idx) in paginatedRecords"
                    :key="idx"
                    class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td class="py-2 px-3 text-zinc-400 font-sans text-[10px] text-center">
                      {{ (currentPage - 1) * pageSize + idx + 1 }}
                    </td>
                    <td class="py-2 px-3 font-bold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                      {{ row.identificador || row.rutCompleto || '-' }}
                    </td>
                    <td class="py-2 px-3 font-sans text-zinc-800 dark:text-zinc-200 font-medium whitespace-nowrap">
                      {{ row.nombreCompleto || `${row.nombre || ''} ${row.apellidos || ''}`.trim() || '-' }}
                    </td>
                    <td class="py-2 px-3 font-sans text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                      {{ row.sucursal || '-' }}
                    </td>
                    <td class="py-2 px-3 font-sans text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                      {{ row.gestor || row.nombreSupervisor || '-' }}
                    </td>
                    <td class="py-2 px-3 font-sans text-zinc-600 dark:text-zinc-300 text-[10px] whitespace-nowrap">
                      {{ row.cargoDot || row.denominacionCargo || row.cargo || '-' }}
                    </td>
                    <td class="py-2 px-3 text-center text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                      {{ row.fecha || '-' }}
                    </td>
                    <td class="py-2 px-3 text-center text-zinc-500 font-sans text-[10px] whitespace-nowrap" :title="row.turno">
                      {{ row.turno || '-' }}
                    </td>
                    <td class="py-2 px-3 text-center whitespace-nowrap">
                      <div class="inline-flex items-center justify-center gap-1 font-mono">
                        <span :class="isEntroManual(row) ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-zinc-700 dark:text-zinc-300'">
                          {{ getDisplayEntroTime(row) }}
                        </span>
                        <span
                          v-if="isEntroManual(row)"
                          class="px-1 py-0.2 rounded text-[9px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                          title="Marca de entrada manual (M)"
                        >
                          M
                        </span>
                      </div>
                    </td>
                    <td class="py-2 px-3 text-center whitespace-nowrap">
                      <div class="inline-flex items-center justify-center gap-1 font-mono">
                        <span :class="isSalioManual(row) ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-zinc-700 dark:text-zinc-300'">
                          {{ getDisplaySalioTime(row) }}
                        </span>
                        <span
                          v-if="isSalioManual(row)"
                          class="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-bold"
                          title="Marca de salida manual (M) - Causa de Jornada Abierta"
                        >
                          M
                        </span>
                      </div>
                    </td>
                    <td class="py-2 px-3 text-center whitespace-nowrap">
                      <span
                        class="px-2.5 py-1 rounded-full text-[10px] font-sans font-bold shadow-xs inline-block"
                        :class="getDiagBadgeClass(row)"
                        :title="getDiagJustification(row)"
                      >
                        {{ getDiagText(row) }}
                      </span>
                    </td>
                  </tr>

                  <!-- Fila si no hay registros -->
                  <tr v-if="filteredRecords.length === 0">
                    <td colspan="11" class="py-12 text-center text-xs text-zinc-400 font-sans">
                      <div class="flex flex-col items-center justify-center gap-2">
                        <Filter class="w-8 h-8 text-zinc-300 dark:text-zinc-600" />
                        <p class="font-medium text-zinc-600 dark:text-zinc-300">
                          No se encontraron registros que coincidan con los filtros aplicados.
                        </p>
                        <button
                          v-if="activeFiltersCount > 0"
                          type="button"
                          @click="clearAllFilters"
                          class="mt-1 px-3 py-1 text-xs font-semibold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800 rounded-lg hover:bg-brand-100 dark:hover:bg-brand-900/40 cursor-pointer"
                        >
                          Limpiar todos los filtros
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Paginador del Modal -->
            <div class="px-4 py-3 bg-zinc-50 dark:bg-zinc-950/60 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span class="text-zinc-500 text-[11px]">
                Mostrando {{ (currentPage - 1) * pageSize + (filteredRecords.length > 0 ? 1 : 0) }} a {{ Math.min(currentPage * pageSize, filteredRecords.length) }} de {{ filteredRecords.length }} registros
                <span v-if="filteredRecords.length !== currentRecords.length" class="text-brand-600 dark:text-brand-400 font-bold ml-1 font-mono">
                  (filtrados de {{ currentRecords.length }} totales)
                </span>
              </span>

              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :disabled="currentPage === 1"
                  @click="currentPage--"
                  class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <span class="px-2 font-mono text-[11px] font-bold">
                  {{ currentPage }} / {{ totalPages || 1 }}
                </span>
                <button
                  type="button"
                  :disabled="currentPage >= totalPages"
                  @click="currentPage++"
                  class="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. Pie de Acciones del Modal -->
        <div class="px-6 py-3.5 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-950/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div class="flex items-center gap-2">
            <!-- Botón Copiar al Portapapeles (TSV/Excel) -->
            <button
              type="button"
              @click="copyTableToClipboard"
              class="px-3.5 py-1.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-500" />
              <Copy v-else class="w-3.5 h-3.5" />
              <span>{{ copied ? '¡Copiado para Excel!' : 'Copiar al Portapapeles' }}</span>
            </button>

            <!-- Botón Exportar Mini Excel (.xlsx) -->
            <button
              type="button"
              @click="exportAuditToExcel"
              :disabled="isExporting"
              class="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
            >
              <Loader2 v-if="isExporting" class="w-3.5 h-3.5 animate-spin" />
              <FileSpreadsheet v-else class="w-3.5 h-3.5" />
              <span>{{ isExporting ? 'Generando Excel...' : 'Descargar Excel (.xlsx)' }}</span>
            </button>
          </div>

          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-1.5 text-xs font-semibold rounded-xl bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 cursor-pointer transition-all"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Calculator,
  X,
  FileCode2,
  Users,
  AlertOctagon,
  Percent,
  Search,
  Copy,
  Check,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Filter,
  RotateCcw
} from 'lucide-vue-next'
import ExcelJS from 'exceljs'
import saveAs from 'file-saver'

export interface AuditContext {
  title: string
  subtitle?: string
  scopeBadges: { label: string; value: string; color?: string }[]
  metricValue: string | number
  metricLabel?: string
  formulaExplanation: string
  mathematicalBreakdown?: {
    formula: string
    numeratorLabel?: string
    numeratorValue?: number
    denominatorLabel?: string
    denominatorValue?: number
    result: string | number
  }
  primaryRecords: any[]
  primaryLabel: string
  secondaryRecords?: any[]
  secondaryLabel?: string
}

const props = defineProps<{
  context: AuditContext
}>()

defineEmits<{
  (e: 'close'): void
}>()

const activeDataset = ref<'primary' | 'secondary'>('primary')
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = ref(15)
const copied = ref(false)
const isExporting = ref(false)
const showColumnFilters = ref(true)

// Estado de filtros individuales por columna
interface ColumnFilters {
  rut: string
  nombre: string
  sucursal: string
  gestor: string
  cargo: string
  fecha: string
  turno: string
  entro: string
  salio: string
  diagnostico: string
}

const columnFilters = ref<ColumnFilters>({
  rut: '',
  nombre: '',
  sucursal: '',
  gestor: '',
  cargo: '',
  fecha: '',
  turno: '',
  entro: '',
  salio: '',
  diagnostico: ''
})

const activeFiltersCount = computed(() => {
  let count = 0
  if (searchQuery.value.trim()) count++
  for (const key of Object.keys(columnFilters.value) as (keyof ColumnFilters)[]) {
    if (columnFilters.value[key] && columnFilters.value[key].trim()) count++
  }
  return count
})

const clearAllFilters = () => {
  searchQuery.value = ''
  columnFilters.value = {
    rut: '',
    nombre: '',
    sucursal: '',
    gestor: '',
    cargo: '',
    fecha: '',
    turno: '',
    entro: '',
    salio: '',
    diagnostico: ''
  }
  currentPage.value = 1
}

watch(activeDataset, () => {
  clearAllFilters()
})

watch(
  [searchQuery, columnFilters],
  () => {
    currentPage.value = 1
  },
  { deep: true }
)

const currentRecords = computed(() => {
  if (activeDataset.value === 'secondary' && props.context.secondaryRecords) {
    return props.context.secondaryRecords
  }
  return props.context.primaryRecords || []
})

// Opciones únicas calculadas a partir del dataset actual con conteo
const uniqueSucursales = computed(() => {
  const map = new Map<string, number>()
  for (const r of currentRecords.value) {
    const s = (r.sucursal || '').trim()
    if (s) map.set(s, (map.get(s) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const uniqueGestores = computed(() => {
  const map = new Map<string, number>()
  for (const r of currentRecords.value) {
    const g = (r.gestor || r.nombreSupervisor || '').trim()
    if (g) map.set(g, (map.get(g) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const uniqueCargos = computed(() => {
  const map = new Map<string, number>()
  for (const r of currentRecords.value) {
    const c = (r.cargoDot || r.denominacionCargo || r.cargo || '').trim()
    if (c) map.set(c, (map.get(c) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const uniqueFechas = computed(() => {
  const map = new Map<string, number>()
  for (const r of currentRecords.value) {
    const f = (r.fecha || '').trim()
    if (f) map.set(f, (map.get(f) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const uniqueDiagnosticos = computed(() => {
  const map = new Map<string, number>()
  for (const r of currentRecords.value) {
    const d = getDiagText(r).trim()
    if (d) map.set(d, (map.get(d) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([val, count]) => ({ val, label: `${val} (${count})` }))
    .sort((a, b) => a.val.localeCompare(b.val, 'es'))
})

const filteredRecords = computed(() => {
  let list = currentRecords.value

  // 1. Buscador global
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter(r => {
      const rut = (r.identificador || r.rutCompleto || '').toLowerCase()
      const name = (r.nombreCompleto || `${r.nombre || ''} ${r.apellidos || ''}`).toLowerCase()
      const suc = (r.sucursal || '').toLowerCase()
      const sup = (r.gestor || r.nombreSupervisor || '').toLowerCase()
      const cargo = (r.cargoDot || r.denominacionCargo || r.cargo || '').toLowerCase()
      const fecha = (r.fecha || '').toLowerCase()
      const turno = (r.turno || '').toLowerCase()
      const diag = getDiagText(r).toLowerCase()
      return (
        rut.includes(q) ||
        name.includes(q) ||
        suc.includes(q) ||
        sup.includes(q) ||
        cargo.includes(q) ||
        fecha.includes(q) ||
        turno.includes(q) ||
        diag.includes(q)
      )
    })
  }

  // 2. Filtro RUT
  if (columnFilters.value.rut.trim()) {
    const q = columnFilters.value.rut.toLowerCase().replace(/[.\-\s]/g, '')
    list = list.filter(r => {
      const rut = (r.identificador || r.rutCompleto || '').toLowerCase().replace(/[.\-\s]/g, '')
      return rut.includes(q)
    })
  }

  // 3. Filtro Nombre
  if (columnFilters.value.nombre.trim()) {
    const q = columnFilters.value.nombre.toLowerCase().trim()
    list = list.filter(r => {
      const name = (r.nombreCompleto || `${r.nombre || ''} ${r.apellidos || ''}`).toLowerCase()
      return name.includes(q)
    })
  }

  // 4. Filtro Sucursal
  if (columnFilters.value.sucursal) {
    list = list.filter(r => (r.sucursal || '').trim() === columnFilters.value.sucursal)
  }

  // 5. Filtro Supervisor / Gestor
  if (columnFilters.value.gestor) {
    list = list.filter(r => (r.gestor || r.nombreSupervisor || '').trim() === columnFilters.value.gestor)
  }

  // 6. Filtro Cargo
  if (columnFilters.value.cargo) {
    list = list.filter(r => (r.cargoDot || r.denominacionCargo || r.cargo || '').trim() === columnFilters.value.cargo)
  }

  // 7. Filtro Fecha
  if (columnFilters.value.fecha) {
    list = list.filter(r => (r.fecha || '').trim() === columnFilters.value.fecha)
  }

  // 8. Filtro Turno
  if (columnFilters.value.turno.trim()) {
    const q = columnFilters.value.turno.toLowerCase().trim()
    list = list.filter(r => (r.turno || '').toLowerCase().includes(q))
  }

  // 9. Filtro Entró
  if (columnFilters.value.entro) {
    const val = columnFilters.value.entro
    list = list.filter(r => {
      const t = getDisplayEntroTime(r)
      const isM = isEntroManual(r)
      if (val === 'M') return isM
      if (val === 'CON_MARCA') return t !== '-'
      if (val === 'SIN_MARCA') return t === '-'
      if (val === 'NORMAL') return t !== '-' && !isM
      return true
    })
  }

  // 10. Filtro Salió
  if (columnFilters.value.salio) {
    const val = columnFilters.value.salio
    list = list.filter(r => {
      const t = getDisplaySalioTime(r)
      const isM = isSalioManual(r)
      if (val === 'M') return isM
      if (val === 'CON_MARCA') return t !== '-'
      if (val === 'SIN_MARCA') return t === '-'
      if (val === 'NORMAL') return t !== '-' && !isM
      return true
    })
  }

  // 11. Filtro Diagnóstico
  if (columnFilters.value.diagnostico) {
    list = list.filter(r => getDiagText(r).trim() === columnFilters.value.diagnostico)
  }

  return list
})

const totalPages = computed(() => Math.ceil(filteredRecords.value.length / pageSize.value) || 1)

const paginatedRecords = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredRecords.value.slice(start, start + pageSize.value)
})

const isEntroManual = (r: any): boolean => {
  if (r.esEntradaManual) return true
  const tipo = String(r.tipo || '').toUpperCase()
  const tipo5 = String(r.tipo5 || '').toUpperCase()
  const ee = String(r.entradaEfectiva || '')
  return tipo === 'M' || tipo5 === 'M' || ee.includes('M')
}

const isSalioManual = (r: any): boolean => {
  if (r.esSalidaManual) return true
  const jj = String(r.jj || '').toUpperCase()
  const tipo2 = String(r.tipo2 || '').toUpperCase()
  const se = String(r.salidaEfectiva || '')
  return jj === 'M' || tipo2 === 'M' || se.includes('M')
}

const getDisplayEntroTime = (r: any): string => {
  const val = r.entradaEfectiva || r.entro || r.entro4 || ''
  const clean = String(val).replace(/[^\d:]/g, '').trim()
  return clean || '-'
}

const getDisplaySalioTime = (r: any): string => {
  const val = r.salidaEfectiva || r.salio8 || r.salio || ''
  const clean = String(val).replace(/[^\d:]/g, '').trim()
  return clean || '-'
}

const getDisplayEntroText = (r: any): string => {
  const t = getDisplayEntroTime(r)
  if (t === '-') return '-'
  return isEntroManual(r) ? `${t} M` : t
}

const getDisplaySalioText = (r: any): string => {
  const t = getDisplaySalioTime(r)
  if (t === '-') return '-'
  return isSalioManual(r) ? `${t} M` : t
}

const getManualTag = (r: any): string => {
  if (r.marcaManualTipo && r.marcaManualTipo !== '-') return r.marcaManualTipo
  const manualEntrada = isEntroManual(r)
  const manualSalida = isSalioManual(r)
  if (manualEntrada && manualSalida) return 'Entrada y Salida Manual (M)'
  if (manualSalida) return 'Salida Manual (M)'
  if (manualEntrada) return 'Entrada Manual (M)'
  return '-'
}

const getDiagText = (r: any): string => {
  const entroTime = getDisplayEntroTime(r)
  const salioTime = getDisplaySalioTime(r)
  const hasEntro = !!entroTime && entroTime !== '-'
  const hasSalio = !!salioTime && salioTime !== '-'
  const manualSalida = isSalioManual(r)
  const manualEntrada = isEntroManual(r)

  if (r.esJornadaAbierta) {
    if (manualSalida && !manualEntrada) return 'Jornada Abierta (Salida Manual M)'
    if (manualEntrada && !manualSalida) return 'Jornada Abierta (Entrada Manual M)'
    if (manualSalida && manualEntrada) return 'Jornada Abierta (E/S Manual M)'
    if (hasEntro && !hasSalio) return 'Entró sin Salida'
    if (!hasEntro && hasSalio) return 'Salió sin Entrada'
    if (!hasEntro && !hasSalio) return 'Sin Marcas (JJ=M)'
    return 'Jornada Abierta (M)'
  }

  if (hasEntro && !hasSalio) return 'Entró sin Salida'
  if (!hasEntro && hasSalio) return 'Salió sin Entrada'
  return 'Cerrada OK'
}

const getDiagBadgeClass = (r: any): string => {
  const text = getDiagText(r)
  if (text.includes('Salida Manual') || text.includes('E/S Manual')) {
    return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
  }
  if (text.includes('Entrada Manual')) {
    return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
  }
  if (text === 'Entró sin Salida') {
    return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
  }
  if (text === 'Salió sin Entrada') {
    return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
  }
  if (text.includes('Sin Marcas')) {
    return 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/30'
  }
  if (text.includes('Jornada Abierta')) {
    return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30'
  }
  return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
}

const getDiagJustification = (r: any): string => {
  if (r.justificacionAuditoria) return r.justificacionAuditoria
  const entroText = getDisplayEntroText(r)
  const salioText = getDisplaySalioText(r)
  const manualSalida = isSalioManual(r)
  const manualEntrada = isEntroManual(r)

  if (r.esJornadaAbierta) {
    if (manualSalida && !manualEntrada) {
      return `Ingresó a las ${entroText}. Omitió marcación biométrica de salida. La salida fue ingresada manualmente con marca 'M' a las ${salioText} (Permiso: Ninguno, JJ: M).`
    }
    if (manualEntrada && !manualSalida) {
      return `Marcación de ingreso registrada de manera manual con 'M' a las ${entroText}. Salida a las ${salioText}.`
    }
    if (manualSalida && manualEntrada) {
      return `Tanto la entrada (${entroText}) como la salida (${salioText}) fueron ingresadas manualmente con marca 'M'. Sin marcas biométricas directas.`
    }
    if (entroText !== '-' && salioText === '-') {
      return `Registró ingreso a las ${entroText}, pero no existe marcación de salida ni regularización manual.`
    }
    if (entroText === '-' && salioText !== '-') {
      return `Registró salida a las ${salioText}, sin haber registrado previamente su ingreso.`
    }
    return `Jornada clasificada como abierta bajo regla corporativa de asistencia (Permiso Ninguno, JJ=M).`
  }
  return 'Jornada cerrada correctamente con marcaciones biométricas válidas.'
}

const copyTableToClipboard = () => {
  const list = filteredRecords.value
  if (list.length === 0) return

  const headers = [
    'RUT',
    'Nombre Completo',
    'Sucursal',
    'Supervisor/Gestor',
    'Cargo',
    'Fecha',
    'Turno',
    'Entró',
    'Salió',
    'Marca Manual (M)',
    'Diagnóstico Falla',
    'Justificación Auditoría'
  ]
  const rows = list.map(r => [
    r.identificador || r.rutCompleto || '',
    r.nombreCompleto || `${r.nombre || ''} ${r.apellidos || ''}`.trim(),
    r.sucursal || '',
    r.gestor || r.nombreSupervisor || '',
    r.cargoDot || r.denominacionCargo || r.cargo || '',
    r.fecha || '',
    r.turno || '',
    getDisplayEntroText(r),
    getDisplaySalioText(r),
    getManualTag(r),
    getDiagText(r),
    getDiagJustification(r)
  ])

  const tsv = [headers.join('\t'), ...rows.map(row => row.join('\t'))].join('\n')
  navigator.clipboard.writeText(tsv).then(() => {
    copied.value = true
    setTimeout(() => { copied.value = false }, 3000)
  })
}

const exportAuditToExcel = async () => {
  isExporting.value = true
  try {
    const workbook = new ExcelJS.Workbook()
    const sheetName = (props.context.title || 'Auditoria').slice(0, 30).replace(/[:\\/?*[\]]/g, '')
    const worksheet = workbook.addWorksheet(sheetName, { views: [{ showGridLines: true }] })

    // Fila 1: Título y Fórmula
    const titleRow = worksheet.addRow([props.context.title])
    titleRow.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF1B4D2E' } }

    const subtitleRow = worksheet.addRow([`Memoria de Cálculo: ${props.context.formulaExplanation}`])
    subtitleRow.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF4A5568' } }

    if (props.context.mathematicalBreakdown) {
      const formulaRow = worksheet.addRow([`Fórmula: ${props.context.mathematicalBreakdown.formula} = ${props.context.mathematicalBreakdown.result}`])
      formulaRow.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF2D3748' } }
    }
    // Fila resumen de filtros aplicados si corresponde
    const exportList = filteredRecords.value
    if (exportList.length !== currentRecords.value.length) {
      const filterRow = worksheet.addRow([`Registros Filtrados: ${exportList.length} de ${currentRecords.value.length} totales en esta vista`])
      filterRow.font = { name: 'Calibri', size: 10, italic: true, bold: true, color: { argb: 'FF0D9488' } }
    }
    worksheet.addRow([])

    // Encabezados
    const headerRow = worksheet.addRow([
      '#',
      'RUT Identificador',
      'Nombre Colaborador',
      'Sucursal',
      'Supervisor / Gestor',
      'Cargo (Col AT)',
      'Fecha',
      'Turno Programado',
      'Entró',
      'Salió',
      'Marca Manual (M)',
      'Diagnóstico Falla / Estado',
      'Justificación Auditoría Operacional'
    ])

    headerRow.eachCell(cell => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4D2E' } }
      cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFFFF' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'medium', color: { argb: 'FFFFFFFF' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      }
    })
    headerRow.height = 24

    // Datos filtrados
    exportList.forEach((r, idx) => {
      const isManual = isSalioManual(r) || isEntroManual(r) || r.esJornadaAbierta
      const row = worksheet.addRow([
        idx + 1,
        r.identificador || r.rutCompleto || '',
        r.nombreCompleto || `${r.nombre || ''} ${r.apellidos || ''}`.trim(),
        r.sucursal || '',
        r.gestor || r.nombreSupervisor || '',
        r.cargoDot || r.denominacionCargo || r.cargo || '',
        r.fecha || '',
        r.turno || '',
        getDisplayEntroText(r),
        getDisplaySalioText(r),
        getManualTag(r),
        getDiagText(r),
        getDiagJustification(r)
      ])

      row.height = 20
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 9.5 }
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        }

        // Centrado para índices, fechas, horas y estado
        if ([1, 7, 8, 9, 10, 11, 12].includes(colNumber)) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' }
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' }
        }

        // Destacar columnas Entró y Salió si fueron manuales
        if (colNumber === 9 && isEntroManual(r)) {
          cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFB45309' } }
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } }
        } else if (colNumber === 10 && isSalioManual(r)) {
          cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFDC2626' } }
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
        } else if (colNumber === 12 && isManual) {
          cell.font = { name: 'Calibri', bold: true, color: { argb: 'FF991B1B' } }
        }
      })
    })

    // Auto-ajustar anchos
    worksheet.columns.forEach((col: any) => {
      let maxLen = 12
      col.eachCell({ includeEmpty: false }, (cell: any) => {
        const len = cell.value ? String(cell.value).length : 0
        if (len > maxLen) maxLen = Math.min(len, 60)
      })
      col.width = Math.max(maxLen + 3, 10)
    })

    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const filterSuffix = exportList.length !== currentRecords.value.length ? '_Filtrado' : ''
    saveAs(blob, `Auditoria_JA_${String(props.context.metricValue).replace(/[^\w]/g, '_')}${filterSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`)
  } catch (err) {
    console.error('Error al exportar auditoría a Excel:', err)
  } finally {
    isExporting.value = false
  }
}
</script>
