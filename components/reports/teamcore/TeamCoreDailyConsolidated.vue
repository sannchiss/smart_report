<template>
  <div class="space-y-4">
    <!-- Barra superior: selector de corte + estado de carga -->
    <div class="inspira-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Layers class="w-4 h-4 text-purple-500" />
            <span>Consolidado Diario (2 módulos independientes)</span>
          </h3>
          <p class="text-[11px] text-zinc-500">
            Agrupa por fecha de corte el <strong>TD Supervisores / Gestores</strong> y el <strong>TD Mercaderistas</strong> sin mezclar sus datos.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            v-model="selectedDate"
            class="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          >
            <option v-if="dates.length === 0" :value="todayIso">{{ todayIso }} (sin registros)</option>
            <option v-for="d in dates" :key="d.reportDate" :value="d.reportDate">
              {{ d.reportDate }} — {{ statusLabel(d.status) }}
            </option>
          </select>
          <button
            type="button"
            @click="refreshAll"
            class="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer inline-flex items-center gap-1"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="loading ? 'animate-spin' : ''" />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            @click="emit('close')"
            class="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>

      <!-- Tarjetas de estado de carga de ambos bloques -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div class="p-3 rounded-xl border" :class="report?.gestoresLoadedAt ? 'border-blue-500/40 bg-blue-500/5' : 'border-dashed border-zinc-300 dark:border-zinc-700'">
          <div class="flex items-center justify-between mb-1">
            <span class="font-bold text-blue-600 dark:text-blue-400">Bloque A: Supervisores / Gestores</span>
            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" :class="report?.gestoresLoadedAt ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'">
              {{ report?.gestoresLoadedAt ? 'Cargado' : 'Pendiente' }}
            </span>
          </div>
          <div v-if="report?.gestoresLoadedAt" class="text-[11px] text-zinc-500 space-y-0.5">
            <div class="truncate" :title="report.gestoresFileName">{{ report.gestoresFileName || 'Archivo Gestores' }}</div>
            <div class="font-mono">
              {{ report.gestoresSummary?.total ?? 0 }} gestores · {{ ((report.gestoresSummary?.avgMensual ?? 0) * 100).toFixed(1) }}%
            </div>
          </div>
          <div v-else class="text-[11px] text-zinc-400">Sube el archivo de Gestores en el Paso 1 para completar este bloque.</div>
        </div>

        <div class="p-3 rounded-xl border" :class="report?.mercaderistasLoadedAt ? 'border-purple-500/40 bg-purple-500/5' : 'border-dashed border-zinc-300 dark:border-zinc-700'">
          <div class="flex items-center justify-between mb-1">
            <span class="font-bold text-purple-600 dark:text-purple-400">Bloque B: Mercaderistas</span>
            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" :class="report?.mercaderistasLoadedAt ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'">
              {{ report?.mercaderistasLoadedAt ? 'Cargado' : 'Pendiente' }}
            </span>
          </div>
          <div v-if="report?.mercaderistasLoadedAt" class="text-[11px] text-zinc-500 space-y-0.5">
            <div class="truncate" :title="report.mercaderistasFileName">{{ report.mercaderistasFileName || 'Archivo Mercaderistas' }}</div>
            <div class="font-mono">
              {{ report.mercaderistasSummary?.total ?? 0 }} merc. · {{ ((report.mercaderistasSummary?.avgMensual ?? 0) * 100).toFixed(1) }}%
            </div>
          </div>
          <div v-else class="text-[11px] text-zinc-400">Sube el archivo de Mercaderistas en el Paso 1 para completar este bloque.</div>
        </div>

        <div class="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-col justify-between">
          <div class="flex items-center justify-between">
            <span class="font-bold">Estado del corte</span>
            <span
              class="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase"
              :class="report?.status === 'consolidado' ? 'bg-emerald-600 text-white' : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'"
            >
              {{ report ? statusLabel(report.status) : 'Sin datos' }}
            </span>
          </div>
          <div class="text-[11px] text-zinc-500 font-mono mt-1">
            Críticos: {{ criticosGestores.length }} Gestores · {{ criticosMercaderistas.length }} Merc.
          </div>
        </div>
      </div>
    </div>

    <!-- Configuración del correo de llamado de atención -->
    <div v-if="report" class="inspira-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 class="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
          <Mail class="w-3.5 h-3.5 text-rose-500" />
          <span>Generador de Correo — Llamado de Atención (4 tablas separadas)</span>
        </h4>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="copyEmailHtml"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
          >
            <Copy class="w-3.5 h-3.5" />
            <span>{{ copied ? '¡Correo HTML copiado!' : 'Copiar Correo (HTML)' }}</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
        <label class="space-y-1">
          <span class="text-[11px] text-zinc-500">Umbral crítico Gestores (%)</span>
          <input v-model.number="umbralGestoresPct" type="number" min="1" max="100" class="w-full px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
        </label>
        <label class="space-y-1">
          <span class="text-[11px] text-zinc-500">Umbral crítico Mercaderistas (%)</span>
          <input v-model.number="umbralMercPct" type="number" min="1" max="100" class="w-full px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono" />
        </label>
        <label class="space-y-1 md:col-span-2">
          <span class="text-[11px] text-zinc-500">Firma</span>
          <input v-model="firma" placeholder="Equipo Smart Reports" class="w-full px-2 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950" />
        </label>
      </div>

      <label class="block space-y-1 text-xs">
        <span class="text-[11px] text-zinc-500">Indicaciones / Llamado de atención (incluido en el encabezado del correo)</span>
        <textarea
          v-model="indicaciones"
          rows="2"
          placeholder="Ej: Solicitamos revisar con urgencia los casos en rojo y enviar plan de acción antes de las 17:00 hrs..."
          class="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
        />
      </label>

      <!-- Vista previa del correo (mismo HTML inline que se copia a Gmail/Outlook) -->
      <div class="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white p-4 overflow-x-auto max-h-[520px]" v-html="emailHtml" />
    </div>

    <div v-else-if="!loading" class="inspira-card p-8 text-center text-xs text-zinc-500">
      No hay cortes diarios guardados aún. Procesa un archivo de <strong>Supervisores / Gestores</strong> o <strong>Mercaderistas</strong> para crear el registro del día.
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, watch, onMounted } from 'vue'
import { Layers, Mail, Copy, RefreshCw } from 'lucide-vue-next'
import {
  buildDailyReportEmailHtml,
  type DailyEmailTdGroup,
  type DailyEmailGestorRow,
  type DailyEmailMercRow
} from '~/utils/teamcoreDailyEmail'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const todayIso = new Date().toISOString().slice(0, 10)
const loading = ref(false)
const dates = shallowRef<Array<{
  reportDate: string
  periodLabel: string
  status: string
  gestoresLoadedAt: string | null
  mercaderistasLoadedAt: string | null
}>>([])
const selectedDate = ref(todayIso)
const report = shallowRef<any | null>(null)

