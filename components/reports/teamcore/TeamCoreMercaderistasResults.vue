<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Barra Superior -->
    <div class="inspira-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-transparent border-purple-500/20">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-1">
          <CheckCircle2 class="w-4 h-4 text-purple-500" />
          <span>Etapa Final • Motor Mercaderistas TeamCore</span>
        </div>
        <h3 class="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center flex-wrap gap-2">
          <span>Consolidado de Cumplimiento — Mercaderistas</span>
          <span class="px-2 py-0.5 text-xs font-mono font-bold rounded-lg bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/20">
            {{ masterCatalog.length }} Mercaderistas
          </span>
          <span
            class="px-2 py-0.5 text-[10px] font-bold rounded-full inline-flex items-center gap-1 border"
            :class="cloudSynced ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="cloudSynced ? 'bg-emerald-500' : 'bg-amber-500'" />
            {{ cloudSynced ? 'Sincronizado con Supabase' : 'Modo Local' }}
          </span>
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">
          Rango activo: <strong>{{ workingData.datesFormatted[0] }}</strong> al <strong>{{ workingData.datesFormatted[workingData.datesFormatted.length - 1] }}</strong>
          ({{ workingData.datesFormatted.length }} días) • Período detectado: <strong>{{ periodLabel }}</strong>.
        </p>
      </div>

      <div class="flex items-center flex-wrap gap-2">
        <button
          type="button"
          @click="emit('edit-range')"
          class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:bg-zinc-100"
        >
          <Calendar class="w-3.5 h-3.5 text-purple-500" />
          <span>Ajustar Rango</span>
        </button>
        <button
          type="button"
          @click="showCloudModal = true"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-700 rounded-xl cursor-pointer shadow-sm"
        >
          <Database class="w-3.5 h-3.5" />
          <span>Supabase Cloud</span>
        </button>
        <button
          type="button"
          :disabled="isExporting"
          @click="handleExportWorkbook"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow-md cursor-pointer disabled:opacity-50"
        >
          <FileSpreadsheet class="w-4 h-4" />
          <span>{{ isExporting ? 'Generando...' : 'Exportar 4 Pestañas (.xlsx)' }}</span>
        </button>
        <button
          type="button"
          @click="emit('reset')"
          class="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-zinc-400 hover:text-rose-500 cursor-pointer"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>Nuevo</span>
        </button>
      </div>
    </div>

    <!-- Navegación entre las 3 Pestañas Espejo -->
    <div class="inspira-card p-1.5 bg-zinc-100/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        @click="activeTab = 'data'"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
        :class="activeTab === 'data' ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200 dark:border-zinc-700' : 'text-zinc-500 hover:text-zinc-800'"
      >
        <TableIcon class="w-4 h-4 text-purple-500" />
        <span>1. Data Mercaderistas</span>
        <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-200/70 dark:bg-zinc-700">{{ workingData.rows.length }}</span>
      </button>
      <button
        type="button"
        @click="activeTab = 'gestores'"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
        :class="activeTab === 'gestores' ? 'bg-white dark:bg-zinc-800 text-purple-600 dark:text-purple-400 shadow-sm border border-purple-500/30' : 'text-zinc-500 hover:text-zinc-800'"
      >
        <BarChart3 class="w-4 h-4 text-indigo-500" />
        <span>2. Mercaderistas (Editable CRUD)</span>
        <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold">{{ auditTable.totalMercaderistas }}</span>
      </button>
      <button
        type="button"
        @click="activeTab = 'td'"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
        :class="activeTab === 'td' ? 'bg-white dark:bg-zinc-800 text-emerald-700 dark:text-emerald-400 shadow-sm border border-emerald-500/30' : 'text-zinc-500 hover:text-zinc-800'"
      >
        <Layers class="w-4 h-4 text-emerald-600" />
        <span>3. TD Mercaderistas (Resumen)</span>
        <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">Semáforos</span>
      </button>
    </div>

    <!-- ================================================================ -->
    <!-- PESTAÑA 1: DATA MERCADERISTAS (Matriz Limpia Etapa 1)            -->
    <!-- ================================================================ -->
    <div v-if="activeTab === 'data'" class="space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="inspira-card p-3.5 border-l-4 border-l-purple-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Total Visitas</div>
          <div class="text-2xl font-extrabold font-mono text-purple-600 dark:text-purple-400">{{ workingData.grandTotal.toLocaleString('es-CL') }}</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-indigo-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Usuarios CSV</div>
          <div class="text-2xl font-extrabold font-mono">{{ workingData.rows.length }}</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-emerald-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Promedio Diario</div>
          <div class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">{{ workingData.averageDaily.toLocaleString('es-CL') }}</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-amber-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Días Activos</div>
          <div class="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400">{{ workingData.datesFormatted.length }}</div>
        </div>
      </div>

      <div class="inspira-card p-3 flex flex-wrap items-center justify-between gap-2">
        <div class="relative flex-1 min-w-[220px] max-w-sm">
          <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input v-model="dataSearch" type="text" placeholder="Buscar usuario responsable..." class="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl" />
        </div>
        <button
          type="button"
          @click="activeTab = 'gestores'"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow cursor-pointer"
        >
          <BarChart3 class="w-4 h-4" />
          <span>Previsualizar Tab Mercaderistas</span>
          <ArrowRight class="w-3.5 h-3.5" />
        </button>
      </div>

      <div class="inspira-card overflow-hidden border border-zinc-200 dark:border-zinc-800">
        <div class="overflow-x-auto max-h-[540px]">
          <table class="w-full text-[11px] border-collapse font-mono">
            <thead class="sticky top-0 z-10 bg-slate-900 text-white">
              <tr>
                <th class="py-2 px-3 text-left sticky left-0 z-20 bg-slate-900 min-w-[210px]">User Responsable</th>
                <th v-for="d in workingData.datesFormatted" :key="d" class="py-2 px-2 text-center whitespace-nowrap">{{ d.slice(0, 5) }}</th>
                <th class="py-2 px-3 text-center bg-slate-800">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
              <tr v-for="r in filteredDataRows" :key="r.nombre" class="hover:bg-purple-50/40 dark:hover:bg-purple-950/20">
                <td class="py-1.5 px-3 sticky left-0 bg-white dark:bg-zinc-900 font-semibold border-r border-zinc-200 dark:border-zinc-800">{{ r.nombre }}</td>
                <td v-for="(v, i) in r.values" :key="i" class="py-1.5 px-2 text-center" :class="v > 0 ? 'font-bold text-zinc-900 dark:text-zinc-100' : 'text-zinc-300 dark:text-zinc-700'">{{ v }}</td>
                <td class="py-1.5 px-3 text-center font-bold bg-zinc-50 dark:bg-zinc-800/40">{{ r.total }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- PESTAÑA 2: MERCADERISTAS (Matriz Consolidada + CRUD en Línea)    -->
    <!-- ================================================================ -->
    <div v-else-if="activeTab === 'gestores'" class="space-y-4">
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div class="inspira-card p-3.5 border-l-4 border-l-purple-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Mercaderistas</div>
          <div class="text-2xl font-extrabold font-mono">{{ auditTable.totalMercaderistas }}</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-emerald-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Cump. Mensual</div>
          <div class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">{{ (auditTable.avgCumplimientoMensual * 100).toFixed(1) }}%</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-blue-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Realizadas</div>
          <div class="text-2xl font-extrabold font-mono">{{ auditTable.totalRealizadas.toLocaleString('es-CL') }}</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-amber-500">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Meta (Lun–Sáb)</div>
          <div class="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400">{{ auditTable.totalMeta.toLocaleString('es-CL') }}</div>
        </div>
        <div class="inspira-card p-3.5 border-l-4 border-l-indigo-500 col-span-2 lg:col-span-1">
          <div class="text-[11px] uppercase text-zinc-400 font-semibold">Gestores Jefe</div>
          <div class="text-2xl font-extrabold font-mono">{{ auditTable.gestoresDisponibles.length }}</div>
        </div>
      </div>

      <!-- Toolbar CRUD -->
      <div class="inspira-card p-3.5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            <div class="relative flex-1 min-w-[200px] max-w-xs">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input v-model="search" type="text" placeholder="Buscar nombre, usuario, gestor, RUT..." class="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg" />
            </div>
            <select v-model="zonaFilter" class="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <option value="Todas">Zona: Todas</option>
              <option v-for="z in auditTable.zonasDisponibles" :key="z" :value="z">{{ z }}</option>
            </select>
            <select v-model="gestorFilter" class="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 max-w-[220px]">
              <option value="Todos">Gestor: Todos</option>
              <option v-for="g in auditTable.gestoresDisponibles" :key="g" :value="g">{{ g }}</option>
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="syncCatalogToSupabase"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 cursor-pointer"
              title="Subir catálogo maestro actual a Supabase (upsert por usuario)"
            >
              <Database class="w-3.5 h-3.5" />
              <span>Sincronizar Catálogo Base</span>
            </button>
            <button
              v-if="inlineEdit && selectedUsuarios.size > 0"
              type="button"
              @click="deleteSelectedMercaderistas"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
            >
              <Trash2 class="w-3.5 h-3.5" />
              <span>Eliminar seleccionados ({{ selectedUsuarios.size }})</span>
            </button>
            <button
              type="button"
              @click="toggleInlineEdit"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer"
              :class="inlineEdit ? 'bg-amber-500 text-white border-amber-500' : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700'"
            >
              <Edit2 class="w-3.5 h-3.5" />
              <span>{{ inlineEdit ? 'Edición por fila: ON' : 'Editar en tabla' }}</span>
            </button>
            <button
              type="button"
              @click="showAddForm = !showAddForm"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Agregar Mercaderista</span>
            </button>
            <button
              type="button"
              @click="activeTab = 'td'"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <Layers class="w-3.5 h-3.5" />
              <span>Ver TD Mercaderistas</span>
            </button>
          </div>
        </div>

        <!-- Formulario inline para agregar mercaderista -->
        <div v-if="showAddForm" class="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-xs">
          <input v-model="newItem.nombre" placeholder="Nombre *" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950" />
          <input v-model="newItem.usuario" placeholder="Usuario TeamCore *" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
          <input v-model="newItem.rut" placeholder="RUT" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
          <select v-model="newItem.zona" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
            <option value="CENTRO SUR">CENTRO SUR</option>
            <option value="NORTE">NORTE</option>
            <option value="SANTIAGO">SANTIAGO</option>
            <option value="SUR">SUR</option>
          </select>
          <input v-model="newItem.subgerente" placeholder="Subgerente" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 uppercase" />
          <input v-model="newItem.nombreCompletoGestor" placeholder="Gestor a cargo" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 uppercase" />
          <div class="flex items-center gap-1.5">
            <button type="button" @click="addMercaderista" class="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">Guardar</button>
            <button type="button" @click="showAddForm = false" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 cursor-pointer">✕</button>
          </div>
        </div>

        <!-- Banner Dinámico Calendario Operacional -->
        <div class="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[11px] flex flex-wrap items-center justify-between gap-2 text-purple-800 dark:text-purple-300">
          <span>
            <strong>Calendario Operacional ({{ periodLabel }}):</strong>
            Cobertura diaria = <code>1</code> (Lun–Sáb), <code>0</code> (Domingo) — igual a Fila 1 de la pestaña <code>Mercaderistas</code>.
          </span>
          <span class="flex items-center gap-2 font-mono">
            <span v-if="isLoadingMaster" class="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
              <Loader2 class="w-3 h-3 animate-spin" />
              <span>Sincronizando catálogo...</span>
            </span>
            <span>Mostrando {{ pageStartIndex }}–{{ pageEndIndex }} de {{ filteredAuditRows.length }} ({{ auditTable.rows.length }} total)</span>
          </span>
        </div>
      </div>

      <!-- Tabla Consolidada Mercaderistas -->
      <div class="inspira-card overflow-hidden border border-zinc-200 dark:border-zinc-800">
        <div v-if="isLoadingMaster && auditTable.rows.length === 0" class="p-8 flex items-center justify-center gap-2 text-xs text-zinc-500">
          <Loader2 class="w-4 h-4 animate-spin text-purple-500" />
          <span>Cargando catálogo maestro de mercaderistas...</span>
        </div>
        <div class="overflow-x-auto max-h-[600px]">
          <table class="w-full text-[11px] border-collapse">
            <thead class="sticky top-0 z-20 bg-slate-900 text-white text-[10px]">
              <tr>
                <th class="py-2 px-2.5 text-left sticky left-0 z-30 bg-slate-900 min-w-[235px]">
                  <div class="flex items-center gap-2">
                    <input
                      v-if="inlineEdit"
                      type="checkbox"
                      :checked="allVisibleSelected"
                      @change="toggleSelectAllVisible"
                      class="cursor-pointer accent-purple-500"
                    />
                    <span>Mercaderista / Usuario</span>
                  </div>
                </th>
                <th class="py-2 px-2 text-left min-w-[100px]">Zona</th>
                <th class="py-2 px-2 text-left min-w-[125px]">Subgerente</th>
                <th class="py-2 px-2 text-left min-w-[165px]">Gestor a Cargo</th>
                <th class="py-2 px-2 text-left min-w-[130px]">Sala</th>
                <th class="py-2 px-2 text-left min-w-[100px]">Cadena</th>
                <th class="py-2 px-2 text-left min-w-[110px]">Sucursal</th>
                <th v-if="auditTable.prevMonthDay" class="py-2 px-1.5 text-center bg-purple-950 text-purple-200 min-w-[40px]">
                  <div class="text-[8px]">{{ auditTable.prevMonthDay.dayName }}</div>
                  <div>{{ auditTable.prevMonthDay.dayNumber }}</div>
                </th>
                <th v-for="d in auditTable.monthDays" :key="d.isoDate" class="py-2 px-1 text-center font-mono min-w-[34px]" :class="d.dayName === 'Dom' ? 'text-amber-300 bg-slate-800' : ''">
                  <div class="text-[8px] opacity-75">{{ d.dayName }}</div>
                  <div>{{ d.dayNumber }}</div>
                </th>
                <th class="py-2 px-1.5 text-center bg-blue-900">S1%</th>
                <th class="py-2 px-1.5 text-center bg-teal-900">S2%</th>
                <th class="py-2 px-1.5 text-center bg-indigo-900">S3%</th>
                <th class="py-2 px-1.5 text-center bg-amber-900">S4%</th>
                <th class="py-2 px-1.5 text-center bg-purple-900">S5%</th>
                <th class="py-2 px-2 text-center bg-emerald-900">Mensual</th>
                <th v-if="inlineEdit" class="py-2 px-2 text-center bg-slate-800 min-w-[76px]">Acción</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono">
              <tr
                v-for="row in paginatedAuditRows"
                :key="row.usuario"
                v-memo="[
                  row.usuario,
                  editingUsuario === row.usuario,
                  editingUsuario === row.usuario ? draftVersion : 0,
                  selectedUsuarios.has(row.usuario),
                  inlineEdit,
                  row.updatedAt || '',
                  row.totalReal,
                  auditTable.monthDays.length
                ]"
                class="hover:bg-purple-50/40 dark:hover:bg-purple-950/20"
                :class="[
                  selectedUsuarios.has(row.usuario) ? 'bg-rose-50/50 dark:bg-rose-950/20' : '',
                  editingUsuario === row.usuario ? 'bg-amber-50/60 dark:bg-amber-950/25 ring-1 ring-inset ring-amber-400/60' : '',
                  inlineEdit && editingUsuario !== row.usuario ? 'cursor-pointer' : ''
                ]"
                @click="inlineEdit && editingUsuario !== row.usuario ? startEditRow(row) : undefined"
              >
                <td class="py-1.5 px-2.5 sticky left-0 z-10 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 font-sans">
                  <div class="flex items-center justify-between gap-1.5">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <input
                        v-if="inlineEdit"
                        type="checkbox"
                        :checked="selectedUsuarios.has(row.usuario)"
                        @click.stop
                        @change="toggleSelectOne(row.usuario)"
                        class="cursor-pointer accent-purple-500 shrink-0"
                      />
                      <div class="min-w-0">
                        <div class="font-bold truncate max-w-[165px]" :title="row.nombre">{{ row.nombre }}</div>
                        <div class="text-[9px] text-zinc-400 font-mono truncate">{{ row.usuario }}</div>
                      </div>
                    </div>
                    <button
                      v-if="inlineEdit && editingUsuario !== row.usuario"
                      type="button"
                      @click.stop="startEditRow(row)"
                      class="p-1 text-amber-500 hover:bg-amber-500/15 rounded cursor-pointer shrink-0"
                      title="Editar esta fila"
                    >
                      <Edit2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td class="py-1 px-1.5 font-sans">
                  <select
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model="draftRow.zona"
                    @click.stop
                    @change="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="px-1 py-0.5 text-[10px] rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  >
                    <option value="CENTRO SUR">CENTRO SUR</option>
                    <option value="NORTE">NORTE</option>
                    <option value="SANTIAGO">SANTIAGO</option>
                    <option value="SUR">SUR</option>
                  </select>
                  <span v-else class="text-[10px]">{{ row.zona }}</span>
                </td>
                <td class="py-1 px-1.5 font-sans">
                  <input
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model="draftRow.subgerente"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-28 px-1 py-0.5 text-[10px] uppercase rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else class="text-[10px] text-zinc-500">{{ row.subgerente }}</span>
                </td>
                <td class="py-1 px-1.5 font-sans">
                  <input
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model="draftRow.nombreCompletoGestor"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-36 px-1 py-0.5 text-[10px] uppercase rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else class="text-[10px] truncate block max-w-[160px]" :title="row.nombreCompletoGestor">{{ row.nombreCompletoGestor }}</span>
                </td>
                <td class="py-1 px-1.5 font-sans">
                  <input
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model="draftRow.sala"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-28 px-1 py-0.5 text-[10px] rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else class="text-[10px] truncate block max-w-[125px] text-zinc-500" :title="row.sala">{{ row.sala || '—' }}</span>
                </td>
                <td class="py-1 px-1.5 font-sans">
                  <input
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model="draftRow.cadena"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-24 px-1 py-0.5 text-[10px] rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else class="text-[10px] text-zinc-500">{{ row.cadena || '—' }}</span>
                </td>
                <td class="py-1 px-1.5 font-sans">
                  <input
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model="draftRow.sucursal"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-24 px-1 py-0.5 text-[10px] rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else class="text-[10px] text-zinc-500">{{ row.sucursal || '—' }}</span>
                </td>
                <td v-if="auditTable.prevMonthDay" class="py-1 px-1 text-center bg-purple-50/40 dark:bg-purple-950/20">
                  <input
                    v-if="editingUsuario === row.usuario && draftRow"
                    v-model.number="draftRow.valPrev"
                    type="number"
                    min="0"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-9 px-0.5 text-center rounded border border-purple-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else>{{ row.valPrev }}</span>
                </td>
                <td v-for="(d, dIdx) in auditTable.monthDays" :key="d.isoDate" class="py-1 px-0.5 text-center" :class="d.dayName === 'Dom' ? 'bg-amber-50/30 dark:bg-amber-950/10' : ''">
                  <input
                    v-if="editingUsuario === row.usuario && draftDaily"
                    v-model.number="draftDaily[dIdx]"
                    type="number"
                    min="0"
                    @click.stop
                    @input="draftVersion++"
                    @keyup.enter="saveEditRow"
                    @keyup.esc="cancelEditRow"
                    class="w-9 px-0.5 text-center rounded border border-amber-400 bg-white dark:bg-zinc-950"
                  />
                  <span v-else :class="row.dailyVisits[dIdx] > 0 ? 'font-bold' : 'text-zinc-300 dark:text-zinc-700'">{{ row.dailyVisits[dIdx] || 0 }}</span>
                </td>
                <td class="py-1 px-1.5 text-center font-bold" :class="getTrafficLightStatus(row.sem1.pct).textClass">{{ (row.sem1.pct * 100).toFixed(0) }}%</td>
                <td class="py-1 px-1.5 text-center font-bold" :class="getTrafficLightStatus(row.sem2.pct).textClass">{{ (row.sem2.pct * 100).toFixed(0) }}%</td>
                <td class="py-1 px-1.5 text-center font-bold" :class="getTrafficLightStatus(row.sem3.pct).textClass">{{ (row.sem3.pct * 100).toFixed(0) }}%</td>
                <td class="py-1 px-1.5 text-center font-bold" :class="getTrafficLightStatus(row.sem4.pct).textClass">{{ (row.sem4.pct * 100).toFixed(0) }}%</td>
                <td class="py-1 px-1.5 text-center font-bold" :class="getTrafficLightStatus(row.sem5.pct).textClass">{{ (row.sem5.pct * 100).toFixed(0) }}%</td>
                <td class="py-1 px-2 text-center font-extrabold" :class="getTrafficLightStatus(row.cumplimientoMensual).textClass">{{ (row.cumplimientoMensual * 100).toFixed(1) }}%</td>
                <td v-if="inlineEdit" class="py-1 px-2 text-center" @click.stop>
                  <div v-if="editingUsuario === row.usuario" class="inline-flex items-center gap-1">
                    <button type="button" @click="saveEditRow" class="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer" title="Guardar fila (Enter)">
                      <Check class="w-3.5 h-3.5" />
                    </button>
                    <button type="button" @click="cancelEditRow" class="p-1 rounded bg-zinc-500 text-white hover:bg-zinc-400 cursor-pointer" title="Cancelar (Esc)">
                      <X class="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div v-else class="inline-flex items-center gap-1">
                    <button type="button" @click="startEditRow(row)" class="p-1 text-amber-500 hover:bg-amber-500/15 rounded cursor-pointer" title="Editar fila">
                      <Edit2 class="w-3.5 h-3.5" />
                    </button>
                    <button type="button" @click="deleteMercaderista(row.usuario)" class="p-1 text-rose-500 hover:bg-rose-500/15 rounded cursor-pointer" title="Eliminar mercaderista">
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <!-- Paginación en cliente -->
        <div class="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 text-xs">
          <div class="flex items-center gap-2 text-zinc-500">
            <span>Filas por página:</span>
            <select v-model.number="pageSize" class="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono">
              <option :value="25">25</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
            </select>
            <span class="font-mono">{{ pageStartIndex }}–{{ pageEndIndex }} de {{ filteredAuditRows.length }}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="currentPage <= 1"
              @click="goToPage(currentPage - 1)"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft class="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>
            <span class="px-2 font-mono font-bold">{{ currentPage }} / {{ totalPages }}</span>
            <button
              type="button"
              :disabled="currentPage >= totalPages"
              @click="goToPage(currentPage + 1)"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Siguiente</span>
              <ChevronRight class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- PESTAÑA 3: TD MERCADERISTAS (Resumen Jerárquico con Semáforos)   -->
    <!-- ================================================================ -->
    <div v-else class="space-y-4">
      <!-- Top Críticos Card -->
      <div v-if="topCriticos.length > 0" class="inspira-card p-4 border-l-4 border-l-rose-500 bg-rose-500/5">
        <div class="flex items-center justify-between mb-2.5">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Top Críticos — Menor Cumplimiento Mensual (Mercaderistas)
          </h4>
          <span class="text-[10px] font-mono text-zinc-500">Clic en cualquier % de la tabla para Drill-Down</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <button
            v-for="c in topCriticos"
            :key="c.gestor + c.zona"
            type="button"
            @click="openDrillDownGestor(c.gestor, c.zona, 'Mensual')"
            class="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-rose-200/70 dark:border-rose-900/60 hover:border-rose-400 text-left cursor-pointer transition-all"
          >
            <div class="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate" :title="c.gestor">{{ c.gestor }}</div>
            <div class="text-[10px] text-zinc-400">{{ c.zona }} • {{ c.count }} merc.</div>
            <div class="text-sm font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">{{ (c.avgCumplimientoMensual * 100).toFixed(1) }}%</div>
          </button>
        </div>
      </div>

      <div class="inspira-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <select v-model="tdZonaFilter" class="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold">
            <option value="Todas">Zona: Todas</option>
            <option v-for="z in ['CENTRO SUR', 'NORTE', 'SANTIAGO', 'SUR']" :key="z" :value="z">{{ z }}</option>
          </select>
          <input v-model="tdGestorFilter" type="text" placeholder="Filtrar por Gestor..." class="px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
          <div class="flex items-center gap-1">
            <button type="button" @click="tdSemaforoFilter = 'todos'" class="px-2 py-1 rounded text-[11px] font-bold cursor-pointer" :class="tdSemaforoFilter === 'todos' ? 'bg-zinc-800 text-white' : 'bg-zinc-100 dark:bg-zinc-800'">Todos</button>
            <button type="button" @click="tdSemaforoFilter = 'optimo'" class="px-2 py-1 rounded text-[11px] font-bold cursor-pointer" :class="tdSemaforoFilter === 'optimo' ? 'bg-emerald-600 text-white' : 'bg-emerald-500/15 text-emerald-600'">≥83%</button>
            <button type="button" @click="tdSemaforoFilter = 'alerta'" class="px-2 py-1 rounded text-[11px] font-bold cursor-pointer" :class="tdSemaforoFilter === 'alerta' ? 'bg-amber-500 text-white' : 'bg-amber-500/15 text-amber-600'">73-82.9%</button>
            <button type="button" @click="tdSemaforoFilter = 'critico'" class="px-2 py-1 rounded text-[11px] font-bold cursor-pointer" :class="tdSemaforoFilter === 'critico' ? 'bg-rose-600 text-white' : 'bg-rose-500/15 text-rose-600'">&lt;73%</button>
          </div>
        </div>
        <span class="text-[11px] font-mono text-zinc-500">
          Regla Excel: 🟢 ≥83% | 🟡 73%–82.9% | 🔴 &lt;73%
        </span>
      </div>

      <div class="inspira-card overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-lg">
        <div class="px-4 py-2.5 bg-purple-950 text-white text-xs font-bold flex items-center justify-between">
          <span>Pestaña Oficial: TD Mer • Cumplimiento Promedio por Zona y Gestor</span>
          <span class="font-mono text-purple-200">{{ tdTable.grandTotal.totalMercaderistas }} mercaderistas / {{ tdTable.grandTotal.totalGestores }} gestores</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-xs border-collapse">
            <thead class="bg-purple-900 text-white text-[11px]">
              <tr>
                <th class="py-2.5 px-3 text-left min-w-[140px]">Zona</th>
                <th class="py-2.5 px-3 text-left min-w-[260px]">Nombre Completo Gestor</th>
                <th class="py-2.5 px-2 text-center">Sem 1</th>
                <th class="py-2.5 px-2 text-center">Sem 2</th>
                <th class="py-2.5 px-2 text-center">Sem 3</th>
                <th class="py-2.5 px-2 text-center">Sem 4</th>
                <th class="py-2.5 px-2 text-center">Sem 5</th>
                <th class="py-2.5 px-3 text-center">Cumpl. Mensual</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono">
              <template v-for="group in tdTable.groups" :key="group.zona">
                <tr @click="toggleZone(group.zona)" class="bg-purple-100/70 dark:bg-purple-950/50 cursor-pointer hover:bg-purple-200/70 dark:hover:bg-purple-900/50 font-bold">
                  <td class="py-2 px-3 font-sans flex items-center gap-1.5 text-purple-900 dark:text-purple-200">
                    <ChevronRight v-if="collapsedZones.has(group.zona)" class="w-3.5 h-3.5" />
                    <ChevronDown v-else class="w-3.5 h-3.5" />
                    <span>{{ group.zona }}</span>
                  </td>
                  <td class="py-2 px-3 font-sans text-[11px] text-zinc-600 dark:text-zinc-300">
                    Total {{ group.zona }} ({{ group.totalMercaderistas }} merc. / {{ group.gestores.length }} gest.)
                  </td>
                  <td v-for="(val, i) in [group.avgSem1Pct, group.avgSem2Pct, group.avgSem3Pct, group.avgSem4Pct, group.avgSem5Pct, group.avgCumplimientoMensual]" :key="i" @click.stop="openDrillDownZone(group.zona, weekLabels[i])" class="py-2 px-2 text-center hover:underline cursor-pointer" title="Clic para ver desglose exacto">
                    <span class="inline-flex items-center gap-1" :class="getTrafficLightStatus(val).textClass">
                      <span class="w-4 h-4 rounded-full text-[9px] inline-flex items-center justify-center" :class="getTrafficLightStatus(val).circleClass">{{ getTrafficLightStatus(val).icon }}</span>
                      <span>{{ (val * 100).toFixed(1) }}%</span>
                    </span>
                  </td>
                </tr>
                <template v-if="!collapsedZones.has(group.zona)">
                  <tr v-for="g in group.gestores" :key="`${group.zona}-${g.gestor}`" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td class="py-1.5 px-3"></td>
                    <td class="py-1.5 px-3 font-sans font-medium text-zinc-900 dark:text-zinc-100">
                      {{ g.gestor }}
                      <span class="ml-1 text-[10px] font-mono text-zinc-400">({{ g.count }})</span>
                    </td>
                    <td v-for="(val, i) in [g.avgSem1Pct, g.avgSem2Pct, g.avgSem3Pct, g.avgSem4Pct, g.avgSem5Pct, g.avgCumplimientoMensual]" :key="i" @click="openDrillDownGestor(g.gestor, group.zona, weekLabels[i])" class="py-1.5 px-2 text-center cursor-pointer hover:underline" :class="i === 5 ? 'font-bold' : ''" title="Clic para ver mercaderistas y salas">
                      <span class="inline-flex items-center gap-1" :class="getTrafficLightStatus(val).textClass">
                        <span class="w-4 h-4 rounded-full text-[9px] inline-flex items-center justify-center" :class="getTrafficLightStatus(val).circleClass">{{ getTrafficLightStatus(val).icon }}</span>
                        <span>{{ (val * 100).toFixed(1) }}%</span>
                      </span>
                    </td>
                  </tr>
                </template>
              </template>
              <tr class="bg-slate-900 text-white font-extrabold text-xs">
                <td class="py-2.5 px-3 font-sans">Total general</td>
                <td class="py-2.5 px-3 font-sans font-normal text-slate-300">{{ tdTable.grandTotal.totalMercaderistas }} mercaderistas / {{ tdTable.grandTotal.totalGestores }} gestores</td>
                <td v-for="(val, i) in [tdTable.grandTotal.avgSem1Pct, tdTable.grandTotal.avgSem2Pct, tdTable.grandTotal.avgSem3Pct, tdTable.grandTotal.avgSem4Pct, tdTable.grandTotal.avgSem5Pct, tdTable.grandTotal.avgCumplimientoMensual]" :key="i" @click="openDrillDownAll(weekLabels[i])" class="py-2.5 px-2 text-center cursor-pointer hover:underline" title="Clic para ver todos los registros">
                  <span class="inline-flex items-center gap-1">
                    <span class="w-4 h-4 rounded-full text-[9px] inline-flex items-center justify-center" :class="getTrafficLightStatus(val).circleClass">{{ getTrafficLightStatus(val).icon }}</span>
                    <span>{{ (val * 100).toFixed(1) }}%</span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal Drill-Down Interactivo -->
    <TeamCoreDrillDownModal
      :show="drillDown.show"
      :title="drillDown.title"
      :period-label="periodLabel"
      :avg-pct="drillDown.avgPct"
      :columns="drillDownColumns"
      :rows="drillDown.rows"
      @close="drillDown.show = false"
    />

    <!-- Modal Supabase Cloud (Guardar / Histórico / Comparar) -->
    <TeamCoreCloudModal
      :show="showCloudModal"
      report-type="mercaderistas"
      :save-payload="cloudSavePayload"
      @close="showCloudModal = false"
      @load-matrix="onLoadMatrixFromCloud"
    />

    <!-- Toast -->
    <transition name="fade">
      <div v-if="toast" class="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700">
        {{ toast }}
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, reactive, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  CheckCircle2,
  Calendar,
  FileSpreadsheet,
  RotateCcw,
  Table as TableIcon,
  BarChart3,
  Layers,
  Search,
  ArrowRight,
  Edit2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Check,
  X,
  Loader2
} from 'lucide-vue-next'
import TeamCoreCloudModal, { type CloudSavePayload } from './TeamCoreCloudModal.vue'
import TeamCoreDrillDownModal, { type DrillDownColumn } from './TeamCoreDrillDownModal.vue'
import {
  normalizePersonKey,
  getTrafficLightStatus,
  type TeamCoreTransformedTable
} from '~/composables/useTeamCoreProcessor'
import { recalculateMatrix } from '~/composables/useTeamCoreMatrixEditor'
import {
  useTeamCoreMercaderistas,
  type MercaderistaAuditRow
} from '~/composables/useTeamCoreMercaderistas'
import {
  MERCADERISTAS_MASTER_CATALOG,
  type MercaderistaMasterItem
} from '~/utils/mercaderistasMaster'

