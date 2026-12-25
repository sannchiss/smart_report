<template>
  <transition name="fade">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 backdrop-blur-sm p-3 sm:p-5"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-4xl max-h-[88vh] bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        <!-- Header -->
        <div class="px-5 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/30">
              <Database class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-sm sm:text-base font-extrabold flex items-center gap-2">
                <span>Supabase Cloud — {{ reportType === 'gestores' ? 'Gestores' : 'Mercaderistas' }}</span>
                <span class="px-2 py-0.5 text-[10px] font-mono rounded-full bg-emerald-500/20 text-emerald-300">
                  Histórico &amp; Comparación
                </span>
              </h3>
              <p class="text-[11px] text-slate-300">
                Guarda reportes procesados, rescata históricos 1:1 para exportar a Excel o compara dos fechas.
              </p>
            </div>
          </div>
          <button type="button" @click="emit('close')" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Tabs -->
        <div class="px-5 py-2.5 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="tab = 'save'"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all"
            :class="tab === 'save' ? 'bg-emerald-600 text-white shadow' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'"
          >
            Guardar Reporte Actual
          </button>
          <button
            type="button"
            @click="tab = 'history'; loadReports()"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all"
            :class="tab === 'history' ? 'bg-blue-600 text-white shadow' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'"
          >
            Histórico ({{ reports.length }})
          </button>
          <button
            type="button"
            @click="tab = 'compare'; loadReports()"
            class="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all"
            :class="tab === 'compare' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'"
          >
            Comparar Fechas
          </button>
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-auto p-5 space-y-4">
          <!-- Message Banner -->
          <div v-if="statusMsg" class="p-3 rounded-xl text-xs font-semibold border" :class="statusError ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'">
            {{ statusMsg }}
          </div>

          <!-- TAB 1: GUARDAR -->
          <div v-if="tab === 'save'" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-zinc-500 uppercase mb-1">Título del reporte</label>
                <input v-model="saveTitle" type="text" class="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-zinc-500 uppercase mb-1">Etiqueta de período</label>
                <input v-model="savePeriodLabel" type="text" class="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950" />
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <div class="text-[10px] text-zinc-400 uppercase">Tipo</div>
                <div class="font-bold uppercase mt-0.5">{{ reportType }}</div>
              </div>
              <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <div class="text-[10px] text-zinc-400 uppercase">Registros</div>
                <div class="font-bold font-mono mt-0.5">{{ savePayload.rows.length }}</div>
              </div>
              <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <div class="text-[10px] text-zinc-400 uppercase">Rango</div>
                <div class="font-bold font-mono mt-0.5 text-[11px]">{{ savePayload.periodStart }} → {{ savePayload.periodEnd }}</div>
              </div>
              <div class="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <div class="text-[10px] text-zinc-400 uppercase">Prom. Mensual</div>
                <div class="font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">{{ ((savePayload.summary.avgMensual || 0) * 100).toFixed(1) }}%</div>
              </div>
            </div>

            <div class="flex justify-end">
              <button
                type="button"
                :disabled="isBusy"
                @click="handleSave"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow cursor-pointer disabled:opacity-60"
              >
                <Database class="w-4 h-4" />
                <span>{{ isBusy ? 'Guardando en Supabase...' : 'Guardar en Supabase' }}</span>
              </button>
            </div>
          </div>

          <!-- TAB 2: HISTÓRICO -->
          <div v-else-if="tab === 'history'" class="space-y-3">
            <div v-if="isLoadingList" class="py-10 text-center text-xs text-zinc-400">Cargando histórico desde Supabase...</div>
            <div v-else-if="reports.length === 0" class="py-10 text-center text-xs text-zinc-400">
              Aún no hay reportes guardados para <strong>{{ reportType }}</strong>.
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="rep in reports"
                :key="rep.id"
                class="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div class="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">{{ rep.title }}</div>
                  <div class="text-[11px] text-zinc-500 font-mono mt-0.5">
                    {{ rep.period_label }} • {{ rep.period_start }} → {{ rep.period_end }} • {{ rep.total_workers }} reg. • {{ rep.total_visitas }} visitas
                  </div>
                  <div class="text-[11px] font-mono mt-1 flex flex-wrap gap-2">
                    <span class="text-blue-600 dark:text-blue-400">S1: {{ (Number(rep.avg_sem1) * 100).toFixed(1) }}%</span>
                    <span class="text-teal-600 dark:text-teal-400">S2: {{ (Number(rep.avg_sem2) * 100).toFixed(1) }}%</span>
                    <span class="text-indigo-600 dark:text-indigo-400">S3: {{ (Number(rep.avg_sem3) * 100).toFixed(1) }}%</span>
                    <span class="text-amber-600 dark:text-amber-400">S4: {{ (Number(rep.avg_sem4) * 100).toFixed(1) }}%</span>
                    <span class="font-bold text-emerald-600 dark:text-emerald-400">Mensual: {{ (Number(rep.avg_mensual) * 100).toFixed(1) }}%</span>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    :disabled="isBusy"
                    @click="handleLoadReport(rep.id)"
                    class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Abrir / Recargar
                  </button>
                  <button
                    type="button"
                    :disabled="isBusy"
                    @click="handleDeleteReport(rep.id, rep.title)"
                    class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="Eliminar de Supabase"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 3: COMPARAR 2 REPORTES -->
          <div v-else class="space-y-4">
            <div v-if="reports.length < 2" class="py-10 text-center text-xs text-zinc-400">
              Guarda al menos <strong>2 reportes</strong> de <strong>{{ reportType }}</strong> en Supabase para compararlos entre fechas.
            </div>
            <template v-else>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-[11px] font-bold text-zinc-500 uppercase mb-1">Reporte Base (A)</label>
                  <select v-model="compareIdA" class="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
                    <option v-for="rep in reports" :key="rep.id" :value="rep.id">{{ rep.title }} ({{ rep.period_start }})</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-zinc-500 uppercase mb-1">Reporte Comparado (B)</label>
                  <select v-model="compareIdB" class="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
                    <option v-for="rep in reports" :key="rep.id" :value="rep.id">{{ rep.title }} ({{ rep.period_start }})</option>
                  </select>
                </div>
              </div>

              <div v-if="reportA && reportB" class="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <table class="w-full text-xs font-mono border-collapse">
                  <thead class="bg-slate-900 text-white">
                    <tr>
                      <th class="py-2 px-3 text-left font-sans">Métrica</th>
                      <th class="py-2 px-3 text-center">{{ reportA.period_label }}</th>
                      <th class="py-2 px-3 text-center">{{ reportB.period_label }}</th>
                      <th class="py-2 px-3 text-center">Variación (Δ)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
                    <tr v-for="m in comparisonMetrics" :key="m.label">
                      <td class="py-2 px-3 font-sans font-semibold">{{ m.label }}</td>
                      <td class="py-2 px-3 text-center">{{ m.a }}</td>
                      <td class="py-2 px-3 text-center">{{ m.b }}</td>
                      <td class="py-2 px-3 text-center font-bold" :class="m.delta > 0 ? 'text-emerald-600' : m.delta < 0 ? 'text-rose-600' : 'text-zinc-400'">
                        {{ m.deltaFormatted }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Database, X, Trash2 } from 'lucide-vue-next'