const umbralGestoresPct = ref(73)
const umbralMercPct = ref(73)
const indicaciones = ref('Solicitamos revisar de inmediato los indicadores en estado crítico y enviar plan de acción / justificación para los casos bajo el umbral establecido.')
const firma = ref('Equipo Smart Reports')
const copied = ref(false)

const statusLabel = (s: string) => {
  if (s === 'consolidado') return 'CONSOLIDADO'
  if (s === 'parcial_gestores') return 'PARCIAL (solo Gestores)'
  if (s === 'parcial_mercaderistas') return 'PARCIAL (solo Merc.)'
  return s
}

const loadDates = async () => {
  loading.value = true
  try {
    const res: any = await $fetch('/api/teamcore/daily-report')
    dates.value = Array.isArray(res?.dates) ? res.dates : []
    if (dates.value.length > 0 && !dates.value.some(d => d.reportDate === selectedDate.value)) {
      selectedDate.value = dates.value[0].reportDate
    }
  } finally {
    loading.value = false
  }
}

const loadReport = async (date: string) => {
  if (!date) return
  loading.value = true
  try {
    const res: any = await $fetch(`/api/teamcore/daily-report?date=${encodeURIComponent(date)}`)
    report.value = res?.report || null
  } finally {
    loading.value = false
  }
}

const refreshAll = async () => {
  await loadDates()
  await loadReport(selectedDate.value)
}

watch(selectedDate, (d) => loadReport(d))

onMounted(refreshAll)

const criticosGestores = computed<DailyEmailGestorRow[]>(() => {
  const rows: any[] = report.value?.gestoresRows || []
  const th = (Number(umbralGestoresPct.value) || 0) / 100
  return rows
    .filter(r => Number(r.cumplimientoMensual) < th)
    .sort((a, b) => Number(a.cumplimientoMensual) - Number(b.cumplimientoMensual))
    .map(r => ({
      nombre: r.nombre,
      zona: r.zona,
      subgerente: r.subgerente || '',
      totalReal: Number(r.totalReal) || 0,
      totalCob: Number(r.totalCob) || 0,
      cumplimientoMensual: Number(r.cumplimientoMensual) || 0
    }))
})