const props = defineProps<{
  transformedData: TeamCoreTransformedTable
  activeTabExternal?: 'data' | 'gestores' | 'td'
}>()

const emit = defineEmits<{
  (e: 'edit-range'): void
  (e: 'reset'): void
  (e: 'tab-change', tab: 'data' | 'gestores' | 'td'): void
}>()

const { calculateMercaderistasAudit, calculateTdMercaderistas, exportFullMercaderistasWorkbook } = useTeamCoreMercaderistas()

const activeTab = ref<'data' | 'gestores' | 'td'>(props.activeTabExternal || 'data')
watch(() => props.activeTabExternal, v => { if (v && v !== activeTab.value) activeTab.value = v })
watch(activeTab, v => emit('tab-change', v))

type MasterWithMeta = MercaderistaMasterItem & { updatedAt?: string }

const cloneWorkingTable = (src: TeamCoreTransformedTable): TeamCoreTransformedTable => ({
  ...src,
  rows: src.rows.map(r => ({ ...r, values: [...r.values] }))
})

const workingData = shallowRef<TeamCoreTransformedTable>(cloneWorkingTable(props.transformedData))
watch(() => props.transformedData, v => { workingData.value = cloneWorkingTable(v) })

const masterCatalog = shallowRef<MasterWithMeta[]>(MERCADERISTAS_MASTER_CATALOG.map(item => ({ ...item })))
const isLoadingMaster = ref(false)