import type { TeamCoreTransformedTable } from '~/composables/useTeamCoreProcessor'

export interface CloudSavePayload {
  titleDefault: string
  periodLabelDefault: string
  periodStart: string
  periodEnd: string
  summary: {
    totalWorkers: number
    totalVisitas: number
    avgSem1: number
    avgSem2: number
    avgSem3: number
    avgSem4: number
    avgSem5: number
    avgMensual: number
    totalBonos?: number
  }
  rawMatrixJson: TeamCoreTransformedTable
  rows: Array<Record<string, any>>
}

const props = defineProps<{
  show: boolean
  reportType: 'gestores' | 'mercaderistas'
  savePayload: CloudSavePayload
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'load-matrix', matrix: TeamCoreTransformedTable, title: string): void
}>()

const tab = ref<'save' | 'history' | 'compare'>('save')
const saveTitle = ref('')
const savePeriodLabel = ref('')
const reports = ref<any[]>([])
const isLoadingList = ref(false)
const isBusy = ref(false)
const statusMsg = ref('')
const statusError = ref(false)
const compareIdA = ref('')
const compareIdB = ref('')

watch(
  () => props.show,
  (open) => {
    if (open) {
      saveTitle.value = props.savePayload.titleDefault
      savePeriodLabel.value = props.savePayload.periodLabelDefault
      statusMsg.value = ''
      statusError.value = false
      loadReports()
    }
  }
)