const criticosMercaderistas = computed<DailyEmailMercRow[]>(() => {
  const rows: any[] = report.value?.mercaderistasRows || []
  const th = (Number(umbralMercPct.value) || 0) / 100
  return rows
    .filter(r => Number(r.cumplimientoMensual) < th)
    .sort((a, b) => Number(a.cumplimientoMensual) - Number(b.cumplimientoMensual))
    .map(r => ({
      nombre: r.nombre,
      usuario: r.usuario,
      zona: r.zona,
      nombreCompletoGestor: r.nombreCompletoGestor || '',
      sala: r.sala || '',
      totalReal: Number(r.totalReal) || 0,
      totalCob: Number(r.totalCob) || 0,
      cumplimientoMensual: Number(r.cumplimientoMensual) || 0
    }))
})

const gestoresTdGroups = computed<DailyEmailTdGroup[]>(() => {
  const groups: any[] = report.value?.gestoresTd?.groups || []
  return groups.map(g => ({
    zona: g.zona,
    total: g.totalGestores || 0,
    avgSem1Pct: g.avgSem1Pct || 0,
    avgSem2Pct: g.avgSem2Pct || 0,
    avgSem3Pct: g.avgSem3Pct || 0,
    avgSem4Pct: g.avgSem4Pct || 0,
    avgSem5Pct: g.avgSem5Pct || 0,
    avgCumplimientoMensual: g.avgCumplimientoMensual || 0,
    items: (g.gestores || []).map((x: any) => ({
      label: x.nombre,
      avgSem1Pct: x.sem1?.pct || 0,
      avgSem2Pct: x.sem2?.pct || 0,
      avgSem3Pct: x.sem3?.pct || 0,
      avgSem4Pct: x.sem4?.pct || 0,
      avgSem5Pct: x.sem5?.pct || 0,
      avgCumplimientoMensual: x.cumplimientoMensual || 0
    }))
  }))
})

const mercaderistasTdGroups = computed<DailyEmailTdGroup[]>(() => {
  const groups: any[] = report.value?.mercaderistasTd?.groups || []
  return groups.map(g => ({
    zona: g.zona,
    total: g.totalMercaderistas || 0,
    avgSem1Pct: g.avgSem1Pct || 0,
    avgSem2Pct: g.avgSem2Pct || 0,
    avgSem3Pct: g.avgSem3Pct || 0,
    avgSem4Pct: g.avgSem4Pct || 0,
    avgSem5Pct: g.avgSem5Pct || 0,
    avgCumplimientoMensual: g.avgCumplimientoMensual || 0,
    items: (g.gestores || []).map((x: any) => ({
      label: x.gestor,
      count: x.count || 0,
      avgSem1Pct: x.avgSem1Pct || 0,
      avgSem2Pct: x.avgSem2Pct || 0,
      avgSem3Pct: x.avgSem3Pct || 0,
      avgSem4Pct: x.avgSem4Pct || 0,
      avgSem5Pct: x.avgSem5Pct || 0,
      avgCumplimientoMensual: x.avgCumplimientoMensual || 0
    }))
  }))
})

const emailHtml = computed(() =>
  buildDailyReportEmailHtml({
    reportDate: report.value?.reportDate || selectedDate.value,
    periodLabel: report.value?.periodLabel || '',
    umbralGestores: (Number(umbralGestoresPct.value) || 0) / 100,
    umbralMercaderistas: (Number(umbralMercPct.value) || 0) / 100,
    indicaciones: indicaciones.value,
    firma: firma.value,
    gestoresSummary: report.value?.gestoresSummary || null,
    mercaderistasSummary: report.value?.mercaderistasSummary || null,
    gestoresTdGroups: gestoresTdGroups.value,
    mercaderistasTdGroups: mercaderistasTdGroups.value,
    criticosGestores: criticosGestores.value,
    criticosMercaderistas: criticosMercaderistas.value
  })
)

const copyEmailHtml = async () => {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const htmlBlob = new Blob([emailHtml.value], { type: 'text/html' })
      const textBlob = new Blob([emailHtml.value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()], { type: 'text/plain' })
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob })])
    } else {
      await navigator.clipboard.writeText(emailHtml.value)
    }
    copied.value = true
    setTimeout(() => { copied.value = false }, 2500)
  } catch (err) {
    console.error('Error copiando correo HTML:', err)
  }
}
</script>