const dataSearch = ref('')
const search = ref('')
const zonaFilter = ref('Todas')
const gestorFilter = ref('Todos')
const inlineEdit = ref(false)
const showAddForm = ref(false)
const currentPage = ref(1)
const pageSize = ref(25)
const isExporting = ref(false)

// Estado de edición bajo demanda (solo una fila activa a la vez)
const editingUsuario = ref<string | null>(null)
const draftRow = shallowRef<{
  zona: string
  subgerente: string
  nombreCompletoGestor: string
  sala: string
  cadena: string
  sucursal: string
  valPrev: number
} | null>(null)
const draftDaily = shallowRef<number[] | null>(null)
const draftVersion = ref(0)

let persistDebounceTimer: ReturnType<typeof setTimeout> | null = null
const pendingWorkers = new Map<string, MasterWithMeta>()

const tdZonaFilter = ref('Todas')
const tdGestorFilter = ref('')
const tdSemaforoFilter = ref<'todos' | 'optimo' | 'alerta' | 'critico'>('todos')
const collapsedZones = ref<Set<string>>(new Set())
const showCloudModal = ref(false)
const cloudSynced = ref(false)
const selectedUsuarios = ref<Set<string>>(new Set())
const weekLabels = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Mensual']
const drillDown = reactive({
  show: false,
  title: '',
  avgPct: 0,
  rows: [] as Array<Record<string, any>>
})
const drillDownColumns: DrillDownColumn[] = [
  { key: 'nombre', label: 'Mercaderista' },
  { key: 'usuario', label: 'Usuario' },
  { key: 'zona', label: 'Zona' },
  { key: 'gestor', label: 'Gestor a Cargo' },
  { key: 'sala', label: 'Sala' },
  { key: 'cadena', label: 'Cadena' },
  { key: 'sucursal', label: 'Sucursal' },
  { key: 'visitas', label: 'Visitas', align: 'center' },
  { key: 'meta', label: 'Meta', align: 'center' },
  { key: 'pct', label: '% Cumpl.', align: 'center', isPct: true }
]

