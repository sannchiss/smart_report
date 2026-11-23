<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado del Módulo -->
    <ReportHeader
      title="Control Operacional: Marcaciones Fuera de Rango"
      description="Módulo auditor e inteligente para la detección de desvíos geográficos en marcas de entrada y salida (Tolerancia 100m). Cruce automatizado entre Dotación y Marcaciones de Asistencia con cálculo de KPIs por Supervisor, Locales Críticos y Cuadro de Honor."
      category="Auditoría de Cumplimiento Geográfico"
      badge="Geolocalización & Tolerancia"
      @refresh="resetAll"
    />

    <!-- Zona de Subida de Archivos (Paso 1 y Paso 2) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- Tarjeta 1: Carga de Dotación -->
      <div
        class="inspira-card p-5 relative overflow-hidden transition-all duration-300"
        :class="dotacionMap.size > 0 ? 'border-emerald-500/30 bg-emerald-50/10 dark:bg-emerald-950/10' : 'hover:border-zinc-300 dark:hover:border-zinc-700'"
      >
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2.5">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
              :class="dotacionMap.size > 0 ? 'bg-emerald-600' : 'bg-brand-600'"
            >
              <Users v-if="dotacionMap.size > 0" class="w-5 h-5" />
              <span v-else>1</span>
            </div>
            <div>
              <h3 class="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                1. Archivo de Dotaciones
              </h3>
              <p class="text-[11px] text-zinc-500 dark:text-zinc-400">
                Columnas A (RUT), B-M (Datos Trabajador), AJ (RUT Sup), AK (Nombre Sup)
              </p>
            </div>
          </div>
          <span
            v-if="dotacionMap.size > 0"
            class="text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1"
          >
            <CheckCircle2 class="w-3 h-3" />
            {{ dotacionMap.size.toLocaleString('es-CL') }} Dotación
          </span>
        </div>

        <div class="mt-4">
          <div
            class="relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all select-none"
            :class="[
              isDraggingDotacion
                ? 'border-brand-500 bg-brand-500/15 scale-[1.01] shadow-glow-sm'
                : dotacionMap.size > 0
                ? 'border-emerald-500/40 bg-emerald-500/5 hover:bg-emerald-500/10'
                : 'border-zinc-300 dark:border-zinc-800 hover:border-brand-500/50 bg-zinc-50/50 dark:bg-zinc-900/50'
            ]"
            @dragenter.prevent="isDraggingDotacion = true"
            @dragover.prevent="isDraggingDotacion = true"
            @dragleave.prevent="isDraggingDotacion = false"
            @drop.prevent="handleDotacionDrop"
            @click="triggerDotacionInput"
          >
            <input
              ref="dotacionInputRef"
              type="file"
              accept=".xlsx, .xls"
              class="hidden"
              :disabled="isProcessing"
              @change="handleDotacionUpload"
            />
            <div
              class="w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 transition-transform duration-200"
              :class="[
                isDraggingDotacion
                  ? 'bg-brand-500 text-white scale-110 rotate-3 shadow-md'
                  : dotacionMap.size > 0
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
              ]"
            >
              <ArrowDownToLine v-if="isDraggingDotacion" class="w-6 h-6 animate-bounce" />
              <FileSpreadsheet v-else-if="dotacionMap.size > 0" class="w-6 h-6" />
              <UploadCloud v-else class="w-6 h-6" />
            </div>
            <span class="text-xs font-semibold text-zinc-800 dark:text-zinc-100 text-center">
              {{ isDraggingDotacion ? '¡Suelta el archivo de Dotación aquí!' : (dotacionFileName || 'Arrastra o haz clic para seleccionar DOTAC AL 16-11.xlsx') }}
            </span>
            <span class="text-[10px] text-zinc-400 mt-1">
              {{ isDraggingDotacion ? 'Se procesará automáticamente al soltarlo' : 'Soporta archivos Excel (.xlsx, .xls)' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Tarjeta 2: Carga de Fuera de Rango -->
      <div
        class="inspira-card p-5 relative overflow-hidden transition-all duration-300"
        :class="[
          dotacionMap.size === 0 ? 'opacity-60 pointer-events-none' : '',
          analysisResult ? 'border-emerald-500/30 bg-emerald-50/10 dark:bg-emerald-950/10' : 'hover:border-zinc-300 dark:hover:border-zinc-700'
        ]"
      >
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2.5">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
              :class="analysisResult ? 'bg-emerald-600' : 'bg-amber-600'"
            >
              <MapPinOff v-if="analysisResult" class="w-5 h-5" />
              <span v-else>2</span>
            </div>
            <div>
              <h3 class="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                2. Reporte de Marcación Fuera de Rango
              </h3>
              <p class="text-[11px] text-zinc-500 dark:text-zinc-400">
                Tolerancia 100m, Columna H, Marcación Entrada/Salida y Metros de Error
              </p>
            </div>
          </div>
          <span
            v-if="analysisResult"
            class="text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1"
          >
            <CheckCircle2 class="w-3 h-3" />
            {{ analysisResult.totalTurnosEvaluados.toLocaleString('es-CL') }} Turnos
          </span>
        </div>

        <div class="mt-4">
          <div
            class="relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all select-none"
            :class="[
              isDraggingFueraRango
                ? 'border-amber-500 bg-amber-500/15 scale-[1.01] shadow-glow-sm'
                : analysisResult
                ? 'border-emerald-500/40 bg-emerald-500/5 hover:bg-emerald-500/10'
                : 'border-zinc-300 dark:border-zinc-800 hover:border-amber-500/50 bg-zinc-50/50 dark:bg-zinc-900/50'
            ]"
            @dragenter.prevent="isDraggingFueraRango = true"
            @dragover.prevent="isDraggingFueraRango = true"
            @dragleave.prevent="isDraggingFueraRango = false"
            @drop.prevent="handleFueraRangoDrop"
            @click="triggerFueraRangoInput"
          >
            <input
              ref="fueraRangoInputRef"
              type="file"
              accept=".xlsx, .xls"
              class="hidden"
              :disabled="isProcessing || dotacionMap.size === 0"
              @change="handleFueraRangoUpload"
            />
            <div
              class="w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 transition-transform duration-200"
              :class="[
                isDraggingFueraRango
                  ? 'bg-amber-500 text-white scale-110 rotate-3 shadow-md'
                  : analysisResult
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
              ]"
            >
              <ArrowDownToLine v-if="isDraggingFueraRango" class="w-6 h-6 animate-bounce" />
              <FileSpreadsheet v-else-if="analysisResult" class="w-6 h-6" />
              <UploadCloud v-else class="w-6 h-6" />
            </div>
            <span class="text-xs font-semibold text-zinc-800 dark:text-zinc-100 text-center">
              {{ isDraggingFueraRango ? '¡Suelta el reporte Fuera de Rango aquí!' : (fueraRangoFileName || 'Arrastra o haz clic para seleccionar Reporte Fuera de Rango.xlsx') }}
            </span>
            <span class="text-[10px] text-zinc-400 mt-1">
              {{ isDraggingFueraRango ? 'Se iniciará el cruce analítico de inmediato' : 'Generará el cruce analítico de inmediato' }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Barra de Estado de Carga / Procesamiento -->
    <div v-if="isProcessing" class="inspira-card p-5 border-brand-500/30 bg-brand-50/10 dark:bg-brand-950/20">
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-semibold text-brand-600 dark:text-brand-400 flex items-center gap-2">
          <Loader2 class="w-4 h-4 animate-spin text-brand-600" />
          {{ processingStatus }}
        </span>
        <span class="text-xs font-mono font-bold text-brand-600">{{ progressPercent }}%</span>
      </div>
      <div class="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-2 overflow-hidden">
        <div
          class="bg-gradient-to-r from-brand-600 to-indigo-500 h-2 rounded-full transition-all duration-300"
          :style="{ width: `${progressPercent}%` }"
        ></div>
      </div>
    </div>

    <!-- Alerta de Error si ocurre -->
    <div v-if="errorMessage" class="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex items-center gap-3 text-rose-700 dark:text-rose-300 text-xs font-semibold">
      <AlertTriangle class="w-5 h-5 flex-shrink-0" />
      <span>{{ errorMessage }}</span>
    </div>

    <!-- RESULTADOS Y DASHBOARD ANALÍTICO -->
    <div v-if="analysisResult" class="space-y-6">
      <!-- Barra Superior de Acciones y Descarga de Excel -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-zinc-900 to-zinc-950 text-white border border-zinc-800 shadow-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Activity class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-sm font-bold tracking-tight">Consolidado Auditoría de Cumplimiento</h2>
            <p class="text-xs text-zinc-400">
              Evaluación completa de tolerancia de 100 metros en marcas de entrada y salida
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="handleDownloadExcel"
          class="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2 transition-all cursor-pointer group"
        >
          <Download class="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
          <span>Descargar Excel Ejecutivo (Supervisores, Críticos, Locales y Ejemplares)</span>
        </button>
      </div>

      <!-- Tarjetas KPIs Principales -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div class="inspira-card p-4">
          <div class="flex items-center justify-between text-zinc-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Turnos Evaluados</span>
            <Clock class="w-4 h-4 text-brand-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-zinc-900 dark:text-white mt-1">
            {{ analysisResult.totalTurnosEvaluados.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-zinc-500">
            {{ analysisResult.totalMarcacionesEvaluadas.toLocaleString('es-CL') }} marcas auditadas
          </span>
        </div>

        <div class="inspira-card p-4">
          <div class="flex items-center justify-between text-zinc-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Marcas Fuera Rango</span>
            <AlertTriangle class="w-4 h-4 text-rose-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-rose-600 mt-1">
            {{ analysisResult.totalFueraRango.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-rose-500 font-semibold">
            Tasa Falla: {{ analysisResult.tasaNacionalDesviacion.toFixed(1) }}%
          </span>
        </div>

        <div class="inspira-card p-4">
          <div class="flex items-center justify-between text-zinc-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Personal Ejemplar</span>
            <Award class="w-4 h-4 text-emerald-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-emerald-600 mt-1">
            {{ analysisResult.totalEjemplares.toLocaleString('es-CL') }}
          </p>
          <span class="text-[11px] text-emerald-600 font-semibold">
            100% efectivas dentro de rango
          </span>
        </div>

        <div class="inspira-card p-4">
          <div class="flex items-center justify-between text-zinc-400">
            <span class="text-[11px] font-semibold uppercase tracking-wider">Desviación Total</span>
            <Compass class="w-4 h-4 text-amber-500" />
          </div>
          <p class="text-2xl font-extrabold font-mono text-amber-600 mt-1">
            {{ (analysisResult.totalMetrosNacional / 1000).toFixed(0) }} km
          </p>
          <span class="text-[11px] text-zinc-500">
            {{ analysisResult.totalMetrosNacional.toLocaleString('es-CL') }} metros acumulados
          </span>
        </div>
      </div>

      <!-- Pestañas de Vista Analítica -->
      <div class="border-b border-zinc-200 dark:border-zinc-800">
            <nav class="flex space-x-6">
              <button
                type="button"
                @click="activeTab = 'supervisores'"
                class="py-3 px-1 border-b-2 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                :class="activeTab === 'supervisores' ? 'border-brand-600 text-brand-600 dark:text-brand-400' : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'"
              >
                <ShieldAlert class="w-4 h-4" />
                <span>Desempeño por Supervisor ({{ analysisResult.supervisores.length }})</span>
              </button>

              <button
                type="button"
                @click="activeTab = 'cronologico'"
                class="py-3 px-1 border-b-2 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                :class="activeTab === 'cronologico' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'"
              >
                <Calendar class="w-4 h-4" />
                <span>Auditoría por Fechas & Regla 100m ({{ rawRecords.length.toLocaleString('es-CL') }} turnos)</span>
              </button>

              <button
                type="button"
                @click="activeTab = 'criticos'"
                class="py-3 px-1 border-b-2 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                :class="activeTab === 'criticos' ? 'border-rose-600 text-rose-600 dark:text-rose-400' : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'"
              >
                <UserX class="w-4 h-4" />
                <span>Trabajadores Críticos ({{ analysisResult.trabajadoresCriticos.length }})</span>
              </button>

              <button
                type="button"
                @click="activeTab = 'locales'"
                class="py-3 px-1 border-b-2 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                :class="activeTab === 'locales' ? 'border-amber-600 text-amber-600 dark:text-amber-400' : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'"
              >
                <Store class="w-4 h-4" />
                <span>Locales Críticos ({{ analysisResult.localesCriticos.length }})</span>
              </button>

              <button
                type="button"
                @click="activeTab = 'ejemplares'"
                class="py-3 px-1 border-b-2 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                :class="activeTab === 'ejemplares' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'"
              >
                <Award class="w-4 h-4" />
                <span>Cuadro de Honor ({{ analysisResult.trabajadoresEjemplares.length }})</span>
              </button>
            </nav>
      </div>

      <!-- TAB 1: SUPERVISORES -->
      <div v-if="activeTab === 'supervisores'" class="space-y-4">
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p class="text-xs text-zinc-500">
            Consolidación jerárquica por supervisor a cargo. Haz clic en <span class="font-bold text-brand-600">"Ver Equipo y Locales"</span> o sobre la fila para desplegar todos los trabajadores y locales asignados.
          </p>
          <div class="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              @click="toggleAllSupervisors"
              class="px-3 py-1.5 text-xs font-semibold rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              {{ expandedSupervisors.size === filteredSupervisores.length ? 'Colapsar Todos' : 'Expandir Todos' }}
            </button>
            <div class="relative w-full sm:w-64">
              <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="supervisorFilter"
                type="text"
                placeholder="Buscar supervisor..."
                class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl"
              />
            </div>
          </div>
        </div>

        <div class="inspira-card overflow-hidden">
          <div class="overflow-x-auto max-h-[600px]">
            <table class="w-full text-left text-xs border-separate border-spacing-0 min-w-[1050px]">
              <thead class="sticky top-0 z-20 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase text-[11px] shadow-sm">
                <tr>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700 w-10 text-center"></th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">RUT Sup.</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Supervisor a Cargo</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Dotación Total</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Con Falla</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Marcaciones</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Fuera Rango</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Tasa Incidencia</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Total Metros</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <template v-for="sup in filteredSupervisores" :key="sup.rut">
                  <!-- Fila Principal de Supervisor -->
                  <tr
                    @click="toggleSupervisor(sup.rut)"
                    class="hover:bg-zinc-50 dark:hover:bg-zinc-900/70 transition-colors cursor-pointer select-none group"
                    :class="expandedSupervisors.has(sup.rut) ? 'bg-brand-500/5 dark:bg-brand-500/10' : ''"
                  >
                    <td class="py-2.5 px-3 text-center text-zinc-400 group-hover:text-brand-500">
                      <ChevronDown v-if="expandedSupervisors.has(sup.rut)" class="w-4 h-4 transition-transform duration-200" />
                      <ChevronRight v-else class="w-4 h-4 transition-transform duration-200" />
                    </td>
                    <td class="py-2.5 px-3 font-mono text-[11px] text-zinc-500">{{ sup.rut }}</td>
                    <td class="py-2.5 px-3 font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span>{{ sup.nombre }}</span>
                      <span class="text-[10px] text-zinc-400 font-normal">({{ sup.trabajadores.length }} en marcaciones)</span>
                    </td>
                    <td class="py-2.5 px-3 text-center font-mono">{{ sup.dotacionTotal }}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-rose-600 font-bold">{{ sup.trabajadoresConDesviacion }}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-zinc-500">{{ sup.totalMarcaciones }}</td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold" :class="sup.totalFueraRango > 0 ? 'text-rose-600' : 'text-zinc-400'">
                      {{ sup.totalFueraRango }}
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold" :class="sup.tasaDesviacion > 5 ? 'text-rose-600' : sup.tasaDesviacion > 2 ? 'text-amber-600' : 'text-emerald-600'">
                      {{ sup.tasaDesviacion.toFixed(1) }}%
                    </td>
                    <td class="py-2.5 px-3 text-right font-mono text-zinc-600 dark:text-zinc-400">
                      {{ Math.round(sup.totalMetrosDesviacion).toLocaleString('es-CL') }} m
                    </td>
                    <td class="py-2.5 px-3 text-center">
                      <span
                        class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                        :class="sup.semaforo === 'red' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' : sup.semaforo === 'yellow' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'"
                      >
                        {{ sup.semaforo === 'red' ? 'CRÍTICO' : sup.semaforo === 'yellow' ? 'ALERTA' : 'ÓPTIMO' }}
                      </span>
                    </td>
                  </tr>

                  <!-- Fila de Desglose Jerárquico: Trabajadores y Locales del Supervisor -->
                  <tr v-if="expandedSupervisors.has(sup.rut)" class="bg-zinc-50/80 dark:bg-zinc-950/80">
                    <td colspan="10" class="p-4 border-b border-zinc-200 dark:border-zinc-800">
                      <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-inner">
                        <div class="p-3 bg-zinc-100/70 dark:bg-zinc-800/70 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                          <span class="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                            <Users class="w-4 h-4 text-brand-500" />
                            Equipo y Locales a cargo de {{ sup.nombre }} ({{ sup.trabajadores.length }} trabajadores)
                          </span>
                          <span class="text-[11px] text-zinc-500">
                            {{ sup.localesSupervisados.length }} locales atendidos
                          </span>
                        </div>

                        <div class="overflow-x-auto max-h-[480px]">
                          <table class="w-full text-left text-xs border-collapse">
                            <thead class="bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 font-bold uppercase text-[10px] border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-10 shadow-sm">
                              <tr>
                                <th class="py-2 px-3">RUT Colaborador</th>
                                <th class="py-2 px-3">Nombre Completo</th>
                                <th class="py-2 px-3">Cargo</th>
                                <th class="py-2 px-3">Sucursal Base</th>
                                <th class="py-2 px-3 text-center">Fecha Turno</th>
                                <th class="py-2 px-3">Punto de Venta / Local</th>
                                <th class="py-2 px-3 text-center">Hora Entrada</th>
                                <th class="py-2 px-3 text-center">Entrada 100m</th>
                                <th class="py-2 px-3 text-center">Hora Salida</th>
                                <th class="py-2 px-3 text-center">Salida 100m</th>
                                <th class="py-2 px-3 text-center">Regla 100m</th>
                                <th class="py-2 px-3">Diagnóstico Técnico</th>
                                <th class="py-2 px-3 text-right">Metros Desvío</th>
                              </tr>
                            </thead>
                            <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                              <template v-for="w in sup.trabajadores" :key="w.cuerpo">
                                <tr
                                  v-for="(t, tIdx) in w.turnosDetalle"
                                  :key="`${w.cuerpo}-${t.fecha}-${tIdx}`"
                                  class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                                  :class="tIdx === 0 && w.turnosDetalle.length > 1 ? 'border-t border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/30 dark:bg-zinc-900/30' : ''"
                                >
                                  <td class="py-2 px-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                                    {{ tIdx === 0 ? w.rutCompleto : '' }}
                                  </td>
                                  <td class="py-2 px-3 font-semibold text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                                    {{ tIdx === 0 ? w.nombre : '' }}
                                  </td>
                                  <td class="py-2 px-3 text-zinc-500 text-[11px] whitespace-nowrap">
                                    {{ tIdx === 0 ? w.cargo : '' }}
                                  </td>
                                  <td class="py-2 px-3 text-zinc-500 text-[11px] whitespace-nowrap">
                                    {{ tIdx === 0 ? w.sucursal : '' }}
                                  </td>
                                  <td class="py-2 px-3 font-mono text-[11px] font-bold text-center text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                                    {{ t.fecha }}
                                  </td>
                                  <td class="py-2 px-3 text-zinc-700 dark:text-zinc-300 font-medium max-w-xs truncate" :title="t.local">
                                    {{ t.local }}
                                  </td>
                                  <td class="py-2 px-3 text-center font-mono whitespace-nowrap">
                                    {{ t.horaEntrada }}
                                  </td>
                                  <td class="py-2 px-3 text-center whitespace-nowrap">
                                    <span
                                      class="px-2 py-0.5 rounded text-[10px] font-bold font-mono"
                                      :class="t.entradaEnRango ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'"
                                    >
                                      {{ t.entradaEnRango ? `CUMPLE (${Math.round(t.errorEntradaMts)}m)` : `NO CUMPLE (${Math.round(t.errorEntradaMts)}m)` }}
                                    </span>
                                  </td>
                                  <td class="py-2 px-3 text-center font-mono whitespace-nowrap">
                                    {{ t.horaSalida }}
                                  </td>
                                  <td class="py-2 px-3 text-center whitespace-nowrap">
                                    <span
                                      class="px-2 py-0.5 rounded text-[10px] font-bold font-mono"
                                      :class="t.salidaEnRango ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'"
                                    >
                                      {{ t.salidaEnRango ? `CUMPLE (${Math.round(t.errorSalidaMts)}m)` : `NO CUMPLE (${Math.round(t.errorSalidaMts)}m)` }}
                                    </span>
                                  </td>
                                  <td class="py-2 px-3 text-center whitespace-nowrap">
                                    <span
                                      class="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight"
                                      :class="t.cumplioRegla100m ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'"
                                    >
                                      {{ t.cumplioRegla100m ? 'CUMPLE REGLA' : 'NO CUMPLE REGLA' }}
                                    </span>
                                  </td>
                                  <td class="py-2 px-3 whitespace-nowrap text-[11px] font-medium" :class="t.cumplioRegla100m ? 'text-emerald-600' : t.estadoCumplimiento === 'FUERA DE RANGO AMBAS' ? 'text-rose-600 font-bold' : 'text-amber-600'">
                                    {{ t.estadoCumplimiento }}
                                  </td>
                                  <td class="py-2 px-3 text-right font-mono text-zinc-700 dark:text-zinc-300 whitespace-nowrap font-semibold">
                                    {{ Math.round(t.totalMetrosError).toLocaleString('es-CL') }} m
                                  </td>
                                </tr>
                              </template>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 2: AUDITORÍA CRONOLÓGICA POR FECHAS Y REGLA 100M -->
      <div v-if="activeTab === 'cronologico'" class="space-y-4">
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p class="text-xs text-zinc-500">
            Detalle cronológico por fecha de marcación (Columna E), evaluando la regla técnica de tolerancia de 100 metros en Entrada y Salida.
          </p>
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <!-- Selector de Fecha -->
            <select
              v-model="selectedFechaFilter"
              class="px-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200"
            >
              <option value="">Todas las Fechas ({{ analysisResult.fechasPresentes.length }})</option>
              <option v-for="f in analysisResult.fechasPresentes" :key="f" :value="f">
                Fecha: {{ f }}
              </option>
            </select>

            <!-- Selector de Cumplimiento -->
            <select
              v-model="selectedCumplimientoFilter"
              class="px-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200"
            >
              <option value="">Todos los Estados</option>
              <option value="NO_CUMPLE">Solo No Cumple (Fuera de Rango)</option>
              <option value="CUMPLE">Solo Cumple (Dentro de Rango)</option>
            </select>

            <!-- Búsqueda Rápida -->
            <div class="relative w-full sm:w-56">
              <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="cronologicoSearch"
                type="text"
                placeholder="Buscar RUT, nombre, local..."
                class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl"
              />
            </div>
          </div>
        </div>

        <div class="inspira-card overflow-hidden">
          <div class="overflow-x-auto max-h-[600px]">
            <table class="w-full text-left text-xs border-separate border-spacing-0 min-w-[1250px]">
              <thead class="sticky top-0 z-20 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase text-[11px] shadow-sm">
                <tr>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Fecha Turno</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">RUT Colaborador</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Nombre Colaborador</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Cargo</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Supervisor a Cargo</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Punto de Venta / Local</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Hora Entrada</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Entrada en Rango</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Error Entrada</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Hora Salida</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Salida en Rango</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Error Salida</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Regla Técnica 100m</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr
                  v-for="(rec, rIdx) in filteredCronologicoRecords.slice(0, 300)"
                  :key="`${rec.rut}-${rec.fecha}-${rIdx}`"
                  class="hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <td class="py-2.5 px-3 font-mono font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    {{ rec.fecha }}
                  </td>
                  <td class="py-2.5 px-3 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                    {{ rec.rut }}
                  </td>
                  <td class="py-2.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    {{ rec.nombre }}
                  </td>
                  <td class="py-2.5 px-3 text-zinc-500 text-[11px] whitespace-nowrap">
                    {{ rec.cargo }}
                  </td>
                  <td class="py-2.5 px-3 text-brand-600 dark:text-brand-400 font-medium whitespace-nowrap text-[11px]">
                    {{ rec.supervisorNombre }}
                  </td>
                  <td class="py-2.5 px-3 text-zinc-700 dark:text-zinc-300 font-medium max-w-xs truncate" :title="rec.grupo">
                    {{ rec.grupo }}
                  </td>
                  <td class="py-2.5 px-3 text-center font-mono">
                    {{ rec.horaEntrada }}
                  </td>
                  <td class="py-2.5 px-3 text-center font-bold" :class="rec.entradaEnRango ? 'text-emerald-600' : 'text-rose-600'">
                    {{ rec.entradaEnRango ? 'CUMPLE' : 'NO CUMPLE' }}
                  </td>
                  <td class="py-2.5 px-3 text-right font-mono" :class="rec.errorEntradaMts > 100 ? 'text-rose-600 font-bold' : 'text-zinc-500'">
                    {{ Math.round(rec.errorEntradaMts).toLocaleString('es-CL') }} m
                  </td>
                  <td class="py-2.5 px-3 text-center font-mono">
                    {{ rec.horaSalida }}
                  </td>
                  <td class="py-2.5 px-3 text-center font-bold" :class="rec.salidaEnRango ? 'text-emerald-600' : 'text-rose-600'">
                    {{ rec.salidaEnRango ? 'CUMPLE' : 'NO CUMPLE' }}
                  </td>
                  <td class="py-2.5 px-3 text-right font-mono" :class="rec.errorSalidaMts > 100 ? 'text-rose-600 font-bold' : 'text-zinc-500'">
                    {{ Math.round(rec.errorSalidaMts).toLocaleString('es-CL') }} m
                  </td>
                  <td class="py-2.5 px-3 text-center whitespace-nowrap">
                    <span
                      class="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                      :class="rec.cumplioRegla100m ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'"
                    >
                      {{ rec.cumplioRegla100m ? 'CUMPLE REGLA 100M' : 'NO CUMPLE REGLA' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="p-3 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 flex items-center justify-between">
            <span>Mostrando hasta 300 turnos de {{ filteredCronologicoRecords.length.toLocaleString('es-CL') }} encontrados (Usa los filtros o descarga el Excel completo).</span>
            <span class="font-mono font-bold text-zinc-700 dark:text-zinc-300">
              Total Falla Filtro: {{ filteredCronologicoRecords.filter(r => !r.cumplioRegla100m).length.toLocaleString('es-CL') }}
            </span>
          </div>
        </div>
      </div>

      <!-- TAB 3: TRABAJADORES CRÍTICOS -->
      <div v-if="activeTab === 'criticos'" class="space-y-4">
        <div class="flex items-center justify-between">
          <p class="text-xs text-zinc-500">
            Listado del personal con mayor número de transgresiones fuera del radio de 100m.
          </p>
          <div class="relative w-64">
            <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="workerFilter"
              type="text"
              placeholder="Buscar trabajador o supervisor..."
              class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl"
            />
          </div>
        </div>

        <div class="inspira-card overflow-hidden">
          <div class="overflow-x-auto max-h-[500px]">
            <table class="w-full text-left text-xs border-separate border-spacing-0 min-w-[1000px]">
              <thead class="sticky top-0 z-10 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase text-[11px]">
                <tr>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">RUT</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Colaborador</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Cargo</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Sucursal</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Supervisor a Cargo</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Turnos</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Fuera Rango</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Tasa Falla</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Metros Acumulados</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Desvío Máx</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr
                  v-for="w in filteredCriticos.slice(0, 100)"
                  :key="w.cuerpo"
                  class="hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <td class="py-2.5 px-3 font-mono text-[11px] text-zinc-500">{{ w.rutCompleto }}</td>
                  <td class="py-2.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100">{{ w.nombre }}</td>
                  <td class="py-2.5 px-3 text-zinc-500 text-[11px]">{{ w.cargo }}</td>
                  <td class="py-2.5 px-3 text-zinc-600 dark:text-zinc-400 text-[11px]">{{ w.sucursal }}</td>
                  <td class="py-2.5 px-3 font-medium text-brand-600 dark:text-brand-400 text-[11px]">{{ w.supervisorNombre }}</td>
                  <td class="py-2.5 px-3 text-center font-mono">{{ w.totalTurnos }}</td>
                  <td class="py-2.5 px-3 text-center font-mono font-bold text-rose-600">{{ w.eventosFueraRango }}</td>
                  <td class="py-2.5 px-3 text-right font-mono font-bold text-rose-600">{{ w.tasaDesviacion.toFixed(1) }}%</td>
                  <td class="py-2.5 px-3 text-right font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {{ Math.round(w.totalMetrosError).toLocaleString('es-CL') }} m
                  </td>
                  <td class="py-2.5 px-3 text-right font-mono text-zinc-500">
                    {{ Math.round(w.maxMetrosError).toLocaleString('es-CL') }} m
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 3: LOCALES CRÍTICOS -->
      <div v-if="activeTab === 'locales'" class="space-y-4">
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p class="text-xs text-zinc-500">
            Puntos de venta con mayor incidencia. Haz clic en la fila de un local para desplegar los <span class="font-bold text-amber-600">trabajadores y supervisores asignados</span> a esa sala.
          </p>
          <div class="relative w-full sm:w-64">
            <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="localFilter"
              type="text"
              placeholder="Buscar local, cadena o comuna..."
              class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl"
            />
          </div>
        </div>

        <div class="inspira-card overflow-hidden">
          <div class="overflow-x-auto max-h-[600px]">
            <table class="w-full text-left text-xs border-separate border-spacing-0 min-w-[1050px]">
              <thead class="sticky top-0 z-20 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 font-bold uppercase text-[11px] shadow-sm">
                <tr>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700 w-10 text-center"></th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Punto de Venta / Local</th>
                  <th class="py-2.5 px-3 border-b border-zinc-200 dark:border-zinc-700">Supervisores en Local</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Dotación</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Turnos</th>
                  <th class="py-2.5 px-3 text-center border-b border-zinc-200 dark:border-zinc-700">Fuera Rango</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Tasa Incidencia</th>
                  <th class="py-2.5 px-3 text-right border-b border-zinc-200 dark:border-zinc-700">Metros Acumulados</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <template v-for="loc in filteredLocales" :key="loc.local">
                  <tr
                    @click="toggleLocal(loc.local)"
                    class="hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors cursor-pointer select-none group"
                    :class="expandedLocales.has(loc.local) ? 'bg-amber-500/5 dark:bg-amber-500/10' : ''"
                  >
                    <td class="py-2.5 px-3 text-center text-zinc-400 group-hover:text-amber-500">
                      <ChevronDown v-if="expandedLocales.has(loc.local)" class="w-4 h-4 transition-transform duration-200" />
                      <ChevronRight v-else class="w-4 h-4 transition-transform duration-200" />
                    </td>
                    <td class="py-2.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100">
                      {{ loc.local }}
                    </td>
                    <td class="py-2.5 px-3 text-[11px] text-zinc-600 dark:text-zinc-400 max-w-xs truncate" :title="loc.supervisoresInvolucrados.join(', ')">
                      {{ loc.supervisoresInvolucrados.join(', ') || 'Sin Supervisor' }}
                    </td>
                    <td class="py-2.5 px-3 text-center font-mono">{{ loc.trabajadoresAfectados }}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-zinc-500">{{ loc.totalTurnos }}</td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold text-rose-600">{{ loc.eventosFueraRango }}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-bold text-rose-600">{{ loc.tasaDesviacion.toFixed(1) }}%</td>
                    <td class="py-2.5 px-3 text-right font-mono text-zinc-700 dark:text-zinc-300">
                      {{ Math.round(loc.totalMetrosError).toLocaleString('es-CL') }} m
                    </td>
                  </tr>

                  <!-- Desglose de Trabajadores Asignados a este Local -->
                  <tr v-if="expandedLocales.has(loc.local)" class="bg-zinc-50/80 dark:bg-zinc-950/80">
                    <td colspan="8" class="p-4 border-b border-zinc-200 dark:border-zinc-800">
                      <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-inner">
                        <div class="p-2.5 bg-amber-500/10 border-b border-amber-500/20 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                          <Store class="w-4 h-4 text-amber-600" />
                          Personal Auditado en: {{ loc.local }}
                        </div>
                        <table class="w-full text-left text-xs border-collapse">
                          <thead class="bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 font-bold uppercase text-[10px] border-b border-zinc-200 dark:border-zinc-800">
                            <tr>
                              <th class="py-2 px-3">RUT Colaborador</th>
                              <th class="py-2 px-3">Nombre Colaborador</th>
                              <th class="py-2 px-3">Supervisor a Cargo</th>
                              <th class="py-2 px-3 text-center">Eventos Fuera de Rango</th>
                              <th class="py-2 px-3 text-right">Metros Desviación</th>
                            </tr>
                          </thead>
                          <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                            <tr v-for="t in loc.trabajadoresDetalle" :key="t.rutCompleto" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                              <td class="py-2 px-3 font-mono text-[11px] text-zinc-500">{{ t.rutCompleto }}</td>
                              <td class="py-2 px-3 font-semibold text-zinc-800 dark:text-zinc-200">{{ t.nombre }}</td>
                              <td class="py-2 px-3 text-brand-600 dark:text-brand-400 font-medium">{{ t.supervisor }}</td>
                              <td class="py-2 px-3 text-center font-mono font-bold" :class="t.fueraRango > 0 ? 'text-rose-600' : 'text-emerald-600'">
                                {{ t.fueraRango }}
                              </td>
                              <td class="py-2 px-3 text-right font-mono text-zinc-700 dark:text-zinc-300">
                                {{ Math.round(t.metros).toLocaleString('es-CL') }} m
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 4: CUADRO DE HONOR (EJEMPLARES) -->
      <div v-if="activeTab === 'ejemplares'" class="space-y-4">
        <p class="text-xs text-zinc-500">
          Colaboradores con 100% de cumplimiento geográfico en todas sus marcas de entrada y salida registradas.
        </p>
        <div class="inspira-card overflow-hidden">
          <div class="overflow-x-auto max-h-[500px]">
            <table class="w-full text-left text-xs border-separate border-spacing-0">
              <thead class="sticky top-0 z-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold uppercase text-[11px]">
                <tr>
                  <th class="py-2.5 px-3 border-b border-emerald-200 dark:border-emerald-800">RUT</th>
                  <th class="py-2.5 px-3 border-b border-emerald-200 dark:border-emerald-800">Colaborador Ejemplar</th>
                  <th class="py-2.5 px-3 border-b border-emerald-200 dark:border-emerald-800">Cargo</th>
                  <th class="py-2.5 px-3 border-b border-emerald-200 dark:border-emerald-800">Sucursal</th>
                  <th class="py-2.5 px-3 border-b border-emerald-200 dark:border-emerald-800">Supervisor a Cargo</th>
                  <th class="py-2.5 px-3 text-center border-b border-emerald-200 dark:border-emerald-800">Turnos Registrados</th>
                  <th class="py-2.5 px-3 text-center border-b border-emerald-200 dark:border-emerald-800">Cumplimiento</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr
                  v-for="w in analysisResult.trabajadoresEjemplares.slice(0, 100)"
                  :key="w.cuerpo"
                  class="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors"
                >
                  <td class="py-2.5 px-3 font-mono text-[11px] text-zinc-500">{{ w.rutCompleto }}</td>
                  <td class="py-2.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100">{{ w.nombre }}</td>
                  <td class="py-2.5 px-3 text-zinc-500 text-[11px]">{{ w.cargo }}</td>
                  <td class="py-2.5 px-3 text-zinc-600 dark:text-zinc-400 text-[11px]">{{ w.sucursal }}</td>
                  <td class="py-2.5 px-3 font-medium text-emerald-700 dark:text-emerald-300 text-[11px]">{{ w.supervisorNombre }}</td>
                  <td class="py-2.5 px-3 text-center font-mono">{{ w.totalTurnos }}</td>
                  <td class="py-2.5 px-3 text-center">
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      100% RANGO
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Users,
  MapPinOff,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download,
  Activity,
  Clock,
  Award,
  Compass,
  ShieldAlert,
  UserX,
  Store,
  Search,
  UploadCloud,
  ArrowDownToLine,
  ChevronDown,
  ChevronRight,
  Calendar
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'
import {
  useFueraRangoProcessor,
  type DotacionWorker,
  type MarcacionFueraRangoRecord,
  type FueraRangoAnalysisResult
} from '~/composables/useFueraRangoProcessor'

const {
  isProcessing,
  processingStatus,
  progressPercent,
  errorMessage,
  parseDotacionFile,
  processFueraRangoAndCross,
  downloadExecutiveExcel
} = useFueraRangoProcessor()

const dotacionFileName = ref('')
const fueraRangoFileName = ref('')
const dotacionInputRef = ref<HTMLInputElement | null>(null)
const fueraRangoInputRef = ref<HTMLInputElement | null>(null)
const isDraggingDotacion = ref(false)
const isDraggingFueraRango = ref(false)
const dotacionMap = ref<Map<string, DotacionWorker>>(new Map())
const analysisResult = ref<FueraRangoAnalysisResult | null>(null)
const rawRecords = ref<MarcacionFueraRangoRecord[]>([])

const activeTab = ref<'supervisores' | 'cronologico' | 'criticos' | 'locales' | 'ejemplares'>('supervisores')
const supervisorFilter = ref('')
const workerFilter = ref('')
const localFilter = ref('')
const selectedFechaFilter = ref('')
const selectedCumplimientoFilter = ref('')
const cronologicoSearch = ref('')

const expandedSupervisors = ref<Set<string>>(new Set())
const expandedLocales = ref<Set<string>>(new Set())

const toggleSupervisor = (rut: string) => {
  if (expandedSupervisors.value.has(rut)) {
    expandedSupervisors.value.delete(rut)
  } else {
    expandedSupervisors.value.add(rut)
  }
}

const toggleAllSupervisors = () => {
  if (!analysisResult.value) return
  if (expandedSupervisors.value.size === filteredSupervisores.value.length) {
    expandedSupervisors.value.clear()
  } else {
    filteredSupervisores.value.forEach(s => expandedSupervisors.value.add(s.rut))
  }
}

const toggleLocal = (locName: string) => {
  if (expandedLocales.value.has(locName)) {
    expandedLocales.value.delete(locName)
  } else {
    expandedLocales.value.add(locName)
  }
}

const triggerFueraRangoInput = () => {
  if (isProcessing.value || dotacionMap.value.size === 0) return
  fueraRangoInputRef.value?.click()
}

const processDotacionFile = async (file: File) => {
  dotacionFileName.value = file.name
  try {
    dotacionMap.value = await parseDotacionFile(file)
  } catch (err) {
    console.error(err)
  }
}

const processFueraRangoFile = async (file: File) => {
  if (dotacionMap.value.size === 0) return
  fueraRangoFileName.value = file.name
  try {
    const res = await processFueraRangoAndCross(file, dotacionMap.value)
    rawRecords.value = res.rawRecords
    analysisResult.value = res.analysis
  } catch (err) {
    console.error(err)
  }
}

const handleDotacionUpload = async (e: Event) => {
  const target = e.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return
  await processDotacionFile(target.files[0])
}

const handleDotacionDrop = async (e: DragEvent) => {
  isDraggingDotacion.value = false
  if (isProcessing.value) return
  if (!e.dataTransfer || !e.dataTransfer.files || e.dataTransfer.files.length === 0) return
  const file = e.dataTransfer.files[0]
  await processDotacionFile(file)
}

const handleFueraRangoUpload = async (e: Event) => {
  const target = e.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return
  await processFueraRangoFile(target.files[0])
}

const handleFueraRangoDrop = async (e: DragEvent) => {
  isDraggingFueraRango.value = false
  if (isProcessing.value || dotacionMap.value.size === 0) return
  if (!e.dataTransfer || !e.dataTransfer.files || e.dataTransfer.files.length === 0) return
  const file = e.dataTransfer.files[0]
  await processFueraRangoFile(file)
}

const handleDownloadExcel = async () => {
  if (!analysisResult.value) return
  await downloadExecutiveExcel(analysisResult.value, rawRecords.value)
}

const resetAll = () => {
  dotacionFileName.value = ''
  fueraRangoFileName.value = ''
  dotacionMap.value = new Map()
  analysisResult.value = null
  rawRecords.value = []
}

// Filtros
const filteredSupervisores = computed(() => {
  if (!analysisResult.value) return []
  const q = supervisorFilter.value.toLowerCase().trim()
  if (!q) return analysisResult.value.supervisores
  return analysisResult.value.supervisores.filter(
    s => s.nombre.toLowerCase().includes(q) || s.rut.toLowerCase().includes(q)
  )
})

const filteredCriticos = computed(() => {
  if (!analysisResult.value) return []
  const q = workerFilter.value.toLowerCase().trim()
  if (!q) return analysisResult.value.trabajadoresCriticos
  return analysisResult.value.trabajadoresCriticos.filter(
    w =>
      w.nombre.toLowerCase().includes(q) ||
      w.rutCompleto.toLowerCase().includes(q) ||
      w.supervisorNombre.toLowerCase().includes(q) ||
      w.sucursal.toLowerCase().includes(q)
  )
})

const filteredLocales = computed(() => {
  if (!analysisResult.value) return []
  const q = localFilter.value.toLowerCase().trim()
  if (!q) return analysisResult.value.localesCriticos
  return analysisResult.value.localesCriticos.filter(
    l =>
      l.local.toLowerCase().includes(q) ||
      l.supervisoresInvolucrados.some(s => s.toLowerCase().includes(q))
  )
})

const filteredCronologicoRecords = computed(() => {
  let list = rawRecords.value

  if (selectedFechaFilter.value) {
    list = list.filter(r => r.fecha === selectedFechaFilter.value)
  }

  if (selectedCumplimientoFilter.value === 'NO_CUMPLE') {
    list = list.filter(r => !r.cumplioRegla100m)
  } else if (selectedCumplimientoFilter.value === 'CUMPLE') {
    list = list.filter(r => r.cumplioRegla100m)
  }

  const q = cronologicoSearch.value.toLowerCase().trim()
  if (q) {
    list = list.filter(
      r =>
        r.rut.toLowerCase().includes(q) ||
        r.nombre.toLowerCase().includes(q) ||
        r.supervisorNombre.toLowerCase().includes(q) ||
        r.grupo.toLowerCase().includes(q) ||
        r.fecha.toLowerCase().includes(q)
    )
  }

  return list
})
</script>
