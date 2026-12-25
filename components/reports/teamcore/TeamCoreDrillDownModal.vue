<template>
  <transition name="fade">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 backdrop-blur-sm p-3 sm:p-5"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-5xl max-h-[88vh] bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        <!-- Header -->
        <div class="px-5 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
          <div>
            <div class="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              <span>Drill-Down Interactivo</span>
              <span>•</span>
              <span>{{ periodLabel }}</span>
            </div>
            <h3 class="text-sm sm:text-base font-extrabold mt-0.5">{{ title }}</h3>
            <p class="text-[11px] text-slate-300 mt-0.5">
              {{ rows.length }} registro(s) incluidos en el cálculo • Cumplimiento promedio:
              <strong class="font-mono" :class="avgPct >= 0.83 ? 'text-emerald-400' : avgPct >= 0.73 ? 'text-amber-400' : 'text-rose-400'">
                {{ (avgPct * 100).toFixed(1) }}%
              </strong>
            </p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="copyAsHtmlAndTsv"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              :class="copied ? 'bg-emerald-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'"
            >
              <Check v-if="copied" class="w-3.5 h-3.5" />
              <Copy v-else class="w-3.5 h-3.5" />
              <span>{{ copied ? '¡Copiado!' : 'Copiar tabla' }}</span>
            </button>
            <button
              type="button"
              @click="exportSubsetExcel"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <Download class="w-3.5 h-3.5" />
              <span>Descargar .xlsx</span>
            </button>
            <button type="button" @click="emit('close')" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
              <X class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- Table -->
        <div class="flex-1 overflow-auto">
          <table class="w-full text-xs border-collapse">
            <thead class="sticky top-0 z-10 bg-slate-800 text-white text-[10px] uppercase tracking-wider">
              <tr>
                <th v-for="col in columns" :key="col.key" class="py-2.5 px-3" :class="col.align === 'center' ? 'text-center' : 'text-left'">
                  {{ col.label }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-200 dark:divide-zinc-800">
              <tr v-for="(r, idx) in rows" :key="idx" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                <td
                  v-for="col in columns"
                  :key="col.key"
                  class="py-2 px-3"
                  :class="[
                    col.align === 'center' ? 'text-center font-mono' : 'text-left',
                    col.isPct ? getPctClass(Number(r[col.key] || 0)) : ''
                  ]"
                >
                  <template v-if="col.isPct">
                    {{ (Number(r[col.key] || 0) * 100).toFixed(1) }}%
                  </template>
                  <template v-else>
                    {{ r[col.key] ?? '—' }}
                  </template>
                </td>
              </tr>
              <tr v-if="rows.length === 0">
                <td :colspan="columns.length" class="py-10 text-center text-zinc-400">
                  Sin dotación / N/A en este período.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ExcelJS from 'exceljs'
import saveAs from 'file-saver'
import { X, Copy, Check, Download } from 'lucide-vue-next'

export interface DrillDownColumn {
  key: string
  label: string
  align?: 'left' | 'center'
  isPct?: boolean
}

const props = defineProps<{
  show: boolean
  title: string
  periodLabel: string
  avgPct: number
  columns: DrillDownColumn[]
  rows: Array<Record<string, any>>
  filename?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const copied = ref(false)

const getPctClass = (v: number) => {
  if (v >= 0.83) return 'font-bold text-emerald-600 dark:text-emerald-400'
  if (v >= 0.73) return 'font-bold text-amber-600 dark:text-amber-400'
  return 'font-bold text-rose-600 dark:text-rose-400'
}

const copyAsHtmlAndTsv = async () => {
  const headerTsv = props.columns.map(c => c.label).join('\t')
  const bodyTsv = props.rows
    .map(r =>
      props.columns
        .map(c => (c.isPct ? `${(Number(r[c.key] || 0) * 100).toFixed(1)}%` : String(r[c.key] ?? '')))
        .join('\t')
    )
    .join('\n')
  const tsv = `${headerTsv}\n${bodyTsv}`

  const ths = props.columns.map(c => `<th style="background:#0f172a;color:#fff;padding:6px 10px;border:1px solid #cbd5e1;text-align:${c.align || 'left'};font-size:12px;">${c.label}</th>`).join('')
  const trs = props.rows
    .map(r => {
      const tds = props.columns
        .map(c => {
          const val = c.isPct ? `${(Number(r[c.key] || 0) * 100).toFixed(1)}%` : String(r[c.key] ?? '')
          const color = c.isPct ? (Number(r[c.key] || 0) >= 0.83 ? '#047857' : Number(r[c.key] || 0) >= 0.73 ? '#b45309' : '#be123c') : '#111827'
          return `<td style="padding:5px 10px;border:1px solid #cbd5e1;text-align:${c.align || 'left'};color:${color};font-size:12px;${c.isPct ? 'font-weight:bold;' : ''}">${val}</td>`
        })
        .join('')
      return `<tr>${tds}</tr>`
    })
    .join('')
  const html = `<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`

  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([tsv], { type: 'text/plain' })
        })
      ])
    } else {
      await navigator.clipboard.writeText(tsv)
    }
    copied.value = true
    setTimeout(() => { copied.value = false }, 2200)
  } catch {
    await navigator.clipboard.writeText(tsv)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2200)
  }
}

const exportSubsetExcel = async () => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'SmartReport AI'
  const ws = wb.addWorksheet('Detalle Drill-Down')
  const hRow = ws.addRow(props.columns.map(c => c.label))
  hRow.font = { bold: true, color: { argb: 'FFFFFF' } }
  hRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } }
  props.rows.forEach(r => {
    const row = ws.addRow(props.columns.map(c => (c.isPct ? Number(r[c.key] || 0) : r[c.key] ?? '')))
    props.columns.forEach((c, idx) => {
      if (c.isPct) {
        const cell = row.getCell(idx + 1)
        const v = Number(cell.value || 0)
        cell.numFmt = '0.0%'
        cell.font = { bold: true, color: { argb: v >= 0.83 ? '047857' : v >= 0.73 ? 'B45309' : 'BE123C' } }
      }
    })
  })
  props.columns.forEach((_, idx) => { ws.getColumn(idx + 1).width = 20 })
  const buf = await wb.xlsx.writeBuffer()
  saveAs(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    props.filename || `DrillDown_${props.periodLabel.replace(/\s+/g, '_')}.xlsx`
  )
}
</script>