const toast = ref<string | null>(null)
let toastTimer: any = null
const showToast = (msg: string) => {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = null }, 3000)
}

const newItem = reactive({
  nombre: '',
  usuario: '',
  rut: '',
  zona: 'CENTRO SUR',
  subgerente: '',
  nombreCompletoGestor: ''
})

const flushPendingUpserts = async () => {
  if (pendingWorkers.size === 0) return
  const batch = Array.from(pendingWorkers.values())
  pendingWorkers.clear()
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('teamcore_mercaderistas_master_v1', JSON.stringify(masterCatalog.value))
  }
  try {
    if (batch.length === 1) {
      const res: any = await $fetch('/api/teamcore/mercaderistas-master', { method: 'POST', body: { worker: batch[0] } })
      cloudSynced.value = !!res?.syncedSupabase
    } else {
      const res: any = await $fetch('/api/teamcore/mercaderistas-master', { method: 'POST', body: { workers: masterCatalog.value } })
      cloudSynced.value = !!res?.syncedSupabase
    }
  } catch {
    cloudSynced.value = false
  }
}

const scheduleSingleRowPersist = (worker: MasterWithMeta) => {
  pendingWorkers.set(worker.usuario, worker)
  if (persistDebounceTimer) clearTimeout(persistDebounceTimer)
  persistDebounceTimer = setTimeout(() => {
    persistDebounceTimer = null
    flushPendingUpserts()
  }, 400)
}

