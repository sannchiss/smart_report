<template>
  <transition name="fade">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 backdrop-blur-sm p-3 sm:p-5"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-[1400px] max-h-[92vh] bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        <!-- Header -->
        <div class="px-5 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center border border-blue-400/30">
              <Users class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-sm sm:text-base font-extrabold tracking-tight flex items-center gap-2">
                <span>Gestor de Datos Maestros &amp; Asistencias</span>
                <span class="px-2 py-0.5 text-[10px] font-mono rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {{ localWorkers.length }} trabajadores
                </span>
              </h3>
              <p class="text-[11px] text-slate-300">
                Persistente en SQLite • Los cambios recalculan en tiempo real <strong>Gestores</strong> y <strong>TD Gestor</strong>.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <!-- Tabs -->
            <div class="flex items-center bg-slate-800 p-0.5 rounded-xl border border-slate-700">
              <button
                type="button"
                @click="modalTab = 'maestros'"
                class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                :class="modalTab === 'maestros' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:text-white'"
              >
                1. Personal &amp; Subgerentes
              </button>
              <button
                type="button"
                @click="modalTab = 'asistencia'"
                class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                :class="modalTab === 'asistencia' ? 'bg-emerald-600 text-white shadow' : 'text-slate-300 hover:text-white'"
              >
                2. Asistencias &amp; Inasistencias
              </button>
            </div>

            <button
              type="button"
              @click="emit('close')"
              class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- TAB 1: MAESTROS DEL PERSONAL -->
        <div v-if="modalTab === 'maestros'" class="flex-1 flex flex-col overflow-hidden">
          <!-- Toolbar -->
          <div class="p-3.5 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2.5">
              <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                <div class="relative flex-1 min-w-[200px] max-w-xs">
                  <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    v-model="search"
                    type="text"
                    placeholder="Buscar usuario, nombre, RUT..."
                    class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
                <select
                  v-model="filterZona"
                  class="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium"
                >
                  <option value="Todas">Zona: Todas</option>
                  <option v-for="z in availableZonas" :key="z" :value="z">{{ z }}</option>
                </select>
                <select
                  v-model="filterSubgerente"
                  class="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium"
                >
                  <option value="Todos">Subgerente: Todos</option>
                  <option v-for="s in availableSubgerentes" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <!-- Preload from Excel -->
                <label class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 cursor-pointer transition-all">
                  <Upload class="w-3.5 h-3.5" />
                  <span>Precargar desde Excel</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    class="hidden"
                    @change="handleImportExcel"
                  />
                </label>

                <button
                  type="button"
                  @click="showNewWorkerForm = !showNewWorkerForm"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-sm cursor-pointer transition-all"
                >
                  <UserPlus class="w-3.5 h-3.5" />
                  <span>Agregar Trabajador</span>
                </button>

                <button
                  type="button"
                  @click="handleRestoreDefault"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  title="Restaurar lista base extraída del Excel Diciembre 2026"
                >
                  <RotateCcw class="w-3.5 h-3.5" />
                  <span>Restaurar Base</span>
                </button>
              </div>
            </div>

            <!-- Bulk Subgerente assignment bar -->
            <div
              v-if="selectedUsuarios.size > 0"
              class="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs"
            >
              <span class="font-bold text-blue-700 dark:text-blue-300">
                {{ selectedUsuarios.size }} seleccionado(s) → Asignar Subgerente:
              </span>
              <input
                v-model="bulkSubgerente"
                list="subgerentes-datalist"
                type="text"
                placeholder="Ej: CRISTIAN CAMPOS"
                class="px-2.5 py-1 text-xs rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-zinc-900 uppercase font-semibold"
              />
              <datalist id="subgerentes-datalist">
                <option v-for="s in availableSubgerentes" :key="s" :value="s" />
              </datalist>
              <button
                type="button"
                @click="applyBulkSubgerente"
                class="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer"
              >
                Aplicar a grupo
              </button>
              <button
                type="button"
                @click="selectedUsuarios.clear()"
                class="px-2 py-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
              >
                Limpiar selección
              </button>
            </div>

            <!-- Inline Add Worker Form -->
            <div
              v-if="showNewWorkerForm"
              class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-blue-300 dark:border-blue-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs"
            >
              <input v-model="newWorker.usuario" placeholder="Usuario *" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              <select v-model="newWorker.zona" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
                <option value="Centro Sur">Centro Sur</option>
                <option value="Norte">Norte</option>
                <option value="Santiago">Santiago</option>
                <option value="Sur">Sur</option>
              </select>
              <input v-model="newWorker.subgerente" list="subgerentes-datalist" placeholder="Subgerente *" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 uppercase" />
              <select v-model="newWorker.cargo" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950">
                <option value="GESTOR VENTAS">GESTOR VENTAS</option>
                <option value="SUPERVISOR PT">SUPERVISOR PT</option>
                <option value="SUPERVISOR">SUPERVISOR</option>
              </select>
              <input v-model="newWorker.nombreTcore" placeholder="Nombre TeamCore *" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              <input v-model="newWorker.nombreCompleto" placeholder="Nombre Completo *" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 uppercase" />
              <input v-model="newWorker.rut" placeholder="RUT" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              <input v-model.number="newWorker.coberturaSemanal" type="number" min="0" placeholder="Cob Sem 1-4" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              <input v-model.number="newWorker.coberturaSem5" type="number" min="0" placeholder="Cob Sem 5" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              <input v-model.number="newWorker.val31Aug" type="number" min="0" placeholder="Día previo" class="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              <div class="col-span-2 flex items-center gap-2">
                <button type="button" @click="addWorker" class="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">
                  Confirmar Alta
                </button>
                <button type="button" @click="showNewWorkerForm = false" class="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 cursor-pointer">
                  Cancelar
                </button>
              </div>
            </div>
          </div>

          <!-- Table -->
          <div class="flex-1 overflow-auto">
            <table class="w-full text-[11px] border-collapse">
              <thead class="sticky top-0 z-10 bg-slate-800 text-white text-[10px] uppercase tracking-wider">
                <tr>
                  <th class="py-2 px-2 w-8 text-center">
                    <input
                      type="checkbox"
                      :checked="allFilteredSelected"
                      @change="toggleSelectAllFiltered"
                      class="cursor-pointer"
                    />
                  </th>
                  <th class="py-2 px-2 text-left min-w-[120px]">Usuario</th>
                  <th class="py-2 px-2 text-left min-w-[105px]">Zona</th>
                  <th class="py-2 px-2 text-left min-w-[140px]">Subgerente</th>
                  <th class="py-2 px-2 text-left min-w-[120px]">Cargo</th>
                  <th class="py-2 px-2 text-left min-w-[170px]">Nombre TCore (Cruce CSV)</th>
                  <th class="py-2 px-2 text-left min-w-[200px]">Nombre Completo</th>
                  <th class="py-2 px-2 text-left min-w-[100px]">RUT</th>
                  <th class="py-2 px-1.5 text-center w-[68px]">Cob S1-4</th>
                  <th class="py-2 px-1.5 text-center w-[64px]">Cob S5</th>
                  <th class="py-2 px-1.5 text-center w-[64px]">Día Prev</th>
                  <th class="py-2 px-2 text-center w-[46px]">Elim.</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr
                  v-for="w in filteredWorkers"
                  :key="w.usuario"
                  class="hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                  :class="selectedUsuarios.has(w.usuario) ? 'bg-blue-50/70 dark:bg-blue-950/40' : ''"
                >
                  <td class="py-1 px-2 text-center">
                    <input
                      type="checkbox"
                      :checked="selectedUsuarios.has(w.usuario)"
                      @change="toggleSelectWorker(w.usuario)"
                      class="cursor-pointer"
                    />
                  </td>
                  <td class="py-1 px-2">
                    <input v-model="w.usuario" class="w-full px-1.5 py-0.5 font-mono text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded" />
                  </td>
                  <td class="py-1 px-2">
                    <select v-model="w.zona" class="w-full px-1 py-0.5 text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded">
                      <option value="Centro Sur">Centro Sur</option>
                      <option value="Norte">Norte</option>
                      <option value="Santiago">Santiago</option>
                      <option value="Sur">Sur</option>
                    </select>
                  </td>
                  <td class="py-1 px-2">
                    <input v-model="w.subgerente" list="subgerentes-datalist" class="w-full px-1.5 py-0.5 uppercase font-semibold text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded" />
                  </td>
                  <td class="py-1 px-2">
                    <select v-model="w.cargo" @change="onCargoChange(w)" class="w-full px-1 py-0.5 text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded">
                      <option value="GESTOR VENTAS">GESTOR VENTAS</option>
                      <option value="SUPERVISOR PT">SUPERVISOR PT</option>
                      <option value="SUPERVISOR">SUPERVISOR</option>
                    </select>
                  </td>
                  <td class="py-1 px-2">
                    <input v-model="w.nombreTcore" class="w-full px-1.5 py-0.5 text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded" />
                  </td>
                  <td class="py-1 px-2">
                    <input v-model="w.nombreCompleto" class="w-full px-1.5 py-0.5 uppercase font-medium text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded" />
                  </td>
                  <td class="py-1 px-2">
                    <input v-model="w.rut" class="w-full px-1.5 py-0.5 font-mono text-[11px] bg-transparent border border-transparent focus:border-blue-400 focus:bg-white dark:focus:bg-zinc-950 rounded" />
                  </td>
                  <td class="py-1 px-1.5 text-center">
                    <input v-model.number="w.coberturaSemanal" type="number" min="0" class="w-14 px-1 py-0.5 text-center font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded" />
                  </td>
                  <td class="py-1 px-1.5 text-center">
                    <input v-model.number="w.coberturaSem5" type="number" min="0" class="w-14 px-1 py-0.5 text-center font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded" />
                  </td>
                  <td class="py-1 px-1.5 text-center">
                    <input v-model.number="w.val31Aug" type="number" min="0" class="w-14 px-1 py-0.5 text-center font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded" />
                  </td>
                  <td class="py-1 px-2 text-center">
                    <button
                      type="button"
                      @click="deleteWorker(w.usuario)"
                      class="p-1 text-zinc-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                      title="Eliminar trabajador"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- TAB 2: ASISTENCIAS E INASISTENCIAS -->
        <div v-else class="flex-1 flex flex-col overflow-hidden">
          <div class="p-3.5 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <div class="relative min-w-[200px]">
                <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  v-model="search"
                  type="text"
                  placeholder="Buscar trabajador..."
                  class="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <span class="text-zinc-500">Haz clic en cualquier celda de fecha para alternar estado:</span>
              <span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">P = Presente</span>
              <span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">I = Inasistencia</span>
              <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">L = Licencia</span>
              <span class="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">V = Vacaciones</span>
            </div>
            <span class="font-mono text-[11px] text-zinc-500">
              {{ activeDates.length }} fechas activas
            </span>
          </div>

          <div class="flex-1 overflow-auto">
            <table class="w-full text-[10px] border-collapse">
              <thead class="sticky top-0 z-10 bg-slate-800 text-white">
                <tr>
                  <th class="py-2 px-3 text-left sticky left-0 z-20 bg-slate-800 border-r border-slate-700 min-w-[220px]">Trabajador</th>
                  <th class="py-2 px-2 text-center border-r border-slate-700 min-w-[54px]">Inasist.</th>
                  <th
                    v-for="d in activeDates"
                    :key="d.isoDate"
                    class="py-1.5 px-1 text-center border-r border-slate-700 min-w-[38px] font-mono"
                    :class="d.isWeekend ? 'text-amber-300 bg-slate-900/60' : ''"
                    :title="d.fullDateLabel"
                  >
                    <div class="text-[8px] opacity-75">{{ d.dayName }}</div>
                    <div>{{ d.dayNumber }}</div>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                <tr v-for="w in filteredWorkers" :key="`att-${w.usuario}`" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                  <td class="py-1.5 px-3 sticky left-0 z-10 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800">
                    <div class="font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-[210px]">{{ w.nombreCompleto }}</div>
                    <div class="text-[9px] text-zinc-400">{{ w.zona }} • {{ w.subgerente }}</div>
                  </td>
                  <td class="py-1.5 px-2 text-center border-r border-zinc-200 dark:border-zinc-800 font-mono font-bold" :class="countStatus(w.usuario, 'I') > 0 ? 'text-rose-600' : 'text-zinc-400'">
                    {{ countStatus(w.usuario, 'I') }}
                  </td>
                  <td
                    v-for="d in activeDates"
                    :key="`att-${w.usuario}-${d.isoDate}`"
                    @click="cycleAttendance(w.usuario, d.isoDate)"
                    class="py-1 px-0.5 text-center border-r border-zinc-200/60 dark:border-zinc-800/60 cursor-pointer select-none transition-colors font-bold"
                    :class="getAttendanceCellClass(getAttendance(w.usuario, d.isoDate), d.isWeekend)"
                    :title="`${w.nombreCompleto} - ${d.fullDateLabel} (clic para cambiar)`"
                  >
                    {{ getAttendance(w.usuario, d.isoDate) || '·' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-5 py-3 bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <p class="text-[11px] text-zinc-500">
            <span v-if="importMsg" class="text-emerald-600 dark:text-emerald-400 font-semibold">{{ importMsg }}</span>
            <span v-else>Los cambios se guardan en la base de datos local y recalculan las fórmulas de Excel en tiempo real.</span>
          </p>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="emit('close')"
              class="px-4 py-1.5 text-xs font-semibold rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              :disabled="isSaving"
              @click="handleSave"
              class="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer disabled:opacity-60"
            >
              <Save class="w-3.5 h-3.5" />
              <span>{{ isSaving ? 'Guardando...' : 'Guardar y Recalcular' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive } from 'vue'
import ExcelJS from 'exceljs'
import {
  Users,
  X,
  Search,
  Upload,
  UserPlus,
  RotateCcw,
  Trash2,
  Save
} from 'lucide-vue-next'
import {
  GESTORES_MASTER_CATALOG,
  getDefaultCobSem5,
  type GestorMasterItem,
  type AttendanceStatus,
  type GestorAttendanceMap
} from '~/utils/gestoresMaster'
import type { GestorDayDetail } from '~/composables/useTeamCoreProcessor'

const props = defineProps<{
  show: boolean
  workers: GestorMasterItem[]
  attendance: GestorAttendanceMap
  activeDates: GestorDayDetail[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', payload: { workers: GestorMasterItem[]; attendance: GestorAttendanceMap }): void
}>()

const modalTab = ref<'maestros' | 'asistencia'>('maestros')
const localWorkers = ref<GestorMasterItem[]>([])
const localAttendance = ref<GestorAttendanceMap>({})
const search = ref('')
const filterZona = ref('Todas')
const filterSubgerente = ref('Todos')
const selectedUsuarios = ref<Set<string>>(new Set())
const bulkSubgerente = ref('')
const showNewWorkerForm = ref(false)
const isSaving = ref(false)
const importMsg = ref('')

const newWorker = reactive<GestorMasterItem>({
  usuario: '',
  zona: 'Centro Sur',
  subgerente: '',
  cargo: 'GESTOR VENTAS',
  nombreTcore: '',
  nombreCompleto: '',
  rut: '',
  coberturaSemanal: 15,
  coberturaSem5: 15,
  val31Aug: 0
})

watch(
  () => props.show,
  (isOpen) => {
    if (isOpen) {
      localWorkers.value = JSON.parse(JSON.stringify(props.workers)).map((w: GestorMasterItem) => ({
        ...w,
        coberturaSem5: getDefaultCobSem5(w)
      }))
      localAttendance.value = JSON.parse(JSON.stringify(props.attendance || {}))
      selectedUsuarios.value.clear()
      importMsg.value = ''
    }
  },
  { immediate: true }
)

const availableZonas = computed(() => {
  return Array.from(new Set(localWorkers.value.map(w => w.zona).filter(Boolean))).sort()
})

const availableSubgerentes = computed(() => {
  return Array.from(new Set(localWorkers.value.map(w => w.subgerente).filter(Boolean))).sort()
})

const filteredWorkers = computed(() => {
  let list = localWorkers.value
  if (filterZona.value !== 'Todas') {
    list = list.filter(w => w.zona === filterZona.value)
  }
  if (filterSubgerente.value !== 'Todos') {
    list = list.filter(w => w.subgerente === filterSubgerente.value)
  }
  if (search.value.trim()) {
    const q = search.value.toLowerCase().trim()
    list = list.filter(w =>
      (w.usuario || '').toLowerCase().includes(q) ||
      (w.nombreCompleto || '').toLowerCase().includes(q) ||
      (w.nombreTcore || '').toLowerCase().includes(q) ||
      (w.rut || '').toLowerCase().includes(q) ||
      (w.subgerente || '').toLowerCase().includes(q)
    )
  }
  return list
})

const allFilteredSelected = computed(() => {
  return filteredWorkers.value.length > 0 && filteredWorkers.value.every(w => selectedUsuarios.value.has(w.usuario))
})

const toggleSelectWorker = (usuario: string) => {
  if (selectedUsuarios.value.has(usuario)) selectedUsuarios.value.delete(usuario)
  else selectedUsuarios.value.add(usuario)
}

const toggleSelectAllFiltered = () => {
  if (allFilteredSelected.value) {
    filteredWorkers.value.forEach(w => selectedUsuarios.value.delete(w.usuario))
  } else {
    filteredWorkers.value.forEach(w => selectedUsuarios.value.add(w.usuario))
  }
}

const applyBulkSubgerente = () => {
  const name = bulkSubgerente.value.trim().toUpperCase()
  if (!name) return
  localWorkers.value.forEach(w => {
    if (selectedUsuarios.value.has(w.usuario)) {
      w.subgerente = name
    }
  })
  importMsg.value = `Subgerente "${name}" asignado a ${selectedUsuarios.value.size} trabajador(es).`
  selectedUsuarios.value.clear()
  bulkSubgerente.value = ''
}

const onCargoChange = (w: GestorMasterItem) => {
  if ((w.cargo || '').trim().toUpperCase() === 'SUPERVISOR PT') {
    w.coberturaSem5 = 5
  } else {
    w.coberturaSem5 = w.coberturaSemanal
  }
}

const addWorker = () => {
  if (!newWorker.usuario.trim() || !newWorker.nombreCompleto.trim()) {
    importMsg.value = 'Debes ingresar al menos Usuario y Nombre Completo.'
    return
  }
  const usuarioClean = newWorker.usuario.trim()
  if (localWorkers.value.some(w => w.usuario.toLowerCase() === usuarioClean.toLowerCase())) {
    importMsg.value = `El usuario "${usuarioClean}" ya existe en la lista.`
    return
  }
  localWorkers.value.push({
    usuario: usuarioClean,
    zona: newWorker.zona,
    subgerente: (newWorker.subgerente || 'SIN ASIGNAR').trim().toUpperCase(),
    cargo: newWorker.cargo,
    nombreTcore: (newWorker.nombreTcore || newWorker.nombreCompleto).trim(),
    nombreCompleto: newWorker.nombreCompleto.trim().toUpperCase(),
    rut: newWorker.rut.trim(),
    usuario2: `${usuarioClean}@ccu_cl`,
    coberturaSemanal: Number(newWorker.coberturaSemanal) || 10,
    coberturaSem5: newWorker.cargo === 'SUPERVISOR PT' ? 5 : (Number(newWorker.coberturaSem5) || Number(newWorker.coberturaSemanal) || 10),
    val31Aug: Number(newWorker.val31Aug) || 0
  })
  newWorker.usuario = ''
  newWorker.nombreTcore = ''
  newWorker.nombreCompleto = ''
  newWorker.rut = ''
  newWorker.val31Aug = 0
  showNewWorkerForm.value = false
  importMsg.value = `Trabajador "${usuarioClean}" agregado. Haz clic en "Guardar y Recalcular".`
}

const deleteWorker = (usuario: string) => {
  if (confirm(`¿Eliminar al trabajador "${usuario}" de la lista maestra?`)) {
    localWorkers.value = localWorkers.value.filter(w => w.usuario !== usuario)
    selectedUsuarios.value.delete(usuario)
    delete localAttendance.value[usuario]
  }
}

const handleRestoreDefault = () => {
  if (confirm('¿Restaurar los 47 trabajadores base extraídos de Team Core Diciembre 2026 al 25.xlsx?')) {
    localWorkers.value = JSON.parse(JSON.stringify(GESTORES_MASTER_CATALOG))
    importMsg.value = 'Lista base restaurada. Haz clic en "Guardar y Recalcular" para confirmar.'
  }
}

const handleImportExcel = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const buffer = await file.arrayBuffer()
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buffer)
    const ws = wb.worksheets.find(s => s.name.trim().toLowerCase() === 'gestores')
    if (!ws) {
      importMsg.value = 'No se encontró la pestaña "Gestores" en el Excel seleccionado.'
      return
    }
    const parsed: GestorMasterItem[] = []
    ws.eachRow((row, rowNumber) => {
      if (rowNumber < 2) return
      const usuario = String(row.getCell(1).value ?? '').trim()
      const nombreTcore = String(row.getCell(5).value ?? '').trim()
      const nombreCompleto = String(row.getCell(6).value ?? '').trim()
      if (!usuario && !nombreTcore && !nombreCompleto) return
      const readNum = (v: any) => {
        if (v && typeof v === 'object' && 'result' in v) return Number(v.result) || 0
        return Number(v) || 0
      }
      const cargo = String(row.getCell(4).value ?? '').trim()
      const cob1 = readNum(row.getCell(43).value) || 10
      const cob5Raw = readNum(row.getCell(55).value)
      parsed.push({
        usuario: usuario || nombreTcore,
        zona: String(row.getCell(2).value ?? '').trim() || 'Centro Sur',
        subgerente: String(row.getCell(3).value ?? '').trim().toUpperCase(),
        cargo,
        nombreTcore,
        nombreCompleto,
        rut: String(row.getCell(7).value ?? '').trim(),
        usuario2: `${usuario || nombreTcore}@ccu_cl`,
        coberturaSemanal: cob1,
        coberturaSem5: cob5Raw > 0 ? cob5Raw : (cargo.toUpperCase() === 'SUPERVISOR PT' ? 5 : cob1),
        val31Aug: readNum(row.getCell(11).value)
      })
    })
    if (parsed.length > 0) {
      localWorkers.value = parsed
      importMsg.value = `✅ Se precargaron ${parsed.length} trabajadores desde "${file.name}".`
    } else {
      importMsg.value = 'La pestaña "Gestores" no contiene filas válidas.'
    }
  } catch (err: any) {
    importMsg.value = `Error al leer Excel: ${err.message}`
  } finally {
    input.value = ''
  }
}

// Attendance helpers
const getAttendance = (usuario: string, isoDate: string): AttendanceStatus => {
  return localAttendance.value[usuario]?.[isoDate] || ''
}

const cycleAttendance = (usuario: string, isoDate: string) => {
  if (!localAttendance.value[usuario]) localAttendance.value[usuario] = {}
  const order: AttendanceStatus[] = ['', 'P', 'I', 'L', 'V']
  const curr = localAttendance.value[usuario][isoDate] || ''
  const next = order[(order.indexOf(curr) + 1) % order.length]
  if (!next) delete localAttendance.value[usuario][isoDate]
  else localAttendance.value[usuario][isoDate] = next
}

const countStatus = (usuario: string, status: AttendanceStatus) => {
  const rec = localAttendance.value[usuario]
  if (!rec) return 0
  return props.activeDates.filter(d => rec[d.isoDate] === status).length
}

const getAttendanceCellClass = (status: AttendanceStatus, isWeekend: boolean) => {
  if (status === 'P') return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
  if (status === 'I') return 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
  if (status === 'L') return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
  if (status === 'V') return 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
  return isWeekend ? 'bg-amber-50/30 dark:bg-amber-950/10 text-zinc-300' : 'text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
}

const handleSave = async () => {
  isSaving.value = true
  try {
    emit('save', {
      workers: JSON.parse(JSON.stringify(localWorkers.value)),
      attendance: JSON.parse(JSON.stringify(localAttendance.value))
    })
  } finally {
    isSaving.value = false
  }
}
</script>
