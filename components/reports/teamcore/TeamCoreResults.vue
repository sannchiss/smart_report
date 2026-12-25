<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Barra Superior de Control y Acciones -->
    <div class="inspira-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-emerald-500/10 via-blue-500/5 to-transparent border-emerald-500/20">
      <div>
        <div class="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
          <CheckCircle2 class="w-4 h-4 text-emerald-500" />
          <span>Etapa Final • Motor TeamCore Inteligente</span>
        </div>
        <h3 class="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <span>Consolidado de Cumplimiento de Visitas</span>
          <span class="px-2 py-0.5 text-xs font-mono font-bold rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            {{ workingData.reportType === 'gestores' ? 'Gestores Supervisores' : 'Mercaderistas' }}
          </span>
        </h3>
        <p class="text-xs text-zinc-500 mt-0.5">
          Estructura estandarizada compatible con <span class="font-mono text-zinc-700 dark:text-zinc-300 font-semibold">Team Core del 01 al 30 de sept.xlsx</span>.
          Rango activo: <strong class="text-zinc-800 dark:text-zinc-200">{{ workingData.datesFormatted[0] }}</strong> al <strong class="text-zinc-800 dark:text-zinc-200">{{ workingData.datesFormatted[workingData.datesFormatted.length - 1] }}</strong> ({{ workingData.datesFormatted.length }} días).
        </p>
      </div>

      <!-- Botones de Acción de Exportación y Reconfiguración -->
      <div class="flex items-center flex-wrap gap-2.5">
        <!-- Modificar Fechas -->
        <button
          type="button"
          @click="emit('edit-range')"
          class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
          title="Modificar el rango de días seleccionados"
        >
          <Calendar class="w-3.5 h-3.5 text-blue-500" />
          <span>Ajustar Rango</span>
        </button>

        <!-- Copiar Portapapeles (TSV) -->
        <button
          type="button"
          @click="handleCopy"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer shadow-sm active:scale-95"
          :class="[
            copied
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
              : 'bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200'
          ]"
          title="Copiar tabla actual para pegar directo en Excel (Ctrl + V)"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-500" />
          <Copy v-else class="w-3.5 h-3.5 text-zinc-500" />
          <span>{{ copied ? '¡Copiado para Excel!' : 'Copiar Tabla' }}</span>
        </button>

        <!-- Supabase Cloud (Guardar / Histórico / Comparar) -->
        <button
          type="button"
          @click="showCloudModal = true"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-700 rounded-xl transition-all cursor-pointer shadow-sm active:scale-95"
          title="Guardar reporte actual en Supabase, rescatar históricos o comparar fechas"
        >
          <Database class="w-3.5 h-3.5" />
          <span>Supabase Cloud</span>
        </button>

        <!-- Descargar Libro Completo (4 Pestañas Oficiales incl. Críticos) -->
        <button
          type="button"
          :disabled="isExporting"
          @click="handleExportWorkbook"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:from-emerald-700 active:to-teal-700 rounded-xl transition-all shadow-md hover:shadow-glow-sm cursor-pointer disabled:opacity-50"
          title="Descargar libro Excel completo con 4 pestañas: Data Gestores, Gestores con fórmulas, TD Gestor y Críticos y Dotación"
        >
          <FileSpreadsheet v-if="!isExporting" class="w-4 h-4 text-emerald-200" />
          <Loader2 v-else class="w-4 h-4 animate-spin" />
          <span>{{ isExporting ? 'Generando Libro...' : 'Descargar 4 Pestañas (.xlsx)' }}</span>
        </button>

        <!-- Cargar nuevo archivo -->
        <button
          type="button"
          @click="emit('reset')"
          class="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer"
          title="Subir otro archivo"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>Nuevo</span>
        </button>
      </div>
    </div>

    <!-- Barra de Selección de Pestañas / Módulos de Información -->
    <div class="inspira-card p-1.5 bg-zinc-100/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 flex-wrap">
        <!-- Pestaña 1: Matriz Limpia (Data Gestores) -->
        <button
          type="button"
          @click="activeTab = 'data'"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
          :class="[
            activeTab === 'data'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm border border-zinc-200 dark:border-zinc-700'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
          ]"
        >
          <TableIcon class="w-4 h-4" :class="activeTab === 'data' ? 'text-emerald-500' : 'text-zinc-400'" />
          <span>1. Matriz Limpia (Data Gestores)</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
            {{ workingData.rows.length }} colab.
          </span>
        </button>

        <!-- Pestaña 2: Auditoría Semanal & Metas (Gestores) -->
        <button
          type="button"
          @click="activeTab = 'gestores'"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative"
          :class="[
            activeTab === 'gestores'
              ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-sm border border-zinc-200 dark:border-zinc-700'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
          ]"
        >
          <BarChart3 class="w-4 h-4" :class="activeTab === 'gestores' ? 'text-blue-500' : 'text-zinc-400'" />
          <span>2. Pestaña Gestores (Auditoría y Bonos)</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold">
            {{ masterCatalog.length }} Gestores
          </span>
          <span v-if="hasCustomConfig" class="w-2 h-2 rounded-full bg-amber-500" title="Configuración personalizada activa" />
        </button>

        <!-- Pestaña 3: Tabla Dinámica por Zona (TD Gestor) -->
        <button
          type="button"
          @click="activeTab = 'td'"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
          :class="[
            activeTab === 'td'
              ? 'bg-white dark:bg-zinc-800 text-emerald-700 dark:text-emerald-400 shadow-sm border border-emerald-500/30 ring-2 ring-emerald-500/20'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50'
          ]"
        >
          <Layers class="w-4 h-4" :class="activeTab === 'td' ? 'text-emerald-600' : 'text-zinc-400'" />
          <span>3. TD Gestor (Tabla Dinámica)</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Semáforos
          </span>
        </button>
      </div>

      <!-- Acciones de Descarga Específicas de la Pestaña Activa -->
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          @click="handleExportCurrentTab"
          :disabled="isExporting"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-200/80 hover:bg-zinc-300/80 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-all cursor-pointer"
          title="Descargar solo los datos de esta pestaña en Excel"
        >
          <Download class="w-3.5 h-3.5 text-zinc-500" />
          <span>Descargar Esta Pestaña (.xlsx)</span>
        </button>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- CONTENIDO 1: MATRIZ LIMPIA (Data Gestores)                               -->
    <!-- ========================================================================= -->
    <div v-if="activeTab === 'data'" class="space-y-6">
      <!-- KPIs de Visitas Realizadas -->
      <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <!-- 1. Total Visitas -->
        <div class="inspira-card p-4 border-l-4 border-l-emerald-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Total Visitas</span>
            <Target class="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {{ workingData.grandTotal.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-zinc-500">En período seleccionado</span>
        </div>

        <!-- 2. Colaboradores -->
        <div class="inspira-card p-4 border-l-4 border-l-blue-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Colaboradores</span>
            <Users class="w-3.5 h-3.5 text-blue-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
            {{ workingData.rows.length }}
          </p>
          <span class="text-[11px] text-zinc-500">{{ workingData.reportType === 'gestores' ? 'Gestores / Sup.' : 'Mercaderistas' }}</span>
        </div>

        <!-- 3. Promedio Diario -->
        <div class="inspira-card p-4 border-l-4 border-l-indigo-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Promedio Diario</span>
            <Activity class="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400 mt-1">
            {{ workingData.averageDaily.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-zinc-500">Visitas promedio / día</span>
        </div>

        <!-- 4. Gestor Líder -->
        <div class="inspira-card p-4 border-l-4 border-l-amber-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Líder en Visitas</span>
            <Trophy class="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p class="text-lg font-bold font-mono text-amber-600 dark:text-amber-400 mt-1 truncate" :title="workingData.topPerformer?.nombre || ''">
            {{ workingData.topPerformer?.nombre || '—' }}
          </p>
          <span class="text-[11px] text-zinc-500">
            <strong>{{ workingData.topPerformer?.total.toLocaleString('es-CL') || 0 }}</strong> visitas acumuladas
          </span>
        </div>

        <!-- 5. Día Récord -->
        <div class="inspira-card p-4 border-l-4 border-l-rose-500 col-span-2 sm:col-span-2 lg:col-span-1">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Día Pico</span>
            <Flame class="w-3.5 h-3.5 text-rose-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
            {{ workingData.topDay?.formattedDate || '—' }}
          </p>
          <span class="text-[11px] text-zinc-500">
            <strong>{{ workingData.topDay?.total.toLocaleString('es-CL') || 0 }}</strong> visitas ese día
          </span>
        </div>
      </div>

      <!-- Barra de Herramientas de Edición y Manipulación de Matriz -->
      <div class="inspira-card p-3.5 flex flex-wrap items-center justify-between gap-3 bg-zinc-50/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800">
        <!-- Buscador de Colaboradores -->
        <div class="relative flex-1 min-w-[240px] max-w-sm">
          <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar colaborador por nombre..."
            class="w-full pl-9 pr-8 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all font-sans"
          />
          <button
            v-if="searchQuery"
            @click="searchQuery = ''"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Acciones Dinámicas: Agregar Columna, Pegar desde Excel y Restaurar -->
        <div class="flex items-center flex-wrap gap-2">
          <!-- Botón Agregar Columna de Fecha -->
          <button
            type="button"
            @click="openAddColumnModal"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 rounded-xl shadow-sm transition-all cursor-pointer"
            title="Agregar una o varias columnas de días de forma manual"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>Agregar Columna</span>
          </button>

          <!-- Botón Pegar desde Excel -->
          <button
            type="button"
            @click="openPasteModal()"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-xl shadow-sm transition-all cursor-pointer active:scale-95"
            title="Pegar una columna completa copiada de Excel"
          >
            <ClipboardPaste class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Pegar desde Excel</span>
          </button>

          <!-- Botón Restaurar Datos Originales -->
          <button
            v-if="isModified"
            type="button"
            @click="handleRestoreOriginal"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 rounded-xl shadow-sm transition-all cursor-pointer active:scale-95"
            title="Revertir cambios y restaurar el estado original del archivo"
          >
            <Undo2 class="w-3.5 h-3.5" />
            <span>Restaurar Original</span>
          </button>

          <!-- Indicador de Estado de Columnas -->
          <div class="flex items-center gap-1.5 pl-2 border-l border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 font-mono">
            <span>{{ workingData.datesFormatted.length }} días</span>
            <span
              v-if="manualColumns.size > 0"
              class="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold"
            >
              {{ manualColumns.size }} manual(es)
            </span>
            <span class="text-zinc-400">
              ({{ filteredDataRows.length }}/{{ workingData.rows.length }} colab.)
            </span>
          </div>
        </div>
      </div>

      <!-- Tabla Resultante Estilo Excel (Capture 5 / Data Gestores) con Edición y Pegado -->
      <div class="inspira-card overflow-hidden shadow-lg border border-zinc-200 dark:border-zinc-800">
        <div class="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold flex items-center justify-between flex-wrap gap-2">
          <div class="flex items-center gap-2">
            <TableIcon class="w-4 h-4 text-emerald-400" />
            <span>Matriz de Visitas Realizadas por Día (Esquema Limpio)</span>
            <span v-if="isModified" class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Modificada • Recalculada en vivo
            </span>
          </div>
          <div class="flex items-center gap-3 text-[11px] text-slate-300 font-mono">
            <span>Haz clic para seleccionar • Doble clic para editar celda • Ctrl+V para pegar</span>
          </div>
        </div>

        <div
          class="overflow-x-auto max-h-[600px] relative scrollbar-thin outline-none"
          tabindex="0"
          @paste="handleTableKeyPaste"
        >
          <table class="w-full text-xs border-collapse">
            <thead class="sticky top-0 z-20 shadow-md">
              <tr class="bg-slate-800 text-white font-bold text-[11px]">
                <th class="py-2.5 px-3 text-left sticky left-0 z-30 bg-slate-800 border-r border-slate-700 min-w-[240px]">
                  Days
                </th>
                <th
                  v-for="(d, dIdx) in workingData.datesFormatted"
                  :key="`h1-${dIdx}-${d}`"
                  class="py-2 px-2.5 text-center font-mono border-r border-slate-700 whitespace-nowrap min-w-[100px] relative group"
                >
                  <div class="flex items-center justify-center gap-1">
                    <span :class="manualColumns.has(d) ? 'text-amber-300 font-bold' : ''">{{ d }}</span>
                    <span
                      v-if="manualColumns.has(d)"
                      class="px-1 py-0.2 rounded text-[9px] bg-amber-400/20 text-amber-300 border border-amber-400/30"
                      title="Columna editada o agregada manualmente"
                    >
                      ★
                    </span>
                  </div>

                  <!-- Menú de Acciones Rápidas en Hover del Encabezado -->
                  <div class="absolute right-1 top-1 hidden group-hover:flex items-center gap-0.5 bg-slate-900/95 rounded px-1 py-0.5 shadow-md border border-slate-700">
                    <button
                      type="button"
                      @click.stop="openPasteModal(dIdx)"
                      class="p-0.5 text-blue-300 hover:text-white transition-colors"
                      title="Pegar datos de Excel en esta columna"
                    >
                      <ClipboardPaste class="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      @click.stop="handleStartRenameColumn(dIdx)"
                      class="p-0.5 text-zinc-300 hover:text-white transition-colors"
                      title="Renombrar etiqueta de fecha"
                    >
                      <Edit2 class="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      @click.stop="handleRemoveColumn(dIdx)"
                      class="p-0.5 text-rose-400 hover:text-rose-200 transition-colors"
                      title="Eliminar esta columna"
                    >
                      <Trash2 class="w-3 h-3" />
                    </button>
                  </div>
                </th>
                <th class="py-2 px-3 text-center font-mono border-l border-slate-700 bg-slate-900 min-w-[95px]">
                  Total
                </th>
              </tr>

              <tr class="bg-slate-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold text-[10px] border-b border-zinc-300 dark:border-zinc-700">
                <th class="py-2 px-3 text-left sticky left-0 z-30 bg-slate-100 dark:bg-zinc-800 border-r border-zinc-300 dark:border-zinc-700 uppercase tracking-wider">
                  {{ workingData.reportType === 'mercaderistas' ? 'User Responsable' : 'Nombre Usuario Responsable' }}
                </th>
                <th
                  v-for="(d, dIdx) in workingData.datesFormatted"
                  :key="`h2-${dIdx}-${d}`"
                  class="py-2 px-2.5 text-center border-r border-zinc-200 dark:border-zinc-700 text-emerald-700 dark:text-emerald-400 font-semibold"
                >
                  Realizadas
                </th>
                <th class="py-2 px-3 text-center border-l border-zinc-300 dark:border-zinc-700 bg-slate-200 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
                  Acumulado
                </th>
              </tr>
            </thead>

            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
              <tr
                v-for="(row, rIdx) in filteredDataRows"
                :key="rIdx"
                class="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                :class="rIdx % 2 === 1 ? 'bg-zinc-50/50 dark:bg-zinc-900/30' : 'bg-white dark:bg-zinc-900'"
              >
                <td class="py-2 px-3 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap sticky left-0 z-10 border-r border-zinc-200 dark:border-zinc-800 bg-inherit shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                  {{ row.nombre }}
                </td>
                <td
                  v-for="(val, vIdx) in row.values"
                  :key="`cell-${rIdx}-${vIdx}`"
                  @click="handleCellClick(rIdx, vIdx)"
                  @dblclick="startEditCell(rIdx, vIdx, val)"
                  class="py-1 px-2 text-center border-r border-zinc-200/40 dark:border-zinc-800/40 whitespace-nowrap cursor-cell transition-all relative select-none"
                  :class="[
                    selectedCell?.r === rIdx && selectedCell?.c === vIdx
                      ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/40 z-10'
                      : '',
                    val > 0 ? 'text-zinc-900 dark:text-zinc-100 font-semibold' : 'text-zinc-300 dark:text-zinc-700'
                  ]"
                  title="Doble clic para editar • Clic para seleccionar • Ctrl+V para pegar"
                >
                  <!-- Modo Edición Activo de Celda -->
                  <input
                    v-if="editingCell?.rowIndex === rIdx && editingCell?.colIndex === vIdx"
                    ref="inlineInputRef"
                    v-model.number="editingCell.tempValue"
                    type="number"
                    min="0"
                    class="w-14 text-center py-0.5 px-1 bg-white dark:bg-zinc-900 border border-blue-500 rounded font-bold font-mono text-xs focus:outline-none shadow-sm"
                    @blur="commitCellEdit"
                    @keydown="handleCellKeyDown($event, rIdx, vIdx)"
                  />
                  <!-- Modo Visual Normal -->
                  <span v-else class="block py-1">
                    {{ val }}
                  </span>
                </td>
                <td class="py-2 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400 border-l border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/60">
                  {{ row.total.toLocaleString('es-CL') }}
                </td>
              </tr>

              <tr v-if="filteredDataRows.length === 0">
                <td :colspan="workingData.datesFormatted.length + 2" class="py-12 text-center text-zinc-400 text-xs font-sans">
                  No se encontraron colaboradores que coincidan con "{{ searchQuery }}"
                </td>
              </tr>
            </tbody>

            <tfoot class="sticky bottom-0 z-20 shadow-inner">
              <tr class="bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-extrabold font-mono text-[11px] border-t-2 border-zinc-400 dark:border-zinc-600">
                <td class="py-2.5 px-3 text-left sticky left-0 z-30 bg-zinc-200 dark:bg-zinc-800 border-r border-zinc-300 dark:border-zinc-700 uppercase tracking-wide">
                  TOTAL VISITAS REALIZADAS
                </td>
                <td
                  v-for="(sumVal, sIdx) in workingData.dailyTotals"
                  :key="`tot-${sIdx}`"
                  class="py-2.5 px-2.5 text-center border-r border-zinc-300 dark:border-zinc-700 text-emerald-700 dark:text-emerald-400 font-bold whitespace-nowrap"
                >
                  {{ sumVal.toLocaleString('es-CL') }}
                </td>
                <td class="py-2.5 px-3 text-center bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-l border-zinc-300 dark:border-zinc-700 text-xs">
                  {{ workingData.grandTotal.toLocaleString('es-CL') }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- Banner de Acciones Inferior: Generar TD Gestor y Previsualizar Gestores -->
      <div class="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-500/30 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-indigo-600 flex items-center justify-center text-white shadow-md shrink-0">
            <Layers class="w-5 h-5" />
          </div>
          <div>
            <h4 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Continuar hacia Reportes Consolidados</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                {{ masterCatalog.length }} Gestores Sincronizados
              </span>
            </h4>
            <p class="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Genera la Tabla Dinámica por Zona con semáforos de cumplimiento oficial y audita la pestaña completa de Gestores.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            @click="activeTab = 'gestores'; showToast('Previsualizando pestaña oficial Gestores')"
            class="flex-1 md:flex-none px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <FileSpreadsheet class="w-4 h-4 text-blue-500" />
            <span>Previsualizar Tab Gestores</span>
          </button>
          <button
            type="button"
            @click="activeTab = 'td'; showToast('Tabla Dinámica TD Gestor generada exitosamente con semáforos')"
            class="flex-1 md:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg transform active:scale-95 cursor-pointer ring-2 ring-emerald-400/40"
          >
            <Layers class="w-4 h-4" />
            <span>Generar TD Gestor</span>
            <ArrowRight class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- CONTENIDO 2: CONSOLIDADO SEMANAL & METAS (Gestores)                       -->
    <!-- ========================================================================= -->
    <div v-else-if="activeTab === 'gestores'" class="space-y-6">
      <!-- KPIs Estratégicos de Gestores -->
      <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <!-- 1. Gestores Auditados -->
        <div class="inspira-card p-4 border-l-4 border-l-blue-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Gestores Auditados</span>
            <Users class="w-3.5 h-3.5 text-blue-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
            {{ auditTable.totalGestores }}
          </p>
          <span class="text-[11px] text-zinc-500">4 Zonas operativas</span>
        </div>

        <!-- 2. Cumplimiento Mensual Promedio -->
        <div class="inspira-card p-4 border-l-4 border-l-emerald-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Cumplimiento Mes</span>
            <Activity class="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {{ (auditTable.avgCumplimientoMensual * 100).toFixed(1) }}%
          </p>
          <div class="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-1.5 mt-1.5 overflow-hidden">
            <div
              class="h-full bg-emerald-500 rounded-full"
              :style="{ width: `${Math.min(100, auditTable.avgCumplimientoMensual * 100)}%` }"
            />
          </div>
        </div>

        <!-- 3. Presupuesto Total Bonos -->
        <div class="inspira-card p-4 border-l-4 border-l-amber-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Bono TeamCore Total</span>
            <DollarSign class="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
            ${{ auditTable.totalBonos.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-zinc-500">Incentivo a pagar</span>
        </div>

        <!-- 4. Distribución Bonos Oro (>=95%) -->
        <div class="inspira-card p-4 border-l-4 border-l-emerald-600">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Bono Oro ($100k)</span>
            <Award class="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {{ auditTable.oroCount }}
          </p>
          <span class="text-[11px] text-zinc-500">Cumplimiento ≥ 95%</span>
        </div>

        <!-- 5. Gestores Sin Bono (<85%) -->
        <div class="inspira-card p-4 border-l-4 border-l-rose-500 col-span-2 sm:col-span-2 lg:col-span-1">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Bajo Meta (&lt;85%)</span>
            <AlertCircle class="w-3.5 h-3.5 text-rose-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
            {{ auditTable.sinBonoCount }}
          </p>
          <span class="text-[11px] text-zinc-500">Sin bono asignado</span>
        </div>
      </div>

      <!-- Barra de Filtros y Configuración Rápida de Día 31 -->
      <div class="inspira-card p-4 space-y-3">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <!-- Buscador -->
          <div class="relative flex-1 max-w-sm">
            <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              v-model="gestorSearch"
              type="text"
              placeholder="Buscar por nombre, RUT, subgerente..."
              class="w-full pl-9 pr-8 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all font-sans"
            />
            <button
              v-if="gestorSearch"
              @click="gestorSearch = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>

          <!-- Filtros de Zona, Cargo y Bono -->
          <div class="flex items-center gap-2 flex-wrap">
            <!-- Zona -->
            <div class="flex items-center gap-1.5 text-xs">
              <span class="text-zinc-400 font-medium">Zona:</span>
              <select
                v-model="selectedZona"
                class="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium focus:outline-none cursor-pointer"
              >
                <option value="Todas">Todas ({{ auditTable.zonasDisponibles.length }})</option>
                <option v-for="z in auditTable.zonasDisponibles" :key="z" :value="z">{{ z }}</option>
              </select>
            </div>

            <!-- Cargo -->
            <div class="flex items-center gap-1.5 text-xs">
              <span class="text-zinc-400 font-medium">Cargo:</span>
              <select
                v-model="selectedCargo"
                class="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium focus:outline-none cursor-pointer"
              >
                <option value="Todos">Todos</option>
                <option v-for="c in auditTable.cargosDisponibles" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>

            <!-- Bono Tier -->
            <div class="flex items-center gap-1.5 text-xs">
              <span class="text-zinc-400 font-medium">Bono:</span>
              <select
                v-model="selectedBonoTier"
                class="px-2.5 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium focus:outline-none cursor-pointer"
              >
                <option value="Todos">Todos</option>
                <option value="100000">Oro ($100.000)</option>
                <option value="70000">Plata ($70.000)</option>
                <option value="45000">Bronce ($45.000)</option>
                <option value="0">Sin Bono ($0)</option>
              </select>
            </div>

            <!-- Botón Eliminar Seleccionados (Bulk Delete) -->
            <button
              v-if="gestoresInlineEdit && selectedGestorUsuarios.size > 0"
              type="button"
              @click="deleteSelectedGestores"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-all cursor-pointer shadow-sm"
            >
              <Trash2 class="w-3.5 h-3.5" />
              <span>Eliminar seleccionados ({{ selectedGestorUsuarios.size }})</span>
            </button>

            <!-- Botón Edición en Línea CRUD -->
            <button
              type="button"
              @click="gestoresInlineEdit = !gestoresInlineEdit"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer shadow-sm"
              :class="gestoresInlineEdit ? 'bg-amber-500 text-white border-amber-500' : 'bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100'"
              title="Activar/desactivar edición directa de Zona, Subgerente, Cargo, RUT y celdas diarias en la tabla"
            >
              <Edit2 class="w-3.5 h-3.5" />
              <span>{{ gestoresInlineEdit ? 'Edición en línea: ON' : 'Editar en tabla' }}</span>
            </button>

            <!-- Botón Agregar Gestor Rápido -->
            <button
              type="button"
              @click="showQuickAddGestor = !showQuickAddGestor"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-sm"
              title="Agregar un nuevo gestor directamente desde la tabla"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Agregar Gestor</span>
            </button>

            <!-- Botón Gestor de Datos Maestros y Asistencias -->
            <button
              type="button"
              @click="showMasterModal = true"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-all cursor-pointer shadow-sm"
              title="Editar personal, asignar subgerente por grupo, agregar/eliminar trabajadores y registrar asistencias/inasistencias"
            >
              <Users class="w-3.5 h-3.5" />
              <span>Maestros &amp; Asistencia</span>
            </button>

            <!-- Botón Configuración de Día Previo y Metas -->
            <button
              type="button"
              @click="showConfigModal = true"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-all cursor-pointer"
              title="Ajustar o inspeccionar el día previo y metas semanales"
            >
              <Settings class="w-3.5 h-3.5" />
              <span>Día Prev &amp; Coberturas</span>
            </button>

            <!-- Selector de Vista: Excel Continuo vs Semanal Agrupado -->
            <div class="flex items-center bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700">
              <button
                type="button"
                @click="gestoresViewMode = 'excel'; showToast('Modo de vista: Formato Oficial Excel (Columnas Continuas)')"
                class="px-2.5 py-1 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                :class="gestoresViewMode === 'excel' ? 'bg-white dark:bg-zinc-700 text-emerald-700 dark:text-emerald-300 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'"
                title="Columnas continuas del 31 y 1 al 30 seguidas por las semanas 1 a 5 (idéntico al Excel original)"
              >
                <FileSpreadsheet class="w-3.5 h-3.5" />
                <span>Formato Excel (Continuo)</span>
              </button>
              <button
                type="button"
                @click="gestoresViewMode = 'semanal'; showToast('Modo de vista: Formato Semanal Intercalado')"
                class="px-2.5 py-1 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                :class="gestoresViewMode === 'semanal' ? 'bg-white dark:bg-zinc-700 text-blue-700 dark:text-blue-300 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'"
                title="Días agrupados e intercalados por cada semana 1 a 5"
              >
                <Calendar class="w-3.5 h-3.5" />
                <span>Semanal Intercalado</span>
              </button>
            </div>

            <!-- Botón Generar TD Gestor -->
            <button
              type="button"
              @click="activeTab = 'td'; showToast('Navegando a TD Gestor con semáforos oficiales')"
              class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all cursor-pointer shadow-sm"
              title="Ir a Tabla Dinámica TD Gestor con semáforos"
            >
              <Layers class="w-3.5 h-3.5" />
              <span>Ver TD Gestor</span>
              <ArrowRight class="w-3 h-3" />
            </button>
          </div>
        </div>

        <!-- Formulario Rápido para Agregar Nuevo Gestor dentro de la vista Gestores -->
        <div
          v-if="showQuickAddGestor"
          class="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-8 gap-2 text-xs"
        >
          <input v-model="quickGestor.nombreCompleto" placeholder="Nombre Completo *" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 uppercase col-span-2 sm:col-span-1" />
          <input v-model="quickGestor.usuario" placeholder="Usuario *" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
          <input v-model="quickGestor.rut" placeholder="RUT" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
          <select v-model="quickGestor.zona" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
            <option value="Centro Sur">Centro Sur</option>
            <option value="Norte">Norte</option>
            <option value="Santiago">Santiago</option>
            <option value="Sur">Sur</option>
          </select>
          <input v-model="quickGestor.subgerente" placeholder="Subgerente" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 uppercase" />
          <select v-model="quickGestor.cargo" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
            <option value="GESTOR VENTAS">GESTOR VENTAS</option>
            <option value="SUPERVISOR PT">SUPERVISOR PT</option>
            <option value="SUPERVISOR">SUPERVISOR</option>
          </select>
          <input v-model.number="quickGestor.coberturaSemanal" type="number" min="0" placeholder="Cob. Sem" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
          <div class="flex items-center gap-1.5">
            <button type="button" @click="confirmQuickAddGestor" class="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">
              Guardar
            </button>
            <button type="button" @click="showQuickAddGestor = false" class="px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 cursor-pointer">
              ✕
            </button>
          </div>
        </div>

        <!-- Banner Dinámico de Calendario Operacional -->
        <div v-if="auditTable.prevMonthDay" class="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-blue-800 dark:text-blue-300">
          <div class="flex items-center gap-2">
            <Calendar class="w-4 h-4 text-blue-500 shrink-0" />
            <span>
              <strong>Lógica de Calendario Operacional:</strong>
              {{ operationalCalendarInfo.monthYear }} inició un {{ operationalCalendarInfo.firstDayName }}.
              La Semana 1 incluye el <strong>{{ auditTable.prevMonthDay.fullDateLabel.split(' de 20')[0] }}</strong> (columna {{ auditTable.prevMonthDay.dayNumber }}) para completar el ciclo de 7 días.
            </span>
          </div>
          <span class="text-[11px] font-mono text-blue-600 dark:text-blue-400 shrink-0">
            Fórmulas Excel: SUM(K:Q), SUM(R:X)...
          </span>
        </div>
      </div>

      <!-- Tabla Completa "Gestores" con Semanas 1 a 5 y Fórmulas -->
      <div class="inspira-card overflow-hidden shadow-lg border border-zinc-200 dark:border-zinc-800">
        <div class="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold flex items-center justify-between">
          <div class="flex items-center gap-2">
            <BarChart3 class="w-4 h-4 text-blue-400" />
            <span>Consolidado Semanal de Gestores • Metas, Cumplimiento y Bonos TeamCore</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-[11px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
              Vista: {{ gestoresViewMode === 'excel' ? 'Formato Excel Original (Continuo)' : 'Formato Semanal Intercalado' }}
            </span>
            <span class="text-[11px] text-slate-300 font-mono">
              Mostrando {{ filteredAuditRows.length }} de {{ auditTable.rows.length }} gestores
            </span>
          </div>
        </div>

        <div class="overflow-x-auto max-h-[650px] relative scrollbar-thin">
          <table class="w-full text-xs border-collapse">
            <thead class="sticky top-0 z-20 shadow-md">
              <!-- Nivel 1: Bloques Agrupados SEGÚN MODO DE VISTA -->
              <!-- VISTA 1: EXCEL CONTINUO (tal cual archivo Excel) -->
              <tr v-if="gestoresViewMode === 'excel'" class="bg-slate-900 text-white font-bold text-[10px] uppercase tracking-wider">
                <th colspan="4" class="py-2 px-3 text-left sticky left-0 z-30 bg-slate-900 border-r border-slate-700 min-w-[320px]">
                  Datos del Gestor
                </th>
                <!-- Días Calendario Continuos (dinámico según mes cargado) -->
                <th :colspan="auditTable.monthDays.length + (auditTable.prevMonthDay ? 1 : 0)" class="py-2 px-3 text-center bg-blue-950 border-r border-slate-700 text-blue-200">
                  {{ operationalCalendarInfo.headerRangeLabel }}
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-blue-900/60 border-r border-slate-700 text-blue-200">
                  Semana 1
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-teal-900/60 border-r border-slate-700 text-teal-200">
                  Semana 2
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-indigo-900/60 border-r border-slate-700 text-indigo-200">
                  Semana 3
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-amber-900/60 border-r border-slate-700 text-amber-200">
                  Semana 4
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-purple-900/60 border-r border-slate-700 text-purple-200">
                  Semana 5
                </th>
                <th colspan="2" class="py-2 px-3 text-center bg-emerald-950 border-l border-slate-700 text-emerald-300">
                  Cierre Mes &amp; Bono
                </th>
              </tr>

              <!-- VISTA 2: SEMANAL INTERCALADO -->
              <tr v-else class="bg-slate-900 text-white font-bold text-[10px] uppercase tracking-wider">
                <th colspan="4" class="py-2 px-3 text-left sticky left-0 z-30 bg-slate-900 border-r border-slate-700 min-w-[320px]">
                  Datos del Gestor
                </th>
                <th
                  v-if="auditTable.prevMonthDay"
                  class="py-2 px-1.5 text-center bg-blue-900/60 border-r border-slate-700 text-blue-200"
                  title="Lunes 31 de Agosto (Semana 1)"
                >
                  Sem 1 (Prev)
                </th>
                <th colspan="6" class="py-2 px-2 text-center bg-blue-900/40 border-r border-slate-700 text-blue-200">
                  Semana 1 (01 al 06 Sep)
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-blue-950 border-r border-slate-700 text-blue-300">
                  Resumen Sem 1
                </th>
                <th colspan="7" class="py-2 px-2 text-center bg-teal-900/40 border-r border-slate-700 text-teal-200">
                  Semana 2 (07 al 13 Sep)
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-teal-950 border-r border-slate-700 text-teal-300">
                  Resumen Sem 2
                </th>
                <th colspan="7" class="py-2 px-2 text-center bg-indigo-900/40 border-r border-slate-700 text-indigo-200">
                  Semana 3 (14 al 20 Sep)
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-indigo-950 border-r border-slate-700 text-indigo-300">
                  Resumen Sem 3
                </th>
                <th colspan="7" class="py-2 px-2 text-center bg-amber-900/40 border-r border-slate-700 text-amber-200">
                  Semana 4 (21 al 27 Sep)
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-amber-950 border-r border-slate-700 text-amber-300">
                  Resumen Sem 4
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-purple-900/40 border-r border-slate-700 text-purple-200">
                  Semana 5 (28 al 30 Sep)
                </th>
                <th colspan="3" class="py-2 px-2 text-center bg-purple-950 border-r border-slate-700 text-purple-300">
                  Resumen Sem 5
                </th>
                <th colspan="2" class="py-2 px-3 text-center bg-emerald-950 border-l border-slate-700 text-emerald-300">
                  Cierre Mes &amp; Bono
                </th>
              </tr>

              <!-- Nivel 2: Encabezados Detallados de Columna SEGÚN MODO DE VISTA -->
              <!-- VISTA 1: EXCEL CONTINUO -->
              <tr v-if="gestoresViewMode === 'excel'" class="bg-slate-800 text-zinc-200 font-bold text-[10px] border-b border-zinc-700">
                <th class="py-2 px-2.5 text-left sticky left-0 z-30 bg-slate-800 border-r border-slate-700 min-w-[180px]">
                  Nombre Completo
                </th>
                <th class="py-2 px-2 text-left border-r border-slate-700 min-w-[85px]">Zona</th>
                <th class="py-2 px-2 text-left border-r border-slate-700 min-w-[110px]">Cargo</th>
                <th class="py-2 px-2 text-left border-r border-slate-700 min-w-[90px]">RUT</th>

                <!-- Columna día mes anterior (dinámico: ej. Lun 30 Nov) -->
                <th
                  v-if="auditTable.prevMonthDay"
                  class="py-2 px-2 text-center border-r border-slate-700 font-mono bg-blue-950 text-blue-300 min-w-[48px]"
                  :title="auditTable.prevMonthDay.fullDateLabel"
                >
                  <div class="text-[9px] text-blue-400">{{ auditTable.prevMonthDay.dayName }}</div>
                  <div>{{ auditTable.prevMonthDay.dayNumber }}</div>
                </th>

                <!-- Días 1 a 30 continuos -->
                <th
                  v-for="d in auditTable.monthDays"
                  :key="`col-exc-${d.isoDate}`"
                  class="py-2 px-1.5 text-center border-r border-slate-700 font-mono min-w-[42px]"
                  :class="[
                    d.isWeekend ? 'bg-slate-800/80 text-amber-300' : 'text-zinc-200'
                  ]"
                  :title="d.fullDateLabel"
                >
                  <div class="text-[9px] opacity-75">{{ d.dayName }}</div>
                  <div>{{ d.dayNumber }}</div>
                </th>

                <!-- Resumen Sem 1 -->
                <th class="py-2 px-2 text-center bg-blue-900 text-blue-200 border-r border-slate-700 min-w-[50px]">Cob 1</th>
                <th class="py-2 px-2 text-center bg-blue-900 text-blue-200 border-r border-slate-700 min-w-[50px]">Real 1</th>
                <th class="py-2 px-2 text-center bg-blue-900 text-blue-200 border-r border-slate-700 min-w-[60px]">% Cump 1</th>

                <!-- Resumen Sem 2 -->
                <th class="py-2 px-2 text-center bg-teal-900 text-teal-200 border-r border-slate-700 min-w-[50px]">Cob 2</th>
                <th class="py-2 px-2 text-center bg-teal-900 text-teal-200 border-r border-slate-700 min-w-[50px]">Real 2</th>
                <th class="py-2 px-2 text-center bg-teal-900 text-teal-200 border-r border-slate-700 min-w-[60px]">% Cump 2</th>

                <!-- Resumen Sem 3 -->
                <th class="py-2 px-2 text-center bg-indigo-900 text-indigo-200 border-r border-slate-700 min-w-[50px]">Cob 3</th>
                <th class="py-2 px-2 text-center bg-indigo-900 text-indigo-200 border-r border-slate-700 min-w-[50px]">Real 3</th>
                <th class="py-2 px-2 text-center bg-indigo-900 text-indigo-200 border-r border-slate-700 min-w-[60px]">% Cump 3</th>

                <!-- Resumen Sem 4 -->
                <th class="py-2 px-2 text-center bg-amber-900 text-amber-200 border-r border-slate-700 min-w-[50px]">Cob 4</th>
                <th class="py-2 px-2 text-center bg-amber-900 text-amber-200 border-r border-slate-700 min-w-[50px]">Real 4</th>
                <th class="py-2 px-2 text-center bg-amber-900 text-amber-200 border-r border-slate-700 min-w-[60px]">% Cump 4</th>

                <!-- Resumen Sem 5 -->
                <th class="py-2 px-2 text-center bg-purple-900 text-purple-200 border-r border-slate-700 min-w-[50px]">Cob 5</th>
                <th class="py-2 px-2 text-center bg-purple-900 text-purple-200 border-r border-slate-700 min-w-[50px]">Real 5</th>
                <th class="py-2 px-2 text-center bg-purple-900 text-purple-200 border-r border-slate-700 min-w-[60px]">% Cump 5</th>

                <!-- Cierre Mensual y Bono -->
                <th class="py-2 px-2.5 text-center bg-emerald-900 text-emerald-200 border-r border-slate-700 min-w-[90px]">
                  CUMP. MENSUAL
                </th>
                <th class="py-2 px-2.5 text-center bg-emerald-950 text-emerald-300 min-w-[95px]">
                  BONO TEAMCORE
                </th>
              </tr>

              <!-- VISTA 2: SEMANAL INTERCALADO -->
              <tr v-else class="bg-slate-800 text-zinc-200 font-bold text-[10px] border-b border-zinc-700">
                <th class="py-2 px-2.5 text-left sticky left-0 z-30 bg-slate-800 border-r border-slate-700 min-w-[180px]">
                  Nombre Completo
                </th>
                <th class="py-2 px-2 text-left border-r border-slate-700 min-w-[85px]">Zona</th>
                <th class="py-2 px-2 text-left border-r border-slate-700 min-w-[110px]">Cargo</th>
                <th class="py-2 px-2 text-left border-r border-slate-700 min-w-[90px]">RUT</th>

                <!-- Columna día mes anterior (dinámico: ej. Lun 30 Nov) -->
                <th
                  v-if="auditTable.prevMonthDay"
                  class="py-2 px-2 text-center border-r border-slate-700 font-mono bg-blue-950 text-blue-300 min-w-[48px]"
                  :title="auditTable.prevMonthDay.fullDateLabel"
                >
                  <div class="text-[9px] text-blue-400">{{ auditTable.prevMonthDay.dayName }}</div>
                  <div>{{ auditTable.prevMonthDay.dayNumber }}</div>
                </th>

                <!-- Días 1 a 30 con resumen intercalado -->
                <template v-for="d in auditTable.monthDays" :key="d.isoDate">
                  <th
                    class="py-2 px-1.5 text-center border-r border-slate-700 font-mono min-w-[42px]"
                    :class="[
                      d.isWeekend ? 'bg-slate-800/80 text-amber-300' : 'text-zinc-200'
                    ]"
                    :title="d.fullDateLabel"
                  >
                    <div class="text-[9px] opacity-75">{{ d.dayName }}</div>
                    <div>{{ d.dayNumber }}</div>
                  </th>

                  <!-- Inserción de columnas de resumen semanal -->
                  <template v-if="d.dayNumber === 6">
                    <th class="py-2 px-2 text-center bg-blue-900 text-blue-200 border-r border-slate-700 min-w-[50px]">Cob 1</th>
                    <th class="py-2 px-2 text-center bg-blue-900 text-blue-200 border-r border-slate-700 min-w-[50px]">Real 1</th>
                    <th class="py-2 px-2 text-center bg-blue-900 text-blue-200 border-r border-slate-700 min-w-[60px]">% Cump 1</th>
                  </template>
                  <template v-else-if="d.dayNumber === 13">
                    <th class="py-2 px-2 text-center bg-teal-900 text-teal-200 border-r border-slate-700 min-w-[50px]">Cob 2</th>
                    <th class="py-2 px-2 text-center bg-teal-900 text-teal-200 border-r border-slate-700 min-w-[50px]">Real 2</th>
                    <th class="py-2 px-2 text-center bg-teal-900 text-teal-200 border-r border-slate-700 min-w-[60px]">% Cump 2</th>
                  </template>
                  <template v-else-if="d.dayNumber === 20">
                    <th class="py-2 px-2 text-center bg-indigo-900 text-indigo-200 border-r border-slate-700 min-w-[50px]">Cob 3</th>
                    <th class="py-2 px-2 text-center bg-indigo-900 text-indigo-200 border-r border-slate-700 min-w-[50px]">Real 3</th>
                    <th class="py-2 px-2 text-center bg-indigo-900 text-indigo-200 border-r border-slate-700 min-w-[60px]">% Cump 3</th>
                  </template>
                  <template v-else-if="d.dayNumber === 27">
                    <th class="py-2 px-2 text-center bg-amber-900 text-amber-200 border-r border-slate-700 min-w-[50px]">Cob 4</th>
                    <th class="py-2 px-2 text-center bg-amber-900 text-amber-200 border-r border-slate-700 min-w-[50px]">Real 4</th>
                    <th class="py-2 px-2 text-center bg-amber-900 text-amber-200 border-r border-slate-700 min-w-[60px]">% Cump 4</th>
                  </template>
                </template>

                <!-- Resumen Semana 5 -->
                <th class="py-2 px-2 text-center bg-purple-900 text-purple-200 border-r border-slate-700 min-w-[50px]">Cob 5</th>
                <th class="py-2 px-2 text-center bg-purple-900 text-purple-200 border-r border-slate-700 min-w-[50px]">Real 5</th>
                <th class="py-2 px-2 text-center bg-purple-900 text-purple-200 border-r border-slate-700 min-w-[60px]">% Cump 5</th>

                <!-- Cierre Mensual y Bono -->
                <th class="py-2 px-2.5 text-center bg-emerald-900 text-emerald-200 border-r border-slate-700 min-w-[90px]">
                  CUMP. MENSUAL
                </th>
                <th class="py-2 px-2.5 text-center bg-emerald-950 text-emerald-300 min-w-[95px]">
                  BONO TEAMCORE
                </th>
              </tr>
            </thead>

            <!-- Cuerpo de Gestores -->
            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
              <tr
                v-for="(row, rIdx) in filteredAuditRows"
                :key="row.usuario"
                class="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                :class="rIdx % 2 === 1 ? 'bg-zinc-50/50 dark:bg-zinc-900/30' : 'bg-white dark:bg-zinc-900'"
              >
                <!-- Nombre Gestor (Sticky + Checkbox + Delete en línea) -->
                <td class="py-2 px-2.5 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap sticky left-0 z-10 border-r border-zinc-200 dark:border-zinc-800 bg-inherit shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                  <div class="flex items-center justify-between gap-1.5">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <input
                        v-if="gestoresInlineEdit"
                        type="checkbox"
                        :checked="selectedGestorUsuarios.has(row.usuario)"
                        @change="toggleSelectGestor(row.usuario)"
                        class="cursor-pointer accent-emerald-500 shrink-0"
                      />
                      <div class="min-w-0">
                        <div class="font-bold truncate max-w-[160px]" :title="row.nombreCompleto">
                          {{ row.nombreCompleto }}
                        </div>
                        <div class="text-[10px] text-zinc-400 font-mono truncate">
                          {{ row.usuario }}
                        </div>
                      </div>
                    </div>
                    <button
                      v-if="gestoresInlineEdit"
                      type="button"
                      @click="deleteInlineGestor(row.usuario)"
                      class="p-1 text-rose-500 hover:bg-rose-500/15 rounded cursor-pointer shrink-0"
                      title="Eliminar gestor"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
                <td class="py-1.5 px-1.5 text-left font-sans text-zinc-700 dark:text-zinc-300 border-r border-zinc-200 dark:border-zinc-800 whitespace-nowrap">
                  <select
                    v-if="gestoresInlineEdit"
                    :value="row.zona"
                    @change="updateInlineMasterField(row.usuario, 'zona', ($event.target as HTMLSelectElement).value)"
                    class="px-1 py-0.5 text-[11px] bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded"
                  >
                    <option value="Centro Sur">Centro Sur</option>
                    <option value="Norte">Norte</option>
                    <option value="Santiago">Santiago</option>
                    <option value="Sur">Sur</option>
                  </select>
                  <span v-else>{{ row.zona }}</span>
                </td>
                <td class="py-1.5 px-1.5 text-left font-sans text-[10px] text-zinc-500 border-r border-zinc-200 dark:border-zinc-800 whitespace-nowrap">
                  <select
                    v-if="gestoresInlineEdit"
                    :value="row.cargo"
                    @change="updateInlineMasterField(row.usuario, 'cargo', ($event.target as HTMLSelectElement).value)"
                    class="px-1 py-0.5 text-[10px] bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded"
                  >
                    <option value="GESTOR VENTAS">GESTOR VENTAS</option>
                    <option value="SUPERVISOR PT">SUPERVISOR PT</option>
                    <option value="SUPERVISOR">SUPERVISOR</option>
                  </select>
                  <span v-else>{{ row.cargo }}</span>
                </td>
                <td class="py-1.5 px-1.5 text-left font-mono text-[10px] text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 whitespace-nowrap">
                  <div v-if="gestoresInlineEdit" class="flex items-center gap-1">
                    <input
                      :value="row.rut"
                      placeholder="RUT"
                      @change="updateInlineMasterField(row.usuario, 'rut', ($event.target as HTMLInputElement).value)"
                      class="w-20 px-1 py-0.5 font-mono text-[10px] bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-800 dark:text-zinc-200"
                    />
                    <button
                      type="button"
                      @click="deleteInlineGestor(row.usuario)"
                      class="p-0.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                      title="Eliminar gestor"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span v-else>{{ row.rut || '—' }}</span>
                </td>

                <!-- CASO 1: MODO EXCEL CONTINUO (idéntico al Excel original adjunto) -->
                <template v-if="gestoresViewMode === 'excel'">
                  <!-- Día previo (dinámico) -->
                  <td
                    v-if="auditTable.prevMonthDay"
                    class="py-1.5 px-1 text-center border-r border-zinc-200 dark:border-zinc-800 bg-blue-50/50 dark:bg-blue-950/30"
                    :class="row.val31PrevMonth > 0 ? 'text-blue-700 dark:text-blue-300 font-bold' : 'text-zinc-300 dark:text-zinc-700'"
                  >
                    <input
                      v-if="gestoresInlineEdit"
                      type="number"
                      min="0"
                      :value="row.val31PrevMonth"
                      @change="updateInlinePrevDay(row.usuario, Number(($event.target as HTMLInputElement).value))"
                      class="w-11 px-0.5 py-0.5 text-center font-mono text-[11px] bg-white dark:bg-zinc-950 border border-blue-300 dark:border-blue-700 rounded text-blue-700 dark:text-blue-300"
                    />
                    <span v-else>{{ row.val31PrevMonth }}</span>
                  </td>

                  <!-- Días del mes continuos -->
                  <td
                    v-for="(d, dIdx) in auditTable.monthDays"
                    :key="`row-exc-${d.isoDate}`"
                    class="py-1.5 px-1 text-center border-r border-zinc-200/40 dark:border-zinc-800/40 whitespace-nowrap"
                    :class="[
                      row.dailyVisits[dIdx] > 0 ? 'text-zinc-900 dark:text-zinc-100 font-semibold' : 'text-zinc-300 dark:text-zinc-700',
                      d.isWeekend ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''
                    ]"
                  >
                    <input
                      v-if="gestoresInlineEdit"
                      type="number"
                      min="0"
                      :value="row.dailyVisits[dIdx] || 0"
                      @change="updateInlineGestorDay(row, dIdx, Number(($event.target as HTMLInputElement).value))"
                      class="w-10 px-0.5 py-0.5 text-center font-mono text-[11px] bg-white/90 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-900 dark:text-zinc-100"
                    />
                    <span v-else>{{ row.dailyVisits[dIdx] || 0 }}</span>
                  </td>

                  <!-- Sem 1 Resumen -->
                  <td class="py-2 px-2 text-center border-r border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem1.cob }}</td>
                  <td class="py-2 px-2 text-center border-r border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem1.real }}</td>
                  <td class="py-2 px-2 text-center border-r border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40">
                    <span :class="getPctBadgeClass(row.sem1.pct)">
                      {{ (row.sem1.pct * 100).toFixed(0) }}%
                    </span>
                  </td>

                  <!-- Sem 2 Resumen -->
                  <td class="py-2 px-2 text-center border-r border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem2.cob }}</td>
                  <td class="py-2 px-2 text-center border-r border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem2.real }}</td>
                  <td class="py-2 px-2 text-center border-r border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40">
                    <span :class="getPctBadgeClass(row.sem2.pct)">
                      {{ (row.sem2.pct * 100).toFixed(0) }}%
                    </span>
                  </td>

                  <!-- Sem 3 Resumen -->
                  <td class="py-2 px-2 text-center border-r border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem3.cob }}</td>
                  <td class="py-2 px-2 text-center border-r border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem3.real }}</td>
                  <td class="py-2 px-2 text-center border-r border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40">
                    <span :class="getPctBadgeClass(row.sem3.pct)">
                      {{ (row.sem3.pct * 100).toFixed(0) }}%
                    </span>
                  </td>

                  <!-- Sem 4 Resumen -->
                  <td class="py-2 px-2 text-center border-r border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem4.cob }}</td>
                  <td class="py-2 px-2 text-center border-r border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem4.real }}</td>
                  <td class="py-2 px-2 text-center border-r border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40">
                    <span :class="getPctBadgeClass(row.sem4.pct)">
                      {{ (row.sem4.pct * 100).toFixed(0) }}%
                    </span>
                  </td>

                  <!-- Sem 5 Resumen -->
                  <td class="py-2 px-2 text-center border-r border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem5.cob }}</td>
                  <td class="py-2 px-2 text-center border-r border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem5.real }}</td>
                  <td class="py-2 px-2 text-center border-r border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/40">
                    <span :class="getPctBadgeClass(row.sem5.pct)">
                      {{ (row.sem5.pct * 100).toFixed(0) }}%
                    </span>
                  </td>
                </template>

                <!-- CASO 2: MODO SEMANAL INTERCALADO -->
                <template v-else>
                  <!-- Día 31 de Agosto -->
                  <td
                    v-if="auditTable.prevMonthDay"
                    class="py-2 px-2 text-center border-r border-zinc-200 dark:border-zinc-800 bg-blue-50/50 dark:bg-blue-950/30"
                    :class="row.val31PrevMonth > 0 ? 'text-blue-700 dark:text-blue-300 font-bold' : 'text-zinc-300 dark:text-zinc-700'"
                  >
                    {{ row.val31PrevMonth }}
                  </td>

                  <!-- Días 1 a 30 con inserción de semanas -->
                  <template v-for="(d, dIdx) in auditTable.monthDays" :key="`g-${d.isoDate}`">
                    <td
                      class="py-2 px-1.5 text-center border-r border-zinc-200/40 dark:border-zinc-800/40 whitespace-nowrap"
                      :class="[
                        row.dailyVisits[dIdx] > 0 ? 'text-zinc-900 dark:text-zinc-100 font-semibold' : 'text-zinc-300 dark:text-zinc-700',
                        d.isWeekend ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''
                      ]"
                    >
                      {{ row.dailyVisits[dIdx] || 0 }}
                    </td>

                    <!-- Sem 1 Resumen -->
                    <template v-if="d.dayNumber === 6">
                      <td class="py-2 px-2 text-center border-r border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem1.cob }}</td>
                      <td class="py-2 px-2 text-center border-r border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem1.real }}</td>
                      <td class="py-2 px-2 text-center border-r border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/40">
                        <span :class="getPctBadgeClass(row.sem1.pct)">
                          {{ (row.sem1.pct * 100).toFixed(0) }}%
                        </span>
                      </td>
                    </template>

                    <!-- Sem 2 Resumen -->
                    <template v-else-if="d.dayNumber === 13">
                      <td class="py-2 px-2 text-center border-r border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem2.cob }}</td>
                      <td class="py-2 px-2 text-center border-r border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem2.real }}</td>
                      <td class="py-2 px-2 text-center border-r border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40">
                        <span :class="getPctBadgeClass(row.sem2.pct)">
                          {{ (row.sem2.pct * 100).toFixed(0) }}%
                        </span>
                      </td>
                    </template>

                    <!-- Sem 3 Resumen -->
                    <template v-else-if="d.dayNumber === 20">
                      <td class="py-2 px-2 text-center border-r border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem3.cob }}</td>
                      <td class="py-2 px-2 text-center border-r border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem3.real }}</td>
                      <td class="py-2 px-2 text-center border-r border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40">
                        <span :class="getPctBadgeClass(row.sem3.pct)">
                          {{ (row.sem3.pct * 100).toFixed(0) }}%
                        </span>
                      </td>
                    </template>

                    <!-- Sem 4 Resumen -->
                    <template v-else-if="d.dayNumber === 27">
                      <td class="py-2 px-2 text-center border-r border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem4.cob }}</td>
                      <td class="py-2 px-2 text-center border-r border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem4.real }}</td>
                      <td class="py-2 px-2 text-center border-r border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/40">
                        <span :class="getPctBadgeClass(row.sem4.pct)">
                          {{ (row.sem4.pct * 100).toFixed(0) }}%
                        </span>
                      </td>
                    </template>
                  </template>

                  <!-- Sem 5 Resumen -->
                  <td class="py-2 px-2 text-center border-r border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/40 text-zinc-600 dark:text-zinc-400">{{ row.sem5.cob }}</td>
                  <td class="py-2 px-2 text-center border-r border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/40 font-bold text-zinc-800 dark:text-zinc-200">{{ row.sem5.real }}</td>
                  <td class="py-2 px-2 text-center border-r border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/40">
                    <span :class="getPctBadgeClass(row.sem5.pct)">
                      {{ (row.sem5.pct * 100).toFixed(0) }}%
                    </span>
                  </td>
                </template>

                <!-- Cumplimiento Mensual Oficial -->
                <td class="py-2 px-2.5 text-center font-bold border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/80">
                  <span :class="getPctBadgeClass(row.cumplimientoMensual)" class="px-2 py-0.5 text-xs rounded-md font-extrabold">
                    {{ (row.cumplimientoMensual * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Bono TeamCore Oficial -->
                <td class="py-2 px-2.5 text-center font-extrabold border-l border-zinc-200 dark:border-zinc-800 bg-emerald-50/40 dark:bg-emerald-950/30">
                  <span
                    class="px-2 py-0.5 text-[11px] rounded-lg font-mono font-bold inline-block"
                    :class="[
                      row.bonoTeamcore === 100000
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : row.bonoTeamcore === 70000
                        ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                        : row.bonoTeamcore === 45000
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                        : 'text-zinc-400 bg-zinc-100 dark:bg-zinc-800'
                    ]"
                  >
                    {{ row.bonoTeamcore > 0 ? `$${row.bonoTeamcore.toLocaleString('es-CL')}` : '$0' }}
                  </span>
                </td>
              </tr>

              <tr v-if="filteredAuditRows.length === 0">
                <td :colspan="60" class="py-12 text-center text-zinc-400 text-xs font-sans">
                  No se encontraron gestores con los filtros seleccionados
                </td>
              </tr>
            </tbody>

            <!-- Pie de Tabla: Promedios Generales SEGÚN MODO DE VISTA -->
            <tfoot class="sticky bottom-0 z-20 shadow-inner">
              <!-- CASO 1: EXCEL CONTINUO (Cada columna tiene su propia celda de suma) -->
              <tr v-if="gestoresViewMode === 'excel'" class="bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-extrabold font-mono text-[11px] border-t-2 border-zinc-400 dark:border-zinc-600">
                <td colspan="4" class="py-2.5 px-3 text-left sticky left-0 z-30 bg-zinc-200 dark:bg-zinc-800 border-r border-zinc-300 dark:border-zinc-700 uppercase tracking-wide">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-extrabold text-[11px]">TOTALES ({{ filteredAuditRows.length }} Gestores)</span>
                    <span class="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono font-normal">Suma: {{ filteredAuditTotals.grandTotalVisitas.toLocaleString('es-CL') }}</span>
                  </div>
                </td>

                <!-- Suma Columna 31 de Agosto -->
                <td
                  v-if="auditTable.prevMonthDay"
                  class="py-2.5 px-2 text-center border-r border-zinc-300 dark:border-zinc-700 bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-extrabold font-mono text-[11px]"
                  :title="`Total visitas Lun 31 Ago: ${filteredAuditTotals.sumVal31}`"
                >
                  {{ filteredAuditTotals.sumVal31 }}
                </td>

                <!-- Suma individual de cada uno de los días continuos (1 al 30) -->
                <td
                  v-for="(sumD, sIdx) in filteredAuditTotals.dailySums"
                  :key="`foot-exc-${sIdx}`"
                  class="py-2.5 px-1.5 text-center border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-[11px] whitespace-nowrap"
                  :class="auditTable.monthDays[sIdx]?.isWeekend ? 'bg-amber-100/50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200' : 'text-zinc-900 dark:text-zinc-100'"
                  :title="`Total visitas ${auditTable.monthDays[sIdx]?.dayName} ${auditTable.monthDays[sIdx]?.dayNumber}: ${sumD}`"
                >
                  {{ sumD }}
                </td>

                <!-- Sem 1 Totales -->
                <td class="py-2.5 px-2 text-center bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob1 }}</td>
                <td class="py-2.5 px-2 text-center bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal1 }}</td>
                <td class="py-2.5 px-2 text-center bg-blue-100 dark:bg-blue-950 border-r border-zinc-300 dark:border-zinc-700">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgPct1)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                    {{ (filteredAuditTotals.avgPct1 * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Sem 2 Totales -->
                <td class="py-2.5 px-2 text-center bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob2 }}</td>
                <td class="py-2.5 px-2 text-center bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal2 }}</td>
                <td class="py-2.5 px-2 text-center bg-teal-100 dark:bg-teal-950 border-r border-zinc-300 dark:border-zinc-700">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgPct2)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                    {{ (filteredAuditTotals.avgPct2 * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Sem 3 Totales -->
                <td class="py-2.5 px-2 text-center bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob3 }}</td>
                <td class="py-2.5 px-2 text-center bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal3 }}</td>
                <td class="py-2.5 px-2 text-center bg-indigo-100 dark:bg-indigo-950 border-r border-zinc-300 dark:border-zinc-700">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgPct3)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                    {{ (filteredAuditTotals.avgPct3 * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Sem 4 Totales -->
                <td class="py-2.5 px-2 text-center bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob4 }}</td>
                <td class="py-2.5 px-2 text-center bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal4 }}</td>
                <td class="py-2.5 px-2 text-center bg-amber-100 dark:bg-amber-950 border-r border-zinc-300 dark:border-zinc-700">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgPct4)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                    {{ (filteredAuditTotals.avgPct4 * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Sem 5 Totales -->
                <td class="py-2.5 px-2 text-center bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob5 }}</td>
                <td class="py-2.5 px-2 text-center bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal5 }}</td>
                <td class="py-2.5 px-2 text-center bg-purple-100 dark:bg-purple-950 border-r border-zinc-300 dark:border-zinc-700">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgPct5)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                    {{ (filteredAuditTotals.avgPct5 * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Cump Mensual Promedio -->
                <td class="py-2.5 px-2 text-center bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-[11px]">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgCumplimientoMensual)" class="px-1.5 py-0.5 rounded text-[11px] font-extrabold">
                    {{ (filteredAuditTotals.avgCumplimientoMensual * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Total Bonos -->
                <td class="py-2.5 px-2.5 text-center bg-emerald-200 dark:bg-emerald-900 text-emerald-950 dark:text-emerald-100 font-extrabold font-mono text-[11px]">
                  ${{ filteredAuditTotals.totalBono.toLocaleString('es-CL') }}
                </td>
              </tr>

              <!-- CASO 2: SEMANAL INTERCALADO (Cada columna tiene su propia celda de suma en su posición) -->
              <tr v-else class="bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-extrabold font-mono text-[11px] border-t-2 border-zinc-400 dark:border-zinc-600">
                <td colspan="4" class="py-2.5 px-3 text-left sticky left-0 z-30 bg-zinc-200 dark:bg-zinc-800 border-r border-zinc-300 dark:border-zinc-700 uppercase tracking-wide">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-extrabold text-[11px]">TOTALES ({{ filteredAuditRows.length }} Gestores)</span>
                    <span class="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono font-normal">Suma: {{ filteredAuditTotals.grandTotalVisitas.toLocaleString('es-CL') }}</span>
                  </div>
                </td>

                <!-- Día 31 de Agosto -->
                <td
                  v-if="auditTable.prevMonthDay"
                  class="py-2.5 px-2 text-center border-r border-zinc-300 dark:border-zinc-700 bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-extrabold font-mono text-[11px]"
                  :title="`Total visitas Lun 31 Ago: ${filteredAuditTotals.sumVal31}`"
                >
                  {{ filteredAuditTotals.sumVal31 }}
                </td>

                <!-- Días con inserción intercalada -->
                <template v-for="(d, dIdx) in auditTable.monthDays" :key="`foot-sem-${d.isoDate}`">
                  <td
                    class="py-2.5 px-1.5 text-center border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-[11px] whitespace-nowrap"
                    :class="d.isWeekend ? 'bg-amber-100/50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200' : 'text-zinc-900 dark:text-zinc-100'"
                    :title="`Total visitas ${d.dayName} ${d.dayNumber}: ${filteredAuditTotals.dailySums[dIdx]}`"
                  >
                    {{ filteredAuditTotals.dailySums[dIdx] || 0 }}
                  </td>

                  <!-- Sem 1 Resumen -->
                  <template v-if="d.dayNumber === 6">
                    <td class="py-2.5 px-2 text-center bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob1 }}</td>
                    <td class="py-2.5 px-2 text-center bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal1 }}</td>
                    <td class="py-2.5 px-2 text-center bg-blue-100 dark:bg-blue-950 border-r border-zinc-300 dark:border-zinc-700">
                      <span :class="getPctBadgeClass(filteredAuditTotals.avgPct1)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                        {{ (filteredAuditTotals.avgPct1 * 100).toFixed(1) }}%
                      </span>
                    </td>
                  </template>

                  <!-- Sem 2 Resumen -->
                  <template v-else-if="d.dayNumber === 13">
                    <td class="py-2.5 px-2 text-center bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob2 }}</td>
                    <td class="py-2.5 px-2 text-center bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal2 }}</td>
                    <td class="py-2.5 px-2 text-center bg-teal-100 dark:bg-teal-950 border-r border-zinc-300 dark:border-zinc-700">
                      <span :class="getPctBadgeClass(filteredAuditTotals.avgPct2)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                        {{ (filteredAuditTotals.avgPct2 * 100).toFixed(1) }}%
                      </span>
                    </td>
                  </template>

                  <!-- Sem 3 Resumen -->
                  <template v-else-if="d.dayNumber === 20">
                    <td class="py-2.5 px-2 text-center bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob3 }}</td>
                    <td class="py-2.5 px-2 text-center bg-indigo-100 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal3 }}</td>
                    <td class="py-2.5 px-2 text-center bg-indigo-100 dark:bg-indigo-950 border-r border-zinc-300 dark:border-zinc-700">
                      <span :class="getPctBadgeClass(filteredAuditTotals.avgPct3)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                        {{ (filteredAuditTotals.avgPct3 * 100).toFixed(1) }}%
                      </span>
                    </td>
                  </template>

                  <!-- Sem 4 Resumen -->
                  <template v-else-if="d.dayNumber === 27">
                    <td class="py-2.5 px-2 text-center bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob4 }}</td>
                    <td class="py-2.5 px-2 text-center bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal4 }}</td>
                    <td class="py-2.5 px-2 text-center bg-amber-100 dark:bg-amber-950 border-r border-zinc-300 dark:border-zinc-700">
                      <span :class="getPctBadgeClass(filteredAuditTotals.avgPct4)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                        {{ (filteredAuditTotals.avgPct4 * 100).toFixed(1) }}%
                      </span>
                    </td>
                  </template>
                </template>

                <!-- Sem 5 Resumen -->
                <td class="py-2.5 px-2 text-center bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border-r border-zinc-300 dark:border-zinc-700 font-bold font-mono">{{ filteredAuditTotals.totalCob5 }}</td>
                <td class="py-2.5 px-2 text-center bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-zinc-900 dark:text-zinc-100">{{ filteredAuditTotals.totalReal5 }}</td>
                <td class="py-2.5 px-2 text-center bg-purple-100 dark:bg-purple-950 border-r border-zinc-300 dark:border-zinc-700">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgPct5)" class="px-1.5 py-0.5 rounded text-[10px] font-extrabold">
                    {{ (filteredAuditTotals.avgPct5 * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Cump Mensual Promedio -->
                <td class="py-2.5 px-2 text-center bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-r border-zinc-300 dark:border-zinc-700 font-extrabold font-mono text-[11px]">
                  <span :class="getPctBadgeClass(filteredAuditTotals.avgCumplimientoMensual)" class="px-1.5 py-0.5 rounded text-[11px] font-extrabold">
                    {{ (filteredAuditTotals.avgCumplimientoMensual * 100).toFixed(1) }}%
                  </span>
                </td>

                <!-- Total Bonos -->
                <td class="py-2.5 px-2.5 text-center bg-emerald-200 dark:bg-emerald-900 text-emerald-950 dark:text-emerald-100 font-extrabold font-mono text-[11px]">
                  ${{ filteredAuditTotals.totalBono.toLocaleString('es-CL') }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- CONTENIDO 3: TABLA DINÁMICA POR ZONA (TD Gestor)                          -->
    <!-- ========================================================================= -->
    <div v-else-if="activeTab === 'td'" class="space-y-6">
      <!-- Top Críticos (Menor Cumplimiento) -->
      <div v-if="topCriticosGestores.length > 0" class="inspira-card p-4 border-l-4 border-l-rose-500 bg-rose-500/5">
        <div class="flex items-center justify-between mb-2.5">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Top Críticos — Menor Cumplimiento Mensual (Gestores)
          </h4>
          <span class="text-[10px] font-mono text-zinc-500">Clic en un gestor para ver detalle diario</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <button
            v-for="c in topCriticosGestores"
            :key="c.usuario"
            type="button"
            @click="openGestorDrillDown(c)"
            class="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-rose-200/70 dark:border-rose-900/60 hover:border-rose-400 text-left cursor-pointer transition-all"
          >
            <div class="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate" :title="c.nombreCompleto">{{ c.nombreCompleto }}</div>
            <div class="text-[10px] text-zinc-400">{{ c.zona }} • {{ c.totalReal }} / {{ c.totalCob }}</div>
            <div class="text-sm font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">{{ (c.cumplimientoMensual * 100).toFixed(1) }}%</div>
          </button>
        </div>
      </div>

      <!-- KPIs de la Tabla Dinámica -->
      <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <!-- 1. Total Gestores en Pivot -->
        <div class="inspira-card p-4 border-l-4 border-l-indigo-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Gestores Filtrados</span>
            <Users class="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
            {{ tdTable.grandTotal.totalGestores }}
          </p>
          <span class="text-[11px] text-zinc-500">{{ tdTable.cargoFilter }}</span>
        </div>

        <!-- 2. Cumplimiento General Pivot -->
        <div class="inspira-card p-4 border-l-4 border-l-emerald-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Promedio Nacional</span>
            <Activity class="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {{ (tdTable.grandTotal.avgCumplimientoMensual * 100).toFixed(1) }}%
          </p>
          <span class="text-[11px] text-zinc-500">Ponderado mensual</span>
        </div>

        <!-- 3. Total Bonos Asignados -->
        <div class="inspira-card p-4 border-l-4 border-l-amber-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Total Bonos</span>
            <DollarSign class="w-3.5 h-3.5 text-amber-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
            ${{ tdTable.grandTotal.totalBonos.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-zinc-500">Presupuesto consolidado</span>
        </div>

        <!-- 4. Zonas Activas -->
        <div class="inspira-card p-4 border-l-4 border-l-blue-500">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Zonas Activas</span>
            <Layers class="w-3.5 h-3.5 text-blue-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
            {{ tdTable.groups.length }}
          </p>
          <span class="text-[11px] text-zinc-500">Con actividad registrada</span>
        </div>
      </div>

      <!-- Segmentadores de Datos estilo Excel (Slicers: Zona, Cargo, Nombre y Semáforos) -->
      <div class="inspira-card p-5 space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-sm bg-gradient-to-b from-white to-zinc-50/60 dark:from-zinc-900 dark:to-zinc-950">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <SlidersHorizontal class="w-4 h-4" />
            </div>
            <div>
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <span>Segmentadores de Tabla Dinámica (Slicers Oficiales de Excel)</span>
                <span v-if="hasActiveTdFilters" class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  Filtros activos
                </span>
              </h4>
              <p class="text-[11px] text-zinc-500 dark:text-zinc-400">
                Segmentación interactiva por Zona, Cargo, Nombre y Rango Semafórico idéntica al archivo <strong>Team Core del 01 al 30 de sept.xlsx</strong>.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button
              v-if="hasActiveTdFilters"
              type="button"
              @click="resetTdFilters"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
            >
              <RotateCcw class="w-3.5 h-3.5" />
              <span>Restablecer Filtros</span>
            </button>
            <button
              type="button"
              @click="copyTdGestorToClipboard(tdTable); showToast('TD Gestor copiada al portapapeles en formato TSV')"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
            >
              <Copy class="w-3.5 h-3.5 text-indigo-500" />
              <span>Copiar TD</span>
            </button>
            <button
              type="button"
              @click="exportTdGestorToExcel(tdTable)"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer shadow-sm"
            >
              <Download class="w-3.5 h-3.5" />
              <span>Descargar TD (.xlsx)</span>
            </button>
          </div>
        </div>

        <!-- Fila de Segmentadores Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <!-- 1. Segmentador ZONA (Capture 1: Centro Sur, Norte, Santiago, Sur) -->
          <div class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-2 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-500" />
                Zona
              </span>
              <span class="text-[10px] text-zinc-400 font-mono">{{ tdZonaFilter }}</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                @click="tdZonaFilter = 'Todas'"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                :class="[
                  tdZonaFilter === 'Todas'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                Todas ({{ auditTable.rows.length }})
              </button>
              <button
                v-for="z in ['Centro Sur', 'Norte', 'Santiago', 'Sur']"
                :key="z"
                type="button"
                @click="tdZonaFilter = z"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                :class="[
                  tdZonaFilter === z
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                <span>{{ z }}</span>
                <span class="text-[9px] opacity-75 font-mono">({{ zoneCounts[z] || 0 }})</span>
              </button>
            </div>
          </div>

          <!-- 2. Segmentador CARGO (Capture 1: GESTOR VENTAS, SUPERVISOR, SUPERVISOR PT) -->
          <div class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-2 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-blue-500" />
                Cargo
              </span>
              <span class="text-[10px] text-zinc-400 font-mono">{{ tdCargoFilter }}</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                @click="tdCargoFilter = 'Todos'"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                :class="[
                  tdCargoFilter === 'Todos'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                Todos ({{ auditTable.rows.length }})
              </button>
              <button
                v-for="c in ['GESTOR VENTAS', 'SUPERVISOR PT', 'SUPERVISOR']"
                :key="c"
                type="button"
                @click="tdCargoFilter = c"
                class="px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
                :class="[
                  tdCargoFilter === c
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                ]"
              >
                <span>{{ c }}</span>
                <span class="text-[9px] opacity-75 font-mono">({{ cargoCounts[c] || 0 }})</span>
              </button>
            </div>
          </div>

          <!-- 3. Segmentador NOMBRE (Capture 1: Buscador y Filtro por Colaborador) -->
          <div class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-2 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-purple-500" />
                Nombre del Gestor
              </span>
              <span v-if="tdNombreFilter" class="text-[10px] text-purple-600 dark:text-purple-400 font-bold">Activo</span>
            </div>
            <div class="relative">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                v-model="tdNombreFilter"
                type="text"
                placeholder="Filtrar por gestor..."
                class="w-full pl-8 pr-7 py-1 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
              />
              <button
                v-if="tdNombreFilter"
                type="button"
                @click="tdNombreFilter = ''"
                class="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
              >
                <X class="w-3 h-3" />
              </button>
            </div>
            <div class="text-[10px] text-zinc-400 truncate">
              Ej: "Alan", "Paola", "Michael", "Hans"...
            </div>
          </div>

          <!-- 4. Segmentador SEMÁFORO & ORDEN (Creatividad solicitada por usuario) -->
          <div class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-2 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-amber-500" />
                Semáforo & Orden
              </span>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                @click="tdSemaforoFilter = 'todos'"
                class="px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer text-center"
                :class="tdSemaforoFilter === 'todos' ? 'bg-zinc-800 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'"
              >
                Todos ({{ semaforoCounts.total }})
              </button>
              <button
                type="button"
                @click="tdSemaforoFilter = 'optimo'"
                class="px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                :class="tdSemaforoFilter === 'optimo' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'"
              >
                <span>🟢 ≥83%</span>
                <span class="font-mono text-[9px]">({{ semaforoCounts.optimo }})</span>
              </button>
              <button
                type="button"
                @click="tdSemaforoFilter = 'alerta'"
                class="px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                :class="tdSemaforoFilter === 'alerta' ? 'bg-amber-500 text-white' : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'"
              >
                <span>🟡 73-82.9%</span>
                <span class="font-mono text-[9px]">({{ semaforoCounts.alerta }})</span>
              </button>
              <button
                type="button"
                @click="tdSemaforoFilter = 'critico'"
                class="px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                :class="tdSemaforoFilter === 'critico' ? 'bg-rose-600 text-white' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'"
              >
                <span>🔴 &lt;73%</span>
                <span class="font-mono text-[9px]">({{ semaforoCounts.critico }})</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Barra inferior de utilidades del Slicer -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between text-xs pt-1 text-zinc-500 gap-2 border-t border-zinc-100 dark:border-zinc-800">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">Ordenación:</span>
            <button
              type="button"
              @click="tdSortBy = 'cump_desc'"
              class="px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors"
              :class="tdSortBy === 'cump_desc' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-400/40' : 'text-zinc-500 hover:text-zinc-800'"
            >
              Mayor % a Menor (Excel Oficial)
            </button>
            <button
              type="button"
              @click="tdSortBy = 'alpha'"
              class="px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors"
              :class="tdSortBy === 'alpha' ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-400/40' : 'text-zinc-500 hover:text-zinc-800'"
            >
              Alfabético A-Z
            </button>
          </div>

          <button
            type="button"
            @click="toggleAllZones"
            class="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-bold cursor-pointer flex items-center gap-1 self-end sm:self-auto"
          >
            <ChevronDown v-if="allZonesCollapsed" class="w-3.5 h-3.5" />
            <ChevronRight v-else class="w-3.5 h-3.5" />
            <span>{{ allZonesCollapsed ? 'Expandir todas las zonas' : 'Colapsar todas las zonas' }}</span>
          </button>
        </div>
      </div>

      <!-- Tabla Dinámica Estilo Pivot (TD Gestor) - Idéntico a Capture 1 -->
      <div class="inspira-card overflow-hidden shadow-xl border border-zinc-200 dark:border-zinc-800">
        <div class="px-4 py-3 bg-[#365F26] text-white text-xs font-bold flex items-center justify-between shadow-sm">
          <div class="flex items-center gap-2.5">
            <Layers class="w-4 h-4 text-emerald-200" />
            <span class="text-sm tracking-wide">Pestaña Oficial: TD Gestor • Porcentajes de Cumplimiento por Zona</span>
          </div>
          <span class="text-[11px] text-emerald-100 font-mono bg-white/10 px-2.5 py-0.5 rounded-full">
            Regla de Semáforos: 🟢 ≥ 83% | 🟡 73% - 82.9% | 🔴 &lt; 73%
          </span>
        </div>

        <div class="overflow-x-auto max-h-[650px] relative scrollbar-thin">
          <table class="w-full text-xs border-collapse">
            <thead class="sticky top-0 z-20 shadow-md">
              <tr class="bg-[#365F26] text-white font-extrabold text-[11px]">
                <th class="py-2.5 px-3 text-left sticky left-0 z-30 bg-[#365F26] border-r border-[#2C4D1F] min-w-[130px]">
                  Zona
                </th>
                <th class="py-2.5 px-3 text-left border-r border-[#2C4D1F] min-w-[260px]">
                  NOMBRE
                </th>
                <th class="py-2 px-2 text-center border-r border-[#2C4D1F] min-w-[110px]">cumpl de % Cump sem 1</th>
                <th class="py-2 px-2 text-center border-r border-[#2C4D1F] min-w-[110px]">Cumpl de % Cump sem 2</th>
                <th class="py-2 px-2 text-center border-r border-[#2C4D1F] min-w-[110px]">Cumpl de % Cump sem 3</th>
                <th class="py-2 px-2 text-center border-r border-[#2C4D1F] min-w-[110px]">Cumpl de % Cump sem 4</th>
                <th class="py-2 px-2 text-center border-r border-[#2C4D1F] min-w-[110px]">Cumplo de % Cump sem 5</th>
                <th class="py-2 px-3 text-center bg-[#28481C] min-w-[140px]">
                  Cumpl de CUMPLIMIENTO MENSUAL
                </th>
              </tr>
            </thead>

            <tbody class="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 font-mono text-[11px]">
              <template v-for="group in tdTable.groups" :key="group.zona">
                <!-- Fila de Encabezado de Zona (Click para expandir/colapsar) -->
                <tr
                  @click="toggleZone(group.zona)"
                  class="bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 cursor-pointer transition-colors border-t-2 border-emerald-300 dark:border-emerald-800 font-bold"
                >
                  <td class="py-2.5 px-3 text-left font-sans font-extrabold text-emerald-950 dark:text-emerald-100 sticky left-0 z-10 bg-inherit flex items-center gap-1.5">
                    <ChevronDown v-if="!collapsedZones.has(group.zona)" class="w-3.5 h-3.5 text-emerald-700" />
                    <ChevronRight v-else class="w-3.5 h-3.5 text-emerald-500" />
                    <span>{{ group.zona }}</span>
                  </td>
                  <td class="py-2.5 px-3 text-left font-sans text-xs text-emerald-800 dark:text-emerald-200">
                    {{ group.gestores.length }} colaboradores registrados
                  </td>
                  <!-- Semáforos en la cabecera de la zona -->
                  <td class="py-2 px-2 text-center">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem1Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem1Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                        {{ group.avgSem1Pct >= 0.84 ? '✓' : group.avgSem1Pct >= 0.73 ? '!' : '✕' }}
                      </span>
                      <span class="font-bold text-xs">{{ (group.avgSem1Pct * 100).toFixed(1) }}%</span>
                    </div>
                  </td>
                  <td class="py-2 px-2 text-center">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem2Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem2Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                        {{ group.avgSem2Pct >= 0.84 ? '✓' : group.avgSem2Pct >= 0.73 ? '!' : '✕' }}
                      </span>
                      <span class="font-bold text-xs">{{ (group.avgSem2Pct * 100).toFixed(1) }}%</span>
                    </div>
                  </td>
                  <td class="py-2 px-2 text-center">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem3Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem3Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                        {{ group.avgSem3Pct >= 0.84 ? '✓' : group.avgSem3Pct >= 0.73 ? '!' : '✕' }}
                      </span>
                      <span class="font-bold text-xs">{{ (group.avgSem3Pct * 100).toFixed(1) }}%</span>
                    </div>
                  </td>
                  <td class="py-2 px-2 text-center">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem4Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem4Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                        {{ group.avgSem4Pct >= 0.84 ? '✓' : group.avgSem4Pct >= 0.73 ? '!' : '✕' }}
                      </span>
                      <span class="font-bold text-xs">{{ (group.avgSem4Pct * 100).toFixed(1) }}%</span>
                    </div>
                  </td>
                  <td class="py-2 px-2 text-center">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem5Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem5Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                        {{ group.avgSem5Pct >= 0.84 ? '✓' : group.avgSem5Pct >= 0.73 ? '!' : '✕' }}
                      </span>
                      <span class="font-bold text-xs">{{ (group.avgSem5Pct * 100).toFixed(1) }}%</span>
                    </div>
                  </td>
                  <td class="py-2 px-3 text-center bg-emerald-100/60 dark:bg-emerald-950/60">
                    <div class="inline-flex items-center justify-center gap-1.5">
                      <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgCumplimientoMensual >= 0.84 ? 'bg-emerald-600' : group.avgCumplimientoMensual >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                        {{ group.avgCumplimientoMensual >= 0.84 ? '✓' : group.avgCumplimientoMensual >= 0.73 ? '!' : '✕' }}
                      </span>
                      <span class="font-extrabold text-xs text-emerald-950 dark:text-emerald-100">{{ (group.avgCumplimientoMensual * 100).toFixed(1) }}%</span>
                    </div>
                  </td>
                </tr>

                <!-- Filas de Gestores dentro de la Zona (si no está colapsada) -->
                <template v-if="!collapsedZones.has(group.zona)">
                  <tr
                    v-for="g in group.gestores"
                    :key="g.usuario"
                    class="hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors"
                  >
                    <td class="py-2 px-3 text-left sticky left-0 z-10 bg-inherit border-r border-zinc-200 dark:border-zinc-800 text-zinc-400">
                      <!-- Celda vacía para jerarquía como en Excel -->
                    </td>
                    <td class="py-2 px-3 text-left font-sans font-medium text-zinc-900 dark:text-zinc-100 border-r border-zinc-200 dark:border-zinc-800">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-semibold">{{ g.nombreCompleto }}</span>
                        <span class="text-[9px] text-zinc-400 font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">{{ g.cargo }}</span>
                      </div>
                    </td>

                    <!-- Sem 1 con Semáforo -->
                    <td class="py-2 px-2 text-center border-r border-zinc-200/50 dark:border-zinc-800/50">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="g.sem1.pct >= 0.84 ? 'bg-emerald-600' : g.sem1.pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ g.sem1.pct >= 0.84 ? '✓' : g.sem1.pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (g.sem1.pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>

                    <!-- Sem 2 con Semáforo -->
                    <td class="py-2 px-2 text-center border-r border-zinc-200/50 dark:border-zinc-800/50">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="g.sem2.pct >= 0.84 ? 'bg-emerald-600' : g.sem2.pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ g.sem2.pct >= 0.84 ? '✓' : g.sem2.pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (g.sem2.pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>

                    <!-- Sem 3 con Semáforo -->
                    <td class="py-2 px-2 text-center border-r border-zinc-200/50 dark:border-zinc-800/50">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="g.sem3.pct >= 0.84 ? 'bg-emerald-600' : g.sem3.pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ g.sem3.pct >= 0.84 ? '✓' : g.sem3.pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (g.sem3.pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>

                    <!-- Sem 4 con Semáforo -->
                    <td class="py-2 px-2 text-center border-r border-zinc-200/50 dark:border-zinc-800/50">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="g.sem4.pct >= 0.84 ? 'bg-emerald-600' : g.sem4.pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ g.sem4.pct >= 0.84 ? '✓' : g.sem4.pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (g.sem4.pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>

                    <!-- Sem 5 con Semáforo -->
                    <td class="py-2 px-2 text-center border-r border-zinc-200/50 dark:border-zinc-800/50">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="g.sem5.pct >= 0.84 ? 'bg-emerald-600' : g.sem5.pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ g.sem5.pct >= 0.84 ? '✓' : g.sem5.pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (g.sem5.pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>

                    <!-- Mensual con Semáforo -->
                    <td class="py-2 px-3 text-center border-l border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="g.cumplimientoMensual >= 0.84 ? 'bg-emerald-600' : g.cumplimientoMensual >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ g.cumplimientoMensual >= 0.84 ? '✓' : g.cumplimientoMensual >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-extrabold text-xs" :class="g.cumplimientoMensual >= 0.84 ? 'text-emerald-700 dark:text-emerald-300' : g.cumplimientoMensual >= 0.73 ? 'text-amber-700 dark:text-amber-300' : 'text-rose-700 dark:text-rose-300'">
                          {{ (g.cumplimientoMensual * 100).toFixed(1) }}%
                        </span>
                      </div>
                    </td>
                  </tr>

                  <!-- Fila de Subtotal Oficial de la Zona (Idéntico a Capture 1) -->
                  <tr class="bg-[#E2EFDA] dark:bg-[#1C3317] font-bold text-[#274E13] dark:text-[#A9D18E] border-b-2 border-emerald-300 dark:border-emerald-800">
                    <td class="py-2.5 px-3 text-left sticky left-0 z-10 bg-inherit uppercase tracking-wide">
                      {{ group.zona }} Total
                    </td>
                    <td class="py-2.5 px-3 text-left font-sans text-xs italic">
                      Subtotal promedio ({{ group.gestores.length }} colaboradores)
                    </td>
                    <td class="py-2 px-2 text-center border-r border-emerald-200 dark:border-emerald-900">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem1Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem1Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ group.avgSem1Pct >= 0.84 ? '✓' : group.avgSem1Pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (group.avgSem1Pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>
                    <td class="py-2 px-2 text-center border-r border-emerald-200 dark:border-emerald-900">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem2Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem2Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ group.avgSem2Pct >= 0.84 ? '✓' : group.avgSem2Pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (group.avgSem2Pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>
                    <td class="py-2 px-2 text-center border-r border-emerald-200 dark:border-emerald-900">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem3Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem3Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ group.avgSem3Pct >= 0.84 ? '✓' : group.avgSem3Pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (group.avgSem3Pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>
                    <td class="py-2 px-2 text-center border-r border-emerald-200 dark:border-emerald-900">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem4Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem4Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ group.avgSem4Pct >= 0.84 ? '✓' : group.avgSem4Pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (group.avgSem4Pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>
                    <td class="py-2 px-2 text-center border-r border-emerald-200 dark:border-emerald-900">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgSem5Pct >= 0.84 ? 'bg-emerald-600' : group.avgSem5Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ group.avgSem5Pct >= 0.84 ? '✓' : group.avgSem5Pct >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-bold">{{ (group.avgSem5Pct * 100).toFixed(1) }}%</span>
                      </div>
                    </td>
                    <td class="py-2 px-3 text-center border-l border-emerald-200 dark:border-emerald-900">
                      <div class="inline-flex items-center justify-center gap-1.5">
                        <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="group.avgCumplimientoMensual >= 0.84 ? 'bg-emerald-600' : group.avgCumplimientoMensual >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                          {{ group.avgCumplimientoMensual >= 0.84 ? '✓' : group.avgCumplimientoMensual >= 0.73 ? '!' : '✕' }}
                        </span>
                        <span class="font-extrabold text-xs">{{ (group.avgCumplimientoMensual * 100).toFixed(1) }}%</span>
                      </div>
                    </td>
                  </tr>
                </template>
              </template>

              <tr v-if="tdTable.groups.length === 0">
                <td colspan="8" class="py-12 text-center text-zinc-400 font-sans">
                  No se encontraron datos que coincidan con los filtros seleccionados.
                </td>
              </tr>
            </tbody>

            <!-- Fila Oficial de Total General (Grand Total) -->
            <tfoot class="sticky bottom-0 z-20 shadow-inner">
              <tr class="bg-zinc-900 text-white font-extrabold font-mono text-[12px] border-t-2 border-emerald-500">
                <td class="py-3 px-3 text-left sticky left-0 z-30 bg-zinc-900 border-r border-zinc-800 uppercase tracking-wider">
                  Grand Total
                </td>
                <td class="py-3 px-3 text-left font-sans text-xs text-zinc-300 italic border-r border-zinc-800">
                  Consolidado nacional ({{ tdTable.grandTotal.totalGestores }} gestores)
                </td>
                <td class="py-3 px-2 text-center border-r border-zinc-800">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="tdTable.grandTotal.avgSem1Pct >= 0.84 ? 'bg-emerald-600' : tdTable.grandTotal.avgSem1Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                      {{ tdTable.grandTotal.avgSem1Pct >= 0.84 ? '✓' : tdTable.grandTotal.avgSem1Pct >= 0.73 ? '!' : '✕' }}
                    </span>
                    <span class="font-bold">{{ (tdTable.grandTotal.avgSem1Pct * 100).toFixed(1) }}%</span>
                  </div>
                </td>
                <td class="py-3 px-2 text-center border-r border-zinc-800">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="tdTable.grandTotal.avgSem2Pct >= 0.84 ? 'bg-emerald-600' : tdTable.grandTotal.avgSem2Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                      {{ tdTable.grandTotal.avgSem2Pct >= 0.84 ? '✓' : tdTable.grandTotal.avgSem2Pct >= 0.73 ? '!' : '✕' }}
                    </span>
                    <span class="font-bold">{{ (tdTable.grandTotal.avgSem2Pct * 100).toFixed(1) }}%</span>
                  </div>
                </td>
                <td class="py-3 px-2 text-center border-r border-zinc-800">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="tdTable.grandTotal.avgSem3Pct >= 0.84 ? 'bg-emerald-600' : tdTable.grandTotal.avgSem3Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                      {{ tdTable.grandTotal.avgSem3Pct >= 0.84 ? '✓' : tdTable.grandTotal.avgSem3Pct >= 0.73 ? '!' : '✕' }}
                    </span>
                    <span class="font-bold">{{ (tdTable.grandTotal.avgSem3Pct * 100).toFixed(1) }}%</span>
                  </div>
                </td>
                <td class="py-3 px-2 text-center border-r border-zinc-800">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="tdTable.grandTotal.avgSem4Pct >= 0.84 ? 'bg-emerald-600' : tdTable.grandTotal.avgSem4Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                      {{ tdTable.grandTotal.avgSem4Pct >= 0.84 ? '✓' : tdTable.grandTotal.avgSem4Pct >= 0.73 ? '!' : '✕' }}
                    </span>
                    <span class="font-bold">{{ (tdTable.grandTotal.avgSem4Pct * 100).toFixed(1) }}%</span>
                  </div>
                </td>
                <td class="py-3 px-2 text-center border-r border-zinc-800">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="tdTable.grandTotal.avgSem5Pct >= 0.84 ? 'bg-emerald-600' : tdTable.grandTotal.avgSem5Pct >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                      {{ tdTable.grandTotal.avgSem5Pct >= 0.84 ? '✓' : tdTable.grandTotal.avgSem5Pct >= 0.73 ? '!' : '✕' }}
                    </span>
                    <span class="font-bold">{{ (tdTable.grandTotal.avgSem5Pct * 100).toFixed(1) }}%</span>
                  </div>
                </td>
                <td class="py-3 px-3 text-center bg-zinc-950 border-l border-zinc-800">
                  <div class="inline-flex items-center justify-center gap-1.5">
                    <span class="w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px] font-bold shrink-0" :class="tdTable.grandTotal.avgCumplimientoMensual >= 0.84 ? 'bg-emerald-600' : tdTable.grandTotal.avgCumplimientoMensual >= 0.73 ? 'bg-amber-500' : 'bg-rose-600'">
                      {{ tdTable.grandTotal.avgCumplimientoMensual >= 0.84 ? '✓' : tdTable.grandTotal.avgCumplimientoMensual >= 0.73 ? '!' : '✕' }}
                    </span>
                    <span class="font-extrabold text-sm text-emerald-400">{{ (tdTable.grandTotal.avgCumplimientoMensual * 100).toFixed(1) }}%</span>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- MODAL DE CONFIGURACIÓN DE DÍA 31 Y COBERTURAS                             -->
    <!-- ========================================================================= -->
    <transition name="fade">
      <div
        v-if="showConfigModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-sm p-4"
      >
        <div class="inspira-card max-w-2xl w-full p-6 space-y-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl rounded-2xl max-h-[90vh] flex flex-col">
          <div class="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <h4 class="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Settings class="w-4 h-4 text-blue-500" />
                <span>Configurar Día 31 &amp; Coberturas Semanales</span>
              </h4>
              <p class="text-xs text-zinc-500 mt-0.5">
                Valores base aplicados a la Semana 1 y metas por gestor. Los cambios se recalculan en tiempo real.
              </p>
            </div>
            <button
              type="button"
              @click="showConfigModal = false"
              class="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-1"
            >
              <X class="w-5 h-5" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
            <div class="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-300 flex items-center justify-between">
              <span>Valores preconfigurados según el archivo maestro <strong>Team Core del 01 al 30 de sept.xlsx</strong>.</span>
              <button
                type="button"
                @click="resetConfigToDefaults"
                class="px-2.5 py-1 text-xs font-bold rounded-lg bg-white dark:bg-zinc-800 border border-blue-300 text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
              >
                Restaurar Defaults
              </button>
            </div>

            <table class="w-full text-xs">
              <thead class="sticky top-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold">
                <tr>
                  <th class="py-2 px-3 text-left rounded-l-lg">Gestor</th>
                  <th class="py-2 px-2 text-left">Zona</th>
                  <th class="py-2 px-2 text-center">Día 31 Ago</th>
                  <th class="py-2 px-2 text-center rounded-r-lg">Meta Cob/Sem</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr v-for="g in auditTable.rows" :key="g.usuario">
                  <td class="py-2 px-3 font-medium text-zinc-900 dark:text-zinc-100">
                    {{ g.nombreCompleto }}
                  </td>
                  <td class="py-2 px-2 text-zinc-500">{{ g.zona }}</td>
                  <td class="py-2 px-2 text-center">
                    <input
                      v-model.number="custom31Values[g.usuario]"
                      type="number"
                      min="0"
                      max="100"
                      class="w-16 text-center py-1 px-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded font-mono font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </td>
                  <td class="py-2 px-2 text-center">
                    <input
                      v-model.number="customCobValues[g.usuario]"
                      type="number"
                      min="1"
                      max="100"
                      class="w-16 text-center py-1 px-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded font-mono font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
            <button
              type="button"
              @click="showConfigModal = false"
              class="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white cursor-pointer shadow"
            >
              Aplicar y Cerrar
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Modal para Agregar Columna(s) de Visitas -->
    <MatrixAddColumnModal
      v-if="showAddColumnModal"
      :total-collabs="workingData.rows.length"
      :existing-dates-raw="workingData.datesRaw"
      @close="showAddColumnModal = false"
      @add-columns="handleAddColumns"
    />

    <!-- Modal Asistente para Pegar desde Excel -->
    <MatrixPasteModal
      v-if="showPasteModal"
      :rows="workingData.rows"
      :existing-dates-formatted="workingData.datesFormatted"
      :existing-dates-raw="workingData.datesRaw"
      :default-target-col-index="pasteTargetColIndex"
      @close="showPasteModal = false"
      @apply-paste="handleApplyPaste"
    />

    <!-- Modal Drill-Down Interactivo -->
    <TeamCoreDrillDownModal
      :show="gestorDrill.show"
      :title="gestorDrill.title"
      :period-label="operationalCalendarInfo.monthYear"
      :avg-pct="gestorDrill.avgPct"
      :columns="gestorDrillColumns"
      :rows="gestorDrill.rows"
      @close="gestorDrill.show = false"
    />

    <!-- Modal Supabase Cloud (Guardar / Histórico / Comparar) -->
    <TeamCoreCloudModal
      :show="showCloudModal"
      report-type="gestores"
      :save-payload="cloudSavePayload"
      @close="showCloudModal = false"
      @load-matrix="onLoadMatrixFromCloud"
    />

    <!-- Modal Gestor de Datos Maestros & Asistencias (Persistente en SQLite) -->
    <GestoresMasterModal
      :show="showMasterModal"
      :workers="masterCatalog"
      :attendance="attendanceMap"
      :active-dates="auditTable.monthDays"
      @close="showMasterModal = false"
      @save="handleSaveMasterAndAttendance"
    />

    <!-- Modal Rápido para Renombrar Etiqueta de Columna -->
    <div
      v-if="editingColumnName"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm animate-fade-in"
    >
      <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-sm w-full space-y-4">
        <div class="flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
          <Edit2 class="w-4 h-4 text-blue-500" />
          <h4 class="text-sm font-bold">Renombrar Etiqueta de Fecha</h4>
        </div>
        <div class="space-y-1.5">
          <label class="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
            Nombre visible en la cabecera:
          </label>
          <input
            v-model="editingColumnName.tempName"
            type="text"
            class="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-900 dark:text-zinc-100 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            @keyup.enter="saveRenameColumn"
          />
        </div>
        <div class="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            @click="editingColumnName = null"
            class="px-3 py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            @click="saveRenameColumn"
            class="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors shadow-sm"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>

    <!-- Notificación Toast Flotante Dinámica -->
    <transition name="slide-fade">
      <div
        v-if="toastMessage"
        class="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-zinc-900 text-white border border-zinc-700 shadow-2xl text-xs font-medium font-sans animate-fade-in"
      >
        <Sparkles class="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{{ toastMessage }}</span>
        <button
          type="button"
          @click="toastMessage = null"
          class="ml-2 text-zinc-400 hover:text-white"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch, nextTick, onMounted } from 'vue'
import {
  CheckCircle2,
  Calendar,
  Copy,
  Check,
  FileSpreadsheet,
  RotateCcw,
  Target,
  Users,
  Activity,
  Trophy,
  Flame,
  Search,
  X,
  Table as TableIcon,
  Loader2,
  BarChart3,
  Layers,
  DollarSign,
  Award,
  AlertCircle,
  Settings,
  ChevronDown,
  ChevronRight,
  Download,
  Plus,
  ClipboardPaste,
  Edit2,
  Trash2,
  Sparkles,
  Undo2,
  CheckCheck,
  Info,
  Clipboard,
  ArrowRight,
  XCircle,
  SlidersHorizontal,
  Filter,
  Database
} from 'lucide-vue-next'
import {
  useTeamCoreProcessor,
  getTrafficLightStatus,
  normalizePersonKey,
  type TeamCoreTransformedTable,
  type TrafficLightInfo,
  type GestorAuditRow
} from '~/composables/useTeamCoreProcessor'
import {
  addColumnToMatrix,
  removeColumnFromMatrix,
  renameColumnInMatrix,
  updateCellValue,
  pasteBlockIntoMatrix,
  recalculateMatrix,
  cleanName,
  findCollabMatch
} from '~/composables/useTeamCoreMatrixEditor'
import MatrixAddColumnModal from './MatrixAddColumnModal.vue'
import MatrixPasteModal from './MatrixPasteModal.vue'
import GestoresMasterModal from './GestoresMasterModal.vue'
import TeamCoreCloudModal, { type CloudSavePayload } from './TeamCoreCloudModal.vue'
import TeamCoreDrillDownModal, { type DrillDownColumn } from './TeamCoreDrillDownModal.vue'
import {
  GESTORES_MASTER_CATALOG,
  type GestorMasterItem,
  type GestorAttendanceMap
} from '~/utils/gestoresMaster'

const props = defineProps<{
  transformedData: TeamCoreTransformedTable
  activeTabExternal?: 'data' | 'gestores' | 'td'
}>()

const emit = defineEmits<{
  (e: 'edit-range'): void
  (e: 'reset'): void
  (e: 'tab-change', tab: 'data' | 'gestores' | 'td'): void
}>()

const {
  exportTeamCoreToExcel,
  exportFullTeamCoreWorkbook,
  exportGestoresAuditToExcel,
  exportTdGestorToExcel,
  copyTeamCoreToClipboard,
  copyGestoresAuditToClipboard,
  copyTdGestorToClipboard,
  calculateGestoresAudit,
  calculateTdGestor
} = useTeamCoreProcessor()

// =========================================================================
// ESTADO REACTIVO DINÁMICO DE LA MATRIZ (Permite edición, columnas y paste)
// =========================================================================
const workingData = ref<TeamCoreTransformedTable>(JSON.parse(JSON.stringify(props.transformedData)))
const manualColumns = ref<Set<string>>(new Set())
const isModified = ref(false)

// Sincronizar si el prop externo cambia (por ej. ajuste de rango de fechas)
watch(
  () => props.transformedData,
  (newVal) => {
    workingData.value = JSON.parse(JSON.stringify(newVal))
    manualColumns.value.clear()
    isModified.value = false
  },
  { deep: true }
)

// Modales y herramientas
const showAddColumnModal = ref(false)
const showPasteModal = ref(false)
const pasteTargetColIndex = ref<number | undefined>(undefined)
const editingColumnName = ref<{ index: number; currentName: string; tempName: string } | null>(null)

// Selección y Edición Celda por Celda
const selectedCell = ref<{ r: number; c: number } | null>(null)
const editingCell = ref<{ rowIndex: number; colIndex: number; tempValue: number } | null>(null)
const inlineInputRef = ref<HTMLInputElement | null>(null)

// Notificaciones Toast Flotantes
const toastMessage = ref<string | null>(null)
let toastTimer: any = null
const showToast = (msg: string) => {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 3500)
}

// Estado de la Pestaña Activa ('data' | 'gestores' | 'td') sincronizado con el stepper
const activeTab = ref<'data' | 'gestores' | 'td'>(props.activeTabExternal || 'data')

watch(
  () => props.activeTabExternal,
  (val) => {
    if (val && val !== activeTab.value) activeTab.value = val
  }
)

watch(activeTab, (val) => {
  emit('tab-change', val)
})

// Búsqueda y Filtros
const searchQuery = ref('')
const gestorSearch = ref('')
const selectedZona = ref('Todas')
const selectedCargo = ref('Todos')
const selectedBonoTier = ref('Todos')

// Filtros y Segmentadores de Datos para TD Gestor (Estilo Excel Slicers)
const tdCargoFilter = ref('Todos')
const tdZonaFilter = ref('Todas')
const tdNombreFilter = ref('')
const tdSemaforoFilter = ref<'todos' | 'optimo' | 'alerta' | 'critico'>('todos')
const tdSortBy = ref<'cump_desc' | 'alpha'>('cump_desc')
const collapsedZones = ref<Set<string>>(new Set())

// Modo de visualización de la pestaña Gestores ('excel' para columnas continuas como el archivo Excel original, 'semanal' para agrupado)
const gestoresViewMode = ref<'excel' | 'semanal'>('excel')

// Catálogo Maestro Editable y Persistente + Asistencias/Inasistencias
const showMasterModal = ref(false)
const showCloudModal = ref(false)
const selectedGestorUsuarios = ref<Set<string>>(new Set())

const toggleSelectGestor = (u: string) => {
  if (selectedGestorUsuarios.value.has(u)) selectedGestorUsuarios.value.delete(u)
  else selectedGestorUsuarios.value.add(u)
}

const deleteSelectedGestores = async () => {
  const count = selectedGestorUsuarios.value.size
  if (count === 0) return
  if (!confirm(`¿Eliminar ${count} gestor(es) seleccionados? Se sincronizará con Supabase.`)) return
  masterCatalog.value = masterCatalog.value.filter(m => !selectedGestorUsuarios.value.has(m.usuario))
  selectedGestorUsuarios.value.clear()
  await persistMasterCatalog(masterCatalog.value)
  showToast(`🗑️ ${count} gestor(es) eliminados`)
}

const topCriticosGestores = computed(() => {
  return [...auditTable.value.rows].sort((a, b) => a.cumplimientoMensual - b.cumplimientoMensual).slice(0, 5)
})

const gestorDrill = reactive({
  show: false,
  title: '',
  avgPct: 0,
  rows: [] as Array<Record<string, any>>
})

const gestorDrillColumns: DrillDownColumn[] = [
  { key: 'semana', label: 'Bloque' },
  { key: 'meta', label: 'Meta / Cob.', align: 'center' },
  { key: 'real', label: 'Realizadas', align: 'center' },
  { key: 'pct', label: '% Cumpl.', align: 'center', isPct: true }
]

const openGestorDrillDown = (g: GestorAuditRow) => {
  gestorDrill.title = `${g.nombreCompleto} (${g.zona} — ${g.cargo})`
  gestorDrill.avgPct = g.cumplimientoMensual
  gestorDrill.rows = [
    { semana: 'Semana 1', meta: g.sem1.cob, real: g.sem1.real, pct: g.sem1.pct },
    { semana: 'Semana 2', meta: g.sem2.cob, real: g.sem2.real, pct: g.sem2.pct },
    { semana: 'Semana 3', meta: g.sem3.cob, real: g.sem3.real, pct: g.sem3.pct },
    { semana: 'Semana 4', meta: g.sem4.cob, real: g.sem4.real, pct: g.sem4.pct },
    { semana: 'Semana 5', meta: g.sem5.cob, real: g.sem5.real, pct: g.sem5.pct },
    { semana: 'TOTAL MENSUAL', meta: g.totalCob, real: g.totalReal, pct: g.cumplimientoMensual }
  ]
  gestorDrill.show = true
}
const gestoresInlineEdit = ref(false)
const showQuickAddGestor = ref(false)
const quickGestor = reactive({
  usuario: '',
  nombreCompleto: '',
  rut: '',
  zona: 'Centro Sur',
  subgerente: '',
  cargo: 'GESTOR VENTAS',
  coberturaSemanal: 15
})
const masterCatalog = ref<GestorMasterItem[]>(JSON.parse(JSON.stringify(GESTORES_MASTER_CATALOG)))
const attendanceMap = ref<GestorAttendanceMap>({})

const persistMasterCatalog = async (catalog: GestorMasterItem[]) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('teamcore_gestores_master_v2', JSON.stringify(catalog))
  }
  try {
    await $fetch('/api/teamcore/master', { method: 'POST', body: { workers: catalog } })
  } catch {}
}

const updateInlineMasterField = async (usuario: string, field: 'zona' | 'cargo' | 'rut' | 'subgerente', value: string) => {
  const target = masterCatalog.value.find(m => m.usuario === usuario)
  if (!target) return
  target[field] = value
  if (field === 'cargo') {
    target.coberturaSem5 = value.trim().toUpperCase() === 'SUPERVISOR PT' ? 5 : target.coberturaSemanal
  }
  masterCatalog.value = [...masterCatalog.value]
  await persistMasterCatalog(masterCatalog.value)
  showToast(`✓ Actualizado ${field} de "${target.nombreCompleto}"`)
}

const updateInlinePrevDay = async (usuario: string, val: number) => {
  const cleanVal = Math.max(0, Number(val) || 0)
  custom31Values[usuario] = cleanVal
  const target = masterCatalog.value.find(m => m.usuario === usuario)
  if (target) {
    target.val31Aug = cleanVal
    await persistMasterCatalog(masterCatalog.value)
  }
}

const updateInlineGestorDay = (row: GestorAuditRow, dIdx: number, val: number) => {
  const cleanVal = Math.max(0, Number(val) || 0)
  const keys = [
    normalizePersonKey(row.nombreTcore),
    normalizePersonKey(row.nombreCompleto),
    normalizePersonKey(row.usuario)
  ].filter(Boolean)
  let targetRow = workingData.value.rows.find(r => keys.includes(normalizePersonKey(r.nombre)))
  if (!targetRow) {
    targetRow = {
      nombre: row.nombreTcore || row.nombreCompleto,
      values: new Array(workingData.value.datesFormatted.length).fill(0),
      total: 0
    }
    workingData.value.rows.push(targetRow)
  }
  targetRow.values[dIdx] = cleanVal
  recalculateMatrix(workingData.value)
  workingData.value = { ...workingData.value }
  isModified.value = true
}

const deleteInlineGestor = async (usuario: string) => {
  if (!confirm(`¿Eliminar al gestor "${usuario}"? Se recalcularán Gestores y TD Gestor.`)) return
  masterCatalog.value = masterCatalog.value.filter(m => m.usuario !== usuario)
  await persistMasterCatalog(masterCatalog.value)
  showToast(`🗑️ Gestor "${usuario}" eliminado`)
}

const confirmQuickAddGestor = async () => {
  if (!quickGestor.usuario.trim() || !quickGestor.nombreCompleto.trim()) {
    showToast('⚠️ Ingresa al menos Usuario y Nombre Completo')
    return
  }
  const u = quickGestor.usuario.trim()
  if (masterCatalog.value.some(m => m.usuario.toLowerCase() === u.toLowerCase())) {
    showToast(`⚠️ El usuario "${u}" ya existe`)
    return
  }
  const cob = Number(quickGestor.coberturaSemanal) || 10
  masterCatalog.value = [
    ...masterCatalog.value,
    {
      usuario: u,
      zona: quickGestor.zona,
      subgerente: (quickGestor.subgerente || 'SIN ASIGNAR').trim().toUpperCase(),
      cargo: quickGestor.cargo,
      nombreTcore: quickGestor.nombreCompleto.trim(),
      nombreCompleto: quickGestor.nombreCompleto.trim().toUpperCase(),
      rut: quickGestor.rut.trim(),
      usuario2: `${u}@ccu_cl`,
      coberturaSemanal: cob,
      coberturaSem5: quickGestor.cargo === 'SUPERVISOR PT' ? 5 : cob,
      val31Aug: 0,
      active: true
    }
  ]
  custom31Values[u] = 0
  customCobValues[u] = cob
  await persistMasterCatalog(masterCatalog.value)
  quickGestor.usuario = ''
  quickGestor.nombreCompleto = ''
  quickGestor.rut = ''
  quickGestor.subgerente = ''
  showQuickAddGestor.value = false
  showToast(`✅ Gestor "${u}" agregado y guardado en SQLite`)
}

const operationalCalendarInfo = computed(() => {
  const days = auditTable.value.monthDays
  const prev = auditTable.value.prevMonthDay
  if (!days || days.length === 0) {
    return { monthYear: 'Período activo', firstDayName: 'día', headerRangeLabel: 'Días Calendario Continuos' }
  }
  const firstParts = days[0].isoDate.split('-').map(Number)
  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
  const dayFull = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const firstObj = new Date(firstParts[0], (firstParts[1] || 1) - 1, 1)
  const monthName = monthNames[(firstParts[1] || 1) - 1] || ''
  const year = firstParts[0] || ''
  const firstDayName = dayFull[firstObj.getDay()] || ''
  const startLabel = prev ? `${prev.dayNumber} ${prev.monthShort} + ` : ''
  const endDay = days[days.length - 1]
  return {
    monthYear: `${monthName} ${year}`,
    firstDayName,
    headerRangeLabel: `Días Calendario Continuos (${startLabel}01 al ${String(endDay.dayNumber).padStart(2, '0')} ${endDay.monthShort})`
  }
})

// Configuración personalizada de Día Previo y Coberturas
const showConfigModal = ref(false)
const custom31Values = reactive<Record<string, number>>({})
const customCobValues = reactive<Record<string, number>>({})

const syncCustomDefaultsFromCatalog = (catalog: GestorMasterItem[]) => {
  catalog.forEach(g => {
    custom31Values[g.usuario] = g.val31Aug ?? 0
    customCobValues[g.usuario] = g.coberturaSemanal ?? 20
  })
}

syncCustomDefaultsFromCatalog(masterCatalog.value)

onMounted(async () => {
  try {
    const resMaster: any = await $fetch('/api/teamcore/master')
    if (resMaster?.workers && Array.isArray(resMaster.workers) && resMaster.workers.length > 0) {
      masterCatalog.value = resMaster.workers
      syncCustomDefaultsFromCatalog(masterCatalog.value)
    }
  } catch {
    const cached = typeof window !== 'undefined' ? window.localStorage.getItem('teamcore_gestores_master_v2') : null
    if (cached) {
      try {
        masterCatalog.value = JSON.parse(cached)
        syncCustomDefaultsFromCatalog(masterCatalog.value)
      } catch {}
    }
  }

  try {
    const resAtt: any = await $fetch('/api/teamcore/attendance')
    if (resAtt?.attendance && typeof resAtt.attendance === 'object') {
      attendanceMap.value = resAtt.attendance
    }
  } catch {
    const cachedAtt = typeof window !== 'undefined' ? window.localStorage.getItem('teamcore_gestores_attendance_v1') : null
    if (cachedAtt) {
      try {
        attendanceMap.value = JSON.parse(cachedAtt)
      } catch {}
    }
  }
})

const handleSaveMasterAndAttendance = async (payload: {
  workers: GestorMasterItem[]
  attendance: GestorAttendanceMap
}) => {
  masterCatalog.value = payload.workers
  attendanceMap.value = payload.attendance
  syncCustomDefaultsFromCatalog(payload.workers)
  showMasterModal.value = false

  if (typeof window !== 'undefined') {
    window.localStorage.setItem('teamcore_gestores_master_v2', JSON.stringify(payload.workers))
    window.localStorage.setItem('teamcore_gestores_attendance_v1', JSON.stringify(payload.attendance))
  }

  try {
    await Promise.all([
      $fetch('/api/teamcore/master', { method: 'POST', body: { workers: payload.workers } }),
      $fetch('/api/teamcore/attendance', { method: 'POST', body: { attendance: payload.attendance } })
    ])
    showToast(`✅ Maestros (${payload.workers.length}) y asistencias guardados en SQLite`)
  } catch {
    showToast(`⚠️ Guardado en memoria local (${payload.workers.length} trabajadores)`)
  }
}

const hasCustomConfig = computed(() => {
  return masterCatalog.value.some(
    g => custom31Values[g.usuario] !== (g.val31Aug ?? 0) || customCobValues[g.usuario] !== (g.coberturaSemanal ?? 20)
  )
})

const resetConfigToDefaults = () => {
  syncCustomDefaultsFromCatalog(masterCatalog.value)
}

// Cálculo reactivo de la tabla de Auditoría Semanal & Bonos (Gestores)
// REACCIONA AUTOMÁTICAMENTE a cualquier adición de columnas, cambio en workingData, maestros o asistencia
const auditTable = computed(() => {
  return calculateGestoresAudit(
    workingData.value,
    custom31Values,
    customCobValues,
    masterCatalog.value,
    attendanceMap.value
  )
})

// Cálculo reactivo de la Tabla Dinámica (TD Gestor) con soporte para búsqueda de nombre, semáforo y orden
const tdTable = computed(() => {
  return calculateTdGestor(
    auditTable.value.rows,
    tdCargoFilter.value,
    tdZonaFilter.value,
    tdNombreFilter.value,
    tdSemaforoFilter.value,
    tdSortBy.value
  )
})

// Conteos de gestores para los segmentadores visuales de TD Gestor
const zoneCounts = computed(() => {
  const counts: Record<string, number> = {}
  auditTable.value.rows.forEach(r => {
    counts[r.zona] = (counts[r.zona] || 0) + 1
  })
  return counts
})

const cargoCounts = computed(() => {
  const counts: Record<string, number> = {}
  auditTable.value.rows.forEach(r => {
    counts[r.cargo] = (counts[r.cargo] || 0) + 1
  })
  return counts
})

const semaforoCounts = computed(() => {
  let optimo = 0
  let alerta = 0
  let critico = 0
  auditTable.value.rows.forEach(r => {
    if (r.cumplimientoMensual >= 0.83) optimo++
    else if (r.cumplimientoMensual >= 0.73) alerta++
    else critico++
  })
  return { optimo, alerta, critico, total: auditTable.value.rows.length }
})

const hasActiveTdFilters = computed(() => {
  return (
    tdCargoFilter.value !== 'Todos' ||
    tdZonaFilter.value !== 'Todas' ||
    tdNombreFilter.value.trim() !== '' ||
    tdSemaforoFilter.value !== 'todos' ||
    tdSortBy.value !== 'cump_desc'
  )
})

const resetTdFilters = () => {
  tdCargoFilter.value = 'Todos'
  tdZonaFilter.value = 'Todas'
  tdNombreFilter.value = ''
  tdSemaforoFilter.value = 'todos'
  tdSortBy.value = 'cump_desc'
  showToast('Filtros de TD Gestor restablecidos a valores iniciales')
}

// Filas filtradas de Data Gestores
const filteredDataRows = computed(() => {
  if (!searchQuery.value.trim()) return workingData.value.rows
  const q = searchQuery.value.toLowerCase().trim()
  return workingData.value.rows.filter(r => r.nombre.toLowerCase().includes(q))
})

// Filas filtradas de la pestaña Gestores
const filteredAuditRows = computed(() => {
  let list = auditTable.value.rows

  // Filtro texto
  if (gestorSearch.value.trim()) {
    const q = gestorSearch.value.toLowerCase().trim()
    list = list.filter(r =>
      r.nombreCompleto.toLowerCase().includes(q) ||
      r.nombreTcore.toLowerCase().includes(q) ||
      r.usuario.toLowerCase().includes(q) ||
      r.rut.toLowerCase().includes(q) ||
      r.subgerente.toLowerCase().includes(q)
    )
  }

  // Filtro Zona
  if (selectedZona.value !== 'Todas') {
    list = list.filter(r => r.zona.toLowerCase() === selectedZona.value.toLowerCase())
  }

  // Filtro Cargo
  if (selectedCargo.value !== 'Todos') {
    list = list.filter(r => r.cargo.toLowerCase() === selectedCargo.value.toLowerCase())
  }

  // Filtro Bono
  if (selectedBonoTier.value !== 'Todos') {
    const tierAmount = Number(selectedBonoTier.value)
    list = list.filter(r => r.bonoTeamcore === tierAmount)
  }

  return list
})

// Totales y sumas columna por columna de la pestaña Gestores (calculados dinámicamente sobre filteredAuditRows)
const filteredAuditTotals = computed(() => {
  const rows = filteredAuditRows.value
  const numDays = auditTable.value.monthDays.length

  // Suma día 31 de Agosto
  const sumVal31 = rows.reduce((acc, r) => acc + (r.val31PrevMonth || 0), 0)

  // Suma individual de cada uno de los días del mes
  const dailySums: number[] = new Array(numDays).fill(0)
  rows.forEach(r => {
    r.dailyVisits.forEach((v, dIdx) => {
      if (dIdx < numDays) {
        dailySums[dIdx] += (v || 0)
      }
    })
  })

  // Total acumulado general de visitas realizadas
  const grandTotalVisitas = sumVal31 + dailySums.reduce((acc, curr) => acc + curr, 0)

  // Resumen Semanal Semanas 1 a 5
  const totalCob1 = rows.reduce((acc, r) => acc + (r.sem1.cob || 0), 0)
  const totalReal1 = rows.reduce((acc, r) => acc + (r.sem1.real || 0), 0)
  const avgPct1 = rows.length > 0 ? rows.reduce((acc, r) => acc + (r.sem1.pct || 0), 0) / rows.length : 0

  const totalCob2 = rows.reduce((acc, r) => acc + (r.sem2.cob || 0), 0)
  const totalReal2 = rows.reduce((acc, r) => acc + (r.sem2.real || 0), 0)
  const avgPct2 = rows.length > 0 ? rows.reduce((acc, r) => acc + (r.sem2.pct || 0), 0) / rows.length : 0

  const totalCob3 = rows.reduce((acc, r) => acc + (r.sem3.cob || 0), 0)
  const totalReal3 = rows.reduce((acc, r) => acc + (r.sem3.real || 0), 0)
  const avgPct3 = rows.length > 0 ? rows.reduce((acc, r) => acc + (r.sem3.pct || 0), 0) / rows.length : 0

  const totalCob4 = rows.reduce((acc, r) => acc + (r.sem4.cob || 0), 0)
  const totalReal4 = rows.reduce((acc, r) => acc + (r.sem4.real || 0), 0)
  const avgPct4 = rows.length > 0 ? rows.reduce((acc, r) => acc + (r.sem4.pct || 0), 0) / rows.length : 0

  const totalCob5 = rows.reduce((acc, r) => acc + (r.sem5.cob || 0), 0)
  const totalReal5 = rows.reduce((acc, r) => acc + (r.sem5.real || 0), 0)
  const avgPct5 = rows.length > 0 ? rows.reduce((acc, r) => acc + (r.sem5.pct || 0), 0) / rows.length : 0

  // Cumplimiento mensual promedio y Total Bonos
  const avgCumplimientoMensual = rows.length > 0
    ? rows.reduce((acc, r) => acc + (r.cumplimientoMensual || 0), 0) / rows.length
    : 0
  const totalBono = rows.reduce((acc, r) => acc + (r.bonoTeamcore || 0), 0)

  return {
    sumVal31,
    dailySums,
    grandTotalVisitas,
    totalCob1,
    totalReal1,
    avgPct1,
    totalCob2,
    totalReal2,
    avgPct2,
    totalCob3,
    totalReal3,
    avgPct3,
    totalCob4,
    totalReal4,
    avgPct4,
    totalCob5,
    totalReal5,
    avgPct5,
    avgCumplimientoMensual,
    totalBono
  }
})

// =========================================================================
// MÉTODOS DE EDICIÓN EN LÍNEA Y MANIPULACIÓN DE CELDAS
// =========================================================================
const handleCellClick = (rIdx: number, vIdx: number) => {
  if (editingCell.value && (editingCell.value.rowIndex !== rIdx || editingCell.value.colIndex !== vIdx)) {
    commitCellEdit()
  }
  selectedCell.value = { r: rIdx, c: vIdx }
}

const startEditCell = (rIdx: number, vIdx: number, currentVal: number) => {
  selectedCell.value = { r: rIdx, c: vIdx }
  editingCell.value = {
    rowIndex: rIdx,
    colIndex: vIdx,
    tempValue: currentVal
  }
  nextTick(() => {
    if (inlineInputRef.value) {
      inlineInputRef.value.focus()
      inlineInputRef.value.select()
    }
  })
}

const commitCellEdit = () => {
  if (!editingCell.value) return
  const { rowIndex, colIndex, tempValue } = editingCell.value
  const oldVal = workingData.value.rows[rowIndex].values[colIndex]
  if (tempValue !== oldVal) {
    updateCellValue(workingData.value, rowIndex, colIndex, tempValue)
    isModified.value = true
  }
  editingCell.value = null
}

const cancelCellEdit = () => {
  editingCell.value = null
}

const handleCellKeyDown = (event: KeyboardEvent, rIdx: number, vIdx: number) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    commitCellEdit()
    if (rIdx + 1 < workingData.value.rows.length) {
      startEditCell(rIdx + 1, vIdx, workingData.value.rows[rIdx + 1].values[vIdx])
    }
  } else if (event.key === 'Tab') {
    event.preventDefault()
    commitCellEdit()
    if (vIdx + 1 < workingData.value.datesFormatted.length) {
      startEditCell(rIdx, vIdx + 1, workingData.value.rows[rIdx].values[vIdx + 1])
    }
  } else if (event.key === 'Escape') {
    event.preventDefault()
    cancelCellEdit()
  }
}

// Pegado directo de bloques con Ctrl+V sobre la tabla
const handleTableKeyPaste = (event: ClipboardEvent) => {
  if (activeTab.value !== 'data') return
  const activeEl = document.activeElement
  if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && activeEl !== inlineInputRef.value) {
    return
  }

  const text = event.clipboardData?.getData('text')
  if (!text) return

  const lines = text.trim().split(/\r?\n/).map(l => l.split('\t').map(c => Number(c.replace(/,/g, '.')) || 0))
  if (lines.length === 0) return

  const startR = selectedCell.value ? selectedCell.value.r : 0
  const startC = selectedCell.value ? selectedCell.value.c : 0

  const res = pasteBlockIntoMatrix(workingData.value, startR, startC, lines)
  if (res.cellsUpdated > 0) {
    isModified.value = true
    showToast(`📋 Se pegaron ${res.cellsUpdated} valores desde Excel (${res.rowsAffected} filas)`)
    event.preventDefault()
  }
}

// =========================================================================
// MÉTODOS DE COLUMNAS (AGREGAR, PEGAR DESDE EXCEL, RENOMBRAR, ELIMINAR)
// =========================================================================
const openAddColumnModal = () => {
  showAddColumnModal.value = true
}

const handleAddColumns = (payload: {
  columns: Array<{ date: string; label: string }>
  position: 'chronological' | 'end'
  initialValue: number
}) => {
  payload.columns.forEach(col => {
    const res = addColumnToMatrix(workingData.value, {
      date: col.date,
      formattedName: col.label,
      position: payload.position,
      initialValue: payload.initialValue
    })
    manualColumns.value.add(res.formattedDate)
  })
  workingData.value = { ...workingData.value }
  isModified.value = true
  showAddColumnModal.value = false
  showToast(`✅ ${payload.columns.length} columna(s) agregada(s) con éxito a la matriz`)
}

const openPasteModal = (colIdx?: number) => {
  pasteTargetColIndex.value = colIdx
  showPasteModal.value = true
}

const handleApplyPaste = (payload: {
  destination: 'new_column' | 'existing_column'
  targetColIndex?: number
  newColumn?: {
    date: string
    label: string
    position: 'chronological' | 'end'
  }
  valuesByIndex: number[]
  valuesByCollab: Record<string, number>
  useCollabMatch: boolean
}) => {
  if (payload.destination === 'new_column' && payload.newColumn) {
    const res = addColumnToMatrix(workingData.value, {
      date: payload.newColumn.date,
      formattedName: payload.newColumn.label,
      position: payload.newColumn.position,
      valuesByCollab: payload.useCollabMatch ? payload.valuesByCollab : undefined,
      valuesByIndex: !payload.useCollabMatch ? payload.valuesByIndex : undefined
    })
    manualColumns.value.add(res.formattedDate)
    showToast(`✅ Columna "${res.formattedDate}" creada y poblada con datos de Excel`)
  } else if (payload.destination === 'existing_column' && payload.targetColIndex !== undefined) {
    const colIdx = payload.targetColIndex
    workingData.value.rows.forEach((row, rIdx) => {
      let val = row.values[colIdx]
      if (payload.useCollabMatch && Object.keys(payload.valuesByCollab).length > 0) {
        const match = findCollabMatch(row.nombre, payload.valuesByCollab)
        val = match !== undefined ? match : 0
      } else if (payload.valuesByIndex[rIdx] !== undefined) {
        val = payload.valuesByIndex[rIdx]
      }
      row.values[colIdx] = Number(val) || 0
    })
    recalculateMatrix(workingData.value)
    manualColumns.value.add(workingData.value.datesFormatted[colIdx])
    showToast(`✅ Columna "${workingData.value.datesFormatted[colIdx]}" actualizada con datos de Excel`)
  }
  workingData.value = { ...workingData.value }
  isModified.value = true
  showPasteModal.value = false
}

const handleRemoveColumn = (colIdx: number) => {
  const colName = workingData.value.datesFormatted[colIdx]
  if (confirm(`¿Estás seguro de eliminar la columna "${colName}" de la matriz?`)) {
    removeColumnFromMatrix(workingData.value, colIdx)
    manualColumns.value.delete(colName)
    workingData.value = { ...workingData.value }
    isModified.value = true
    showToast(`🗑️ Columna "${colName}" eliminada`)
  }
}

const handleStartRenameColumn = (colIdx: number) => {
  editingColumnName.value = {
    index: colIdx,
    currentName: workingData.value.datesFormatted[colIdx],
    tempName: workingData.value.datesFormatted[colIdx]
  }
}

const saveRenameColumn = () => {
  if (!editingColumnName.value || !editingColumnName.value.tempName.trim()) return
  const { index, currentName, tempName } = editingColumnName.value
  renameColumnInMatrix(workingData.value, index, tempName)
  if (manualColumns.value.has(currentName)) {
    manualColumns.value.delete(currentName)
    manualColumns.value.add(tempName)
  }
  isModified.value = true
  editingColumnName.value = null
  showToast(`✏️ Columna renombrada a "${tempName}"`)
}

const handleRestoreOriginal = () => {
  if (confirm('¿Deseas restaurar la matriz al estado original del archivo importado? Se revertirán las columnas agregadas y las celdas editadas.')) {
    workingData.value = JSON.parse(JSON.stringify(props.transformedData))
    manualColumns.value.clear()
    isModified.value = false
    selectedCell.value = null
    editingCell.value = null
    showToast('↺ Matriz restaurada al estado original importado')
  }
}

// Interacción con Zonas en TD Gestor
const toggleZone = (zona: string) => {
  if (collapsedZones.value.has(zona)) {
    collapsedZones.value.delete(zona)
  } else {
    collapsedZones.value.add(zona)
  }
}

const allZonesCollapsed = computed(() => {
  return tdTable.value.groups.every(g => collapsedZones.value.has(g.zona))
})

const toggleAllZones = () => {
  if (allZonesCollapsed.value) {
    collapsedZones.value.clear()
  } else {
    tdTable.value.groups.forEach(g => collapsedZones.value.add(g.zona))
  }
}

// Estilos de semáforo de porcentaje
const getPctBadgeClass = (pct: number) => {
  if (pct >= 0.95) return 'text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded'
  if (pct >= 0.90) return 'text-blue-700 dark:text-blue-300 font-bold bg-blue-500/10 px-1.5 py-0.5 rounded'
  if (pct >= 0.85) return 'text-amber-700 dark:text-amber-300 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded'
  return 'text-rose-700 dark:text-rose-400 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded'
}

// Portapapeles y Exportación (Usan workingData para sincronía completa)
const copied = ref(false)
const isExporting = ref(false)

const handleCopy = async () => {
  let ok = false
  if (activeTab.value === 'data') {
    ok = await copyTeamCoreToClipboard(workingData.value)
  } else if (activeTab.value === 'gestores') {
    ok = await copyGestoresAuditToClipboard(auditTable.value)
  } else if (activeTab.value === 'td') {
    ok = await copyTdGestorToClipboard(tdTable.value)
  }

  if (ok) {
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2500)
  }
}

// Exportar libro completo de 3 pestañas con datos actualizados
const handleExportWorkbook = async () => {
  isExporting.value = true
  try {
    await exportFullTeamCoreWorkbook(workingData.value, auditTable.value, tdTable.value)
  } finally {
    isExporting.value = false
  }
}

// Exportar pestaña activa individualmente
const handleExportCurrentTab = async () => {
  isExporting.value = true
  try {
    if (activeTab.value === 'data') {
      await exportTeamCoreToExcel(workingData.value)
    } else if (activeTab.value === 'gestores') {
      await exportGestoresAuditToExcel(auditTable.value)
    } else if (activeTab.value === 'td') {
      await exportTdGestorToExcel(tdTable.value)
    }
  } finally {
    isExporting.value = false
  }
}

const cloudSavePayload = computed<CloudSavePayload>(() => {
  const dates = workingData.value.datesRaw || []
  const periodStart = dates[0] || new Date().toISOString().slice(0, 10)
  const periodEnd = dates[dates.length - 1] || periodStart
  const label = operationalCalendarInfo.value.monthYear
  return {
    titleDefault: `Gestores ${label} (${periodStart.slice(8, 10)}-${periodEnd.slice(8, 10)})`,
    periodLabelDefault: label,
    periodStart,
    periodEnd,
    summary: {
      totalWorkers: auditTable.value.totalGestores,
      totalVisitas: auditTable.value.totalRealizadas,
      avgSem1: auditTable.value.avgSem1Pct,
      avgSem2: auditTable.value.avgSem2Pct,
      avgSem3: auditTable.value.avgSem3Pct,
      avgSem4: auditTable.value.avgSem4Pct,
      avgSem5: auditTable.value.avgSem5Pct,
      avgMensual: auditTable.value.avgCumplimientoMensual,
      totalBonos: auditTable.value.totalBonos
    },
    rawMatrixJson: workingData.value,
    rows: auditTable.value.rows.map(r => {
      const daily: Record<string, number> = {}
      auditTable.value.monthDays.forEach((d, i) => { daily[d.isoDate] = r.dailyVisits[i] || 0 })
      return {
        usuario: r.usuario,
        nombre: r.nombreCompleto,
        zona: r.zona,
        subgerente: r.subgerente,
        gestorACargo: '',
        cargo: r.cargo,
        sem1Cob: r.sem1.cob, sem1Real: r.sem1.real, sem1Pct: r.sem1.pct,
        sem2Cob: r.sem2.cob, sem2Real: r.sem2.real, sem2Pct: r.sem2.pct,
        sem3Cob: r.sem3.cob, sem3Real: r.sem3.real, sem3Pct: r.sem3.pct,
        sem4Cob: r.sem4.cob, sem4Real: r.sem4.real, sem4Pct: r.sem4.pct,
        sem5Cob: r.sem5.cob, sem5Real: r.sem5.real, sem5Pct: r.sem5.pct,
        totalCob: r.totalCob, totalReal: r.totalReal,
        cumplimientoMensual: r.cumplimientoMensual,
        bonoTeamcore: r.bonoTeamcore,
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

<style scoped>
.scrollbar-thin::-webkit-scrollbar {
  height: 8px;
  width: 8px;
}
.scrollbar-thin::-webkit-scrollbar-track {
  background: transparent;
}
.scrollbar-thin::-webkit-scrollbar-thumb {
  background: rgba(156, 163, 175, 0.4);
  border-radius: 4px;
}
.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  background: rgba(156, 163, 175, 0.6);
}
</style>