onBeforeUnmount(() => {
  if (persistDebounceTimer) {
    clearTimeout(persistDebounceTimer)
    persistDebounceTimer = null
    flushPendingUpserts()
  }
})

const persistMaster = async (workers: MasterWithMeta[]) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('teamcore_mercaderistas_master_v1', JSON.stringify(workers))
  }
  try {
    const res: any = await $fetch('/api/teamcore/mercaderistas-master', { method: 'POST', body: { workers } })
    cloudSynced.value = !!res?.syncedSupabase
  } catch {
    cloudSynced.value = false
  }
}

const syncCatalogToSupabase = async () => {
  await persistMaster(masterCatalog.value)
  showToast(cloudSynced.value ? `☁️ ${masterCatalog.value.length} mercaderistas sincronizados con Supabase` : '⚠️ Guardado en SQLite local (revisa conexión Supabase)')
}

onMounted(async () => {
  isLoadingMaster.value = true
  try {
    const res: any = await $fetch('/api/teamcore/mercaderistas-master')
    if (res?.workers && Array.isArray(res.workers) && res.workers.length > 0) {
      masterCatalog.value = res.workers
      cloudSynced.value = res.source === 'supabase'
    }
  } catch {
    const cached = typeof window !== 'undefined' ? window.localStorage.getItem('teamcore_mercaderistas_master_v1') : null
    if (cached) {
      try { masterCatalog.value = JSON.parse(cached) } catch {}
    }
  } finally {
    isLoadingMaster.value = false
  }
})