const loadReports = async () => {
  isLoadingList.value = true
  try {
    const res: any = await $fetch(`/api/teamcore/reports?type=${props.reportType}`)
    reports.value = res?.reports || []
    if (reports.value.length >= 1 && !compareIdB.value) compareIdB.value = reports.value[0].id
    if (reports.value.length >= 2 && !compareIdA.value) compareIdA.value = reports.value[1].id
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = `Error cargando histórico: ${err?.data?.statusMessage || err.message}`
  } finally {
    isLoadingList.value = false
  }
}

const handleSave = async () => {
  if (!saveTitle.value.trim()) {
    statusError.value = true
    statusMsg.value = 'Ingresa un título para guardar el reporte.'
    return
  }
  isBusy.value = true
  statusMsg.value = ''
  statusError.value = false
  try {
    const res: any = await $fetch('/api/teamcore/reports/save', {
      method: 'POST',
      body: {
        reportType: props.reportType,
        title: saveTitle.value.trim(),
        periodLabel: savePeriodLabel.value.trim(),
        periodStart: props.savePayload.periodStart,
        periodEnd: props.savePayload.periodEnd,
        summary: props.savePayload.summary,
        rawMatrixJson: props.savePayload.rawMatrixJson,
        rows: props.savePayload.rows
      }
    })
    statusMsg.value = `✅ ${res.message}`
    await loadReports()
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = `Error al guardar: ${err?.data?.statusMessage || err.message}`
  } finally {
    isBusy.value = false
  }
}

const handleLoadReport = async (id: string) => {
  isBusy.value = true
  statusMsg.value = ''
  statusError.value = false
  try {
    const res: any = await $fetch(`/api/teamcore/reports/${id}`)
    if (res?.report?.raw_matrix_json) {
      emit('load-matrix', res.report.raw_matrix_json, res.report.title)
      emit('close')
    } else {
      statusError.value = true
      statusMsg.value = 'Este reporte no contiene la matriz raw para recargar.'
    }
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = `Error al recargar: ${err?.data?.statusMessage || err.message}`
  } finally {
    isBusy.value = false
  }
}

const handleDeleteReport = async (id: string, title: string) => {
  if (!confirm(`¿Eliminar "${title}" de Supabase?`)) return
  isBusy.value = true
  try {
    await $fetch(`/api/teamcore/reports/${id}`, { method: 'DELETE' })
    statusError.value = false
    statusMsg.value = `🗑️ "${title}" eliminado de Supabase.`
    await loadReports()
  } catch (err: any) {
    statusError.value = true
    statusMsg.value = `Error al eliminar: ${err?.data?.statusMessage || err.message}`
  } finally {
    isBusy.value = false
  }
}

const reportA = computed(() => reports.value.find(r => r.id === compareIdA.value) || null)
const reportB = computed(() => reports.value.find(r => r.id === compareIdB.value) || null)

const comparisonMetrics = computed(() => {
  if (!reportA.value || !reportB.value) return []
  const pct = (v: any) => Number(v || 0) * 100
  const mkPct = (label: string, key: string) => {
    const a = pct(reportA.value[key])
    const b = pct(reportB.value[key])
    const d = b - a
    return {
      label,
      a: `${a.toFixed(1)}%`,
      b: `${b.toFixed(1)}%`,
      delta: d,
      deltaFormatted: `${d > 0 ? '+' : ''}${d.toFixed(1)} pp`
    }
  }
  const va = Number(reportA.value.total_visitas || 0)
  const vb = Number(reportB.value.total_visitas || 0)
  const dv = vb - va
  return [
    mkPct('Semana 1', 'avg_sem1'),
    mkPct('Semana 2', 'avg_sem2'),
    mkPct('Semana 3', 'avg_sem3'),
    mkPct('Semana 4', 'avg_sem4'),
    mkPct('Semana 5', 'avg_sem5'),
    mkPct('Cumplimiento Mensual', 'avg_mensual'),
    {
      label: 'Total Visitas Realizadas',
      a: va.toLocaleString('es-CL'),
      b: vb.toLocaleString('es-CL'),
      delta: dv,
      deltaFormatted: `${dv > 0 ? '+' : ''}${dv.toLocaleString('es-CL')}`
    }
  ]
})
</script>