const auditTable = computed(() => calculateMercaderistasAudit(workingData.value, masterCatalog.value))
const tdTable = computed(() => calculateTdMercaderistas(auditTable.value.rows, tdZonaFilter.value, tdGestorFilter.value, tdSemaforoFilter.value))

const periodLabel = computed(() => {
  const days = auditTable.value.monthDays
  if (!days || days.length === 0) return 'Período activo'
  const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
  const p = days[0].isoDate.split('-').map(Number)
  return `${months[(p[1] || 1) - 1]} ${p[0]}`
})

const filteredDataRows = computed(() => {
  if (!dataSearch.value.trim()) return workingData.value.rows
  const q = normalizePersonKey(dataSearch.value)
  return workingData.value.rows.filter(r => normalizePersonKey(r.nombre).includes(q))
})

const filteredAuditRows = computed(() => {
  let list = auditTable.value.rows
  if (zonaFilter.value !== 'Todas') list = list.filter(r => r.zona === zonaFilter.value)
  if (gestorFilter.value !== 'Todos') list = list.filter(r => r.nombreCompletoGestor === gestorFilter.value)
  if (search.value.trim()) {
    const q = normalizePersonKey(search.value)
    list = list.filter(r =>
      normalizePersonKey(r.nombre).includes(q) ||
      normalizePersonKey(r.usuario).includes(q) ||
      normalizePersonKey(r.nombreCompletoGestor).includes(q) ||
      normalizePersonKey(r.rut).includes(q)
    )
  }
  return list
})

watch([search, zonaFilter, gestorFilter, pageSize], () => {
  currentPage.value = 1
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredAuditRows.value.length / pageSize.value)))

const paginatedAuditRows = computed(() => {
  const safePage = Math.min(currentPage.value, totalPages.value)
  const start = (safePage - 1) * pageSize.value
  return filteredAuditRows.value.slice(start, start + pageSize.value)
})

const pageStartIndex = computed(() => {
  if (filteredAuditRows.value.length === 0) return 0
  return (Math.min(currentPage.value, totalPages.value) - 1) * pageSize.value + 1
})

const pageEndIndex = computed(() => {
  return Math.min(filteredAuditRows.value.length, Math.min(currentPage.value, totalPages.value) * pageSize.value)
})

const goToPage = (page: number) => {
  currentPage.value = Math.min(totalPages.value, Math.max(1, page))
}

// Índices O(1) por usuario normalizado
const masterIndexMap = computed(() => {
  const map = new Map<string, number>()
  const list = masterCatalog.value
  for (let i = 0; i < list.length; i++) {
    map.set(list[i].usuario, i)
  }
  return map
})

const workingDataRowMap = computed(() => {
  const map = new Map<string, number>()
  const rows = workingData.value.rows
  for (let i = 0; i < rows.length; i++) {
    const k = normalizePersonKey(rows[i].nombre)
    if (k) map.set(k, i)
  }
  return map
})

const toggleInlineEdit = () => {
  if (inlineEdit.value && editingUsuario.value) {
    cancelEditRow()
  }
  inlineEdit.value = !inlineEdit.value
}

const startEditRow = (row: MercaderistaAuditRow) => {
  if (editingUsuario.value && editingUsuario.value !== row.usuario) {
    saveEditRow()
  }
  editingUsuario.value = row.usuario
  draftRow.value = {
    zona: row.zona,
    subgerente: row.subgerente,
    nombreCompletoGestor: row.nombreCompletoGestor,
    sala: row.sala,
    cadena: row.cadena,
    sucursal: row.sucursal,
    valPrev: row.valPrev
  }
  draftDaily.value = [...row.dailyVisits]
  draftVersion.value++
}

const cancelEditRow = () => {
  editingUsuario.value = null
  draftRow.value = null
  draftDaily.value = null
  draftVersion.value++
}

const saveEditRow = () => {
  const usuario = editingUsuario.value
  const draft = draftRow.value
  const daily = draftDaily.value
  if (!usuario || !draft) return

  const idx = masterIndexMap.value.get(usuario)
  let updatedWorker: MasterWithMeta | null = null
  let masterChanged = false

  if (idx !== undefined) {
    const current = masterCatalog.value[idx]
    const nextWorker: MasterWithMeta = {
      ...current,
      zona: draft.zona.trim().toUpperCase(),
      subgerente: draft.subgerente.trim().toUpperCase(),
      nombreCompletoGestor: draft.nombreCompletoGestor.trim().toUpperCase(),
      sala: draft.sala.trim(),
      cadena: draft.cadena.trim(),
      sucursal: draft.sucursal.trim(),
      valPrev: Math.max(0, Number(draft.valPrev) || 0),
      updatedAt: new Date().toISOString()
    }
    masterChanged =
      nextWorker.zona !== current.zona ||
      nextWorker.subgerente !== current.subgerente ||
      nextWorker.nombreCompletoGestor !== current.nombreCompletoGestor ||
      nextWorker.sala !== current.sala ||
      nextWorker.cadena !== current.cadena ||
      nextWorker.sucursal !== current.sucursal ||
      nextWorker.valPrev !== current.valPrev

    if (masterChanged) {
      const nextList = [...masterCatalog.value]
      nextList[idx] = nextWorker
      masterCatalog.value = nextList
      updatedWorker = nextWorker
    }
  }

  // Actualizar visitas diarias en workingData usando Map O(1)
  if (daily) {
    const keys = [
      normalizePersonKey(usuario),
      normalizePersonKey(updatedWorker?.nombre || masterCatalog.value[idx ?? -1]?.nombre || '')
    ].filter(Boolean)
    let rowIdx: number | undefined
    for (const k of keys) {
      rowIdx = workingDataRowMap.value.get(k)
      if (rowIdx !== undefined) break
    }
    const cleanDaily = daily.map(v => Math.max(0, Number(v) || 0))
    const currentRows = workingData.value.rows
    const existingVisits = rowIdx !== undefined ? currentRows[rowIdx].values : null
    const dailyChanged = !existingVisits || cleanDaily.some((v, i) => v !== (Number(existingVisits[i]) || 0))

    if (dailyChanged) {
      const nextRows = [...currentRows]
      if (rowIdx !== undefined) {
        nextRows[rowIdx] = { ...nextRows[rowIdx], values: cleanDaily }
      } else {
        nextRows.push({ nombre: usuario, values: cleanDaily, total: 0 })
      }
      const nextTable = { ...workingData.value, rows: nextRows }
      recalculateMatrix(nextTable)
      workingData.value = nextTable
    }
  }

  editingUsuario.value = null
  draftRow.value = null
  draftDaily.value = null
  draftVersion.value++

  if (updatedWorker) {
    scheduleSingleRowPersist(updatedWorker)
    showToast(`✓ Fila "${usuario}" guardada (sincronización diferida)`)
  } else {
    showToast(`✓ Visitas de "${usuario}" actualizadas`)
  }
}

const allVisibleSelected = computed(() => {
  const vis = paginatedAuditRows.value
  return vis.length > 0 && vis.every(r => selectedUsuarios.value.has(r.usuario))
})

const toggleSelectOne = (u: string) => {
  const next = new Set(selectedUsuarios.value)
  if (next.has(u)) next.delete(u)
  else next.add(u)
  selectedUsuarios.value = next
}

const toggleSelectAllVisible = () => {
  const vis = paginatedAuditRows.value
  const next = new Set(selectedUsuarios.value)
  if (allVisibleSelected.value) vis.forEach(r => next.delete(r.usuario))
  else vis.forEach(r => next.add(r.usuario))
  selectedUsuarios.value = next
}

const deleteSelectedMercaderistas = async () => {
  const count = selectedUsuarios.value.size
  if (count === 0) return
  if (!confirm(`¿Eliminar ${count} mercaderista(s) seleccionados? Se sincronizará con Supabase.`)) return
  masterCatalog.value = masterCatalog.value.filter(m => !selectedUsuarios.value.has(m.usuario))
  selectedUsuarios.value = new Set()
  await persistMaster(masterCatalog.value)
  showToast(`🗑️ ${count} mercaderista(s) eliminados`)
}

const topCriticos = computed(() => {
  const allGestores = tdTable.value.groups.flatMap(g => g.gestores)
  return [...allGestores].sort((a, b) => a.avgCumplimientoMensual - b.avgCumplimientoMensual).slice(0, 5)
})

const mapDrillRows = (list: MercaderistaAuditRow[], weekLabel: string) => {
  const key = weekLabel === 'Sem 1' ? 'sem1' : weekLabel === 'Sem 2' ? 'sem2' : weekLabel === 'Sem 3' ? 'sem3' : weekLabel === 'Sem 4' ? 'sem4' : weekLabel === 'Sem 5' ? 'sem5' : null
  const mapped = list.map(r => {
    const visitas = key ? r[key].real : r.totalReal
    const meta = key ? r[key].cob : r.totalCob
    const pct = key ? r[key].pct : r.cumplimientoMensual
    return {
      nombre: r.nombre,
      usuario: r.usuario,
      zona: r.zona,
      gestor: r.nombreCompletoGestor,
      sala: r.sala || '—',
      cadena: r.cadena || '—',
      sucursal: r.sucursal || '—',
      visitas,
      meta,
      pct
    }
  })
  const avgPct = mapped.length > 0 ? mapped.reduce((a, x) => a + x.pct, 0) / mapped.length : 0
  return { mapped: mapped.sort((a, b) => a.pct - b.pct), avgPct }
}

const openDrillDownGestor = (gestor: string, zona: string, weekLabel: string) => {
  const list = auditTable.value.rows.filter(r => r.nombreCompletoGestor === gestor && r.zona === zona)
  const { mapped, avgPct } = mapDrillRows(list, weekLabel)
  drillDown.title = `${gestor} (${zona}) — ${weekLabel}`
  drillDown.avgPct = avgPct
  drillDown.rows = mapped
  drillDown.show = true
}

const openDrillDownZone = (zona: string, weekLabel: string) => {
  const list = auditTable.value.rows.filter(r => r.zona === zona)
  const { mapped, avgPct } = mapDrillRows(list, weekLabel)
  drillDown.title = `Total Zona ${zona} — ${weekLabel}`
  drillDown.avgPct = avgPct
  drillDown.rows = mapped
  drillDown.show = true
}

const openDrillDownAll = (weekLabel: string) => {
  const { mapped, avgPct } = mapDrillRows(auditTable.value.rows, weekLabel)
  drillDown.title = `Total General Mercaderistas — ${weekLabel}`
  drillDown.avgPct = avgPct
  drillDown.rows = mapped
  drillDown.show = true
}

const addMercaderista = async () => {
  if (!newItem.usuario.trim() || !newItem.nombre.trim()) {
    showToast('⚠️ Ingresa al menos Nombre y Usuario TeamCore')
    return
  }
  const u = newItem.usuario.trim()
  if (masterCatalog.value.some(m => m.usuario.toLowerCase() === u.toLowerCase())) {
    showToast(`⚠️ El usuario "${u}" ya existe`)
    return
  }
  masterCatalog.value = [
    ...masterCatalog.value,
    {
      usuario: u,
      zona: newItem.zona,
      subgerente: (newItem.subgerente || 'SIN ASIGNAR').trim().toUpperCase(),
      sucursal: '',
      cadena: '',
      userJefeGestor: '',
      nombreCompletoGestor: (newItem.nombreCompletoGestor || 'SIN GESTOR').trim().toUpperCase(),
      idTruck: '',
      sala: '',
      nombre: newItem.nombre.trim(),
      rut: newItem.rut.trim(),
      cargo: 'MERCADERISTA',
      valPrev: 0,
      active: true
    }
  ]
  await persistMaster(masterCatalog.value)
  newItem.nombre = ''
  newItem.usuario = ''
  newItem.rut = ''
  showAddForm.value = false
  showToast(`✅ Mercaderista "${u}" agregado y guardado`)
}

const deleteMercaderista = async (usuario: string) => {
  if (!confirm(`¿Eliminar al mercaderista "${usuario}"?`)) return
  if (editingUsuario.value === usuario) cancelEditRow()
  masterCatalog.value = masterCatalog.value.filter(m => m.usuario !== usuario)
  await persistMaster(masterCatalog.value)
  showToast(`🗑️ Mercaderista "${usuario}" eliminado`)
}

const toggleZone = (z: string) => {
  if (collapsedZones.value.has(z)) collapsedZones.value.delete(z)
  else collapsedZones.value.add(z)
}

const handleExportWorkbook = async () => {
  isExporting.value = true
  try {
    await exportFullMercaderistasWorkbook(workingData.value, auditTable.value, tdTable.value)
    showToast('✓ Excel de Mercaderistas exportado (3 pestañas)')
  } finally {
    isExporting.value = false
  }
}

const cloudSavePayload = computed<CloudSavePayload>(() => {
  const dates = workingData.value.datesRaw || []
  const periodStart = dates[0] || new Date().toISOString().slice(0, 10)
  const periodEnd = dates[dates.length - 1] || periodStart
  return {
    titleDefault: `Mercaderistas ${periodLabel.value} (${periodStart.slice(8, 10)}-${periodEnd.slice(8, 10)})`,
    periodLabelDefault: periodLabel.value,
    periodStart,
    periodEnd,
    summary: {
      totalWorkers: auditTable.value.totalMercaderistas,
      totalVisitas: auditTable.value.totalRealizadas,
      avgSem1: auditTable.value.avgSem1Pct,
      avgSem2: auditTable.value.avgSem2Pct,
      avgSem3: auditTable.value.avgSem3Pct,
      avgSem4: auditTable.value.avgSem4Pct,
      avgSem5: auditTable.value.avgSem5Pct,
      avgMensual: auditTable.value.avgCumplimientoMensual
    },
    rawMatrixJson: workingData.value,
    rows: auditTable.value.rows.map(r => {
      const daily: Record<string, number> = {}
      auditTable.value.monthDays.forEach((d, i) => { daily[d.isoDate] = r.dailyVisits[i] || 0 })
      return {
        usuario: r.usuario,
        nombre: r.nombre,
        zona: r.zona,
        subgerente: r.subgerente,
        gestorACargo: r.nombreCompletoGestor,
        cargo: r.cargo,
        sem1Cob: r.sem1.cob, sem1Real: r.sem1.real, sem1Pct: r.sem1.pct,
        sem2Cob: r.sem2.cob, sem2Real: r.sem2.real, sem2Pct: r.sem2.pct,
        sem3Cob: r.sem3.cob, sem3Real: r.sem3.real, sem3Pct: r.sem3.pct,
        sem4Cob: r.sem4.cob, sem4Real: r.sem4.real, sem4Pct: r.sem4.pct,
        sem5Cob: r.sem5.cob, sem5Real: r.sem5.real, sem5Pct: r.sem5.pct,
        totalCob: r.totalCob, totalReal: r.totalReal,
        cumplimientoMensual: r.cumplimientoMensual,
        dailyVisits: daily
      }
    })
  }
})

const onLoadMatrixFromCloud = (matrix: TeamCoreTransformedTable, title: string) => {
  workingData.value = JSON.parse(JSON.stringify(matrix))
  showToast(`☁️ Reporte "${title}" recargado desde Supabase`)
}
</script>
