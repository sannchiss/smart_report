<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Encabezado Principal -->
    <ReportHeader
      title="Copias de Seguridad & Base de Datos SQLite"
      description="Gestiona la base de datos local embebida, descarga respaldos completos con un solo clic y restaura datos históricos en cualquier computadora."
      category="Infraestructura & Datos"
      badge="SQLite Local"
      @refresh="fetchStats"
    />

    <!-- Estado Actual de la Base de Datos -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Estado Motor</span>
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
        </div>
        <p class="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 flex items-center gap-1.5">
          <span>SQLite Activo</span>
        </p>
        <span class="text-xs text-zinc-500 font-mono">
          Modo WAL de alto rendimiento
        </span>
      </div>

      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Tamaño en Disco</span>
          <HardDrive class="w-4 h-4 text-brand-500" />
        </div>
        <p class="text-xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-1">
          {{ stats.sizeFormatted || '0.00 MB' }}
        </p>
        <span class="text-xs text-zinc-500 font-mono">
          {{ stats.sizeBytes?.toLocaleString('es-CL') || 0 }} bytes
        </span>
      </div>

      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Reportes Guardados</span>
          <Database class="w-4 h-4 text-emerald-500" />
        </div>
        <p class="text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
          {{ stats.totalReports || 0 }}
        </p>
        <span class="text-xs text-zinc-500">
          Ejecuciones históricas
        </span>
      </div>

      <div class="inspira-card p-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Snapshots Comprimidos</span>
          <Archive class="w-4 h-4 text-indigo-500" />
        </div>
        <p class="text-xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400 mt-1">
          {{ stats.totalSnapshots || 0 }}
        </p>
        <span class="text-xs text-zinc-500">
          Datasets zlib / gzip
        </span>
      </div>
    </div>

    <!-- Ruta Física en Disco -->
    <div class="inspira-card p-4 bg-zinc-50/50 dark:bg-zinc-900/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
      <div class="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
        <FolderOpen class="w-4 h-4 text-brand-500" />
        <span>Ubicación física del archivo en tu equipo:</span>
        <code class="px-2 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono select-all">
          {{ stats.path || 'Buscando ruta...' }}
        </code>
      </div>
      <span class="text-[11px] text-zinc-400">Autogestionada por SmartReport</span>
    </div>

    <!-- Panel Dividido: Exportar Respaldo vs Restaurar Respaldo -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- TARJETA 1: Exportar Copia de Seguridad -->
      <div class="inspira-card p-6 flex flex-col justify-between space-y-6">
        <div class="space-y-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Download class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">Exportar Copia de Seguridad</h3>
              <p class="text-xs text-zinc-500">Descargar snapshot completo de la base de datos en 1 clic</p>
            </div>
          </div>

          <p class="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Genera un archivo descargable con extensión <code class="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-brand-600">.db</code> que contiene la totalidad de tus reportes históricos, datasets comprimidos y configuraciones. Puedes almacenarlo de manera segura en un pendrive, una carpeta compartida o tu OneDrive.
          </p>

          <div class="p-3 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800/60 text-xs text-brand-700 dark:text-brand-300 space-y-1">
            <div class="flex items-center gap-1.5 font-bold">
              <CheckCircle2 class="w-4 h-4 text-brand-500" />
              <span>Snapshot online sin bloqueo</span>
            </div>
            <p class="text-[11px] text-brand-600/90 dark:text-brand-400/90">
              El respaldo se realiza en caliente mediante la API de SQLite, garantizando consistencia matemática inmediata sin interrumpir el uso del sistema.
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="downloadBackup"
          :disabled="isDownloading"
          class="w-full py-3 text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 active:bg-brand-700 rounded-xl shadow-md hover:shadow-glow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Loader2 v-if="isDownloading" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          <span>{{ isDownloading ? 'Generando Archivo de Respaldo...' : 'Descargar Respaldo Completo (.db)' }}</span>
        </button>
      </div>

      <!-- TARJETA 2: Restaurar Copia de Seguridad -->
      <div class="inspira-card p-6 flex flex-col justify-between space-y-6">
        <div class="space-y-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Upload class="w-5 h-5" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">Restaurar Copia de Seguridad</h3>
              <p class="text-xs text-zinc-500">Recupera tus reportes anteriores o migra desde otra PC</p>
            </div>
          </div>

          <p class="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Sube un archivo de respaldo generado por SmartReport para restaurar todas tus ejecuciones pasadas. Ideal si estás cambiando de computador o reinstalando el sistema.
          </p>

          <div class="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-700 dark:text-amber-300 space-y-1">
            <div class="flex items-center gap-1.5 font-bold">
              <AlertTriangle class="w-4 h-4 text-amber-500" />
              <span>Advertencia de sobreescritura</span>
            </div>
            <p class="text-[11px] text-amber-600/90 dark:text-amber-400/90">
              Al restaurar, los datos actuales serán reemplazados por los contenidos en el archivo de respaldo seleccionado.
            </p>
          </div>
        </div>

        <!-- Dropzone de archivo de respaldo -->
        <div class="space-y-3">
          <div
            @click="triggerFileInput"
            @dragover.prevent
            @drop.prevent="handleFileDrop"
            class="border-2 border-dashed border-zinc-200 dark:border-zinc-800 hover:border-amber-500/60 rounded-xl p-4 text-center cursor-pointer transition-all bg-zinc-50/50 dark:bg-zinc-900/30"
          >
            <input
              ref="fileInputRef"
              type="file"
              accept=".db,.sqlite,.bak"
              class="hidden"
              @change="handleFileSelect"
            />
            <FileArchive class="w-6 h-6 text-zinc-400 mx-auto mb-1" />
            <span class="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
              {{ selectedFile ? selectedFile.name : 'Haz clic o arrastra tu archivo .db aquí' }}
            </span>
            <span v-if="selectedFile" class="text-[10px] text-zinc-400 font-mono block mt-0.5">
              {{ (selectedFile.size / (1024 * 1024)).toFixed(2) }} MB
            </span>
          </div>

          <button
            type="button"
            @click="restoreBackup"
            :disabled="!selectedFile || isRestoring"
            class="w-full py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 active:bg-amber-700 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <Loader2 v-if="isRestoring" class="w-4 h-4 animate-spin" />
            <RefreshCw v-else class="w-4 h-4" />
            <span>{{ isRestoring ? 'Restaurando Base de Datos...' : 'Confirmar y Restaurar Base de Datos' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  HardDrive,
  Database,
  Archive,
  Download,
  Upload,
  FolderOpen,
  CheckCircle2,
  AlertTriangle,
  FileArchive,
  RefreshCw,
  Loader2
} from 'lucide-vue-next'
import ReportHeader from '~/components/ui/ReportHeader.vue'

const stats = ref<any>({})
const isDownloading = ref(false)
const isRestoring = ref(false)
const selectedFile = ref<File | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

const fetchStats = async () => {
  try {
    const res = await $fetch<{ success: boolean; stats: any }>('/api/backup/stats')
    if (res && res.success) {
      stats.value = res.stats
    }
  } catch (err) {
    console.error('Error al cargar stats:', err)
  }
}

const downloadBackup = async () => {
  isDownloading.value = true
  try {
    // Usar window.open o descarga de blob directa
    const response = await fetch('/api/backup/export')
    if (!response.ok) throw new Error('Error al descargar el archivo de respaldo')

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `SmartReport_Backup_${new Date().toISOString().slice(0, 10)}.db`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  } catch (err) {
    console.error('Error al descargar backup:', err)
    alert('No se pudo descargar la copia de seguridad.')
  } finally {
    isDownloading.value = false
  }
}

const triggerFileInput = () => {
  fileInputRef.value?.click()
}

const handleFileSelect = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    selectedFile.value = target.files[0]
  }
}

const handleFileDrop = (e: DragEvent) => {
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    selectedFile.value = e.dataTransfer.files[0]
  }
}

const restoreBackup = async () => {
  if (!selectedFile.value) return

  if (!confirm(`¿Confirmas restaurar la base de datos desde "${selectedFile.value.name}"? Los datos actuales serán reemplazados.`)) {
    return
  }

  isRestoring.value = true
  try {
    const formData = new FormData()
    formData.append('backupFile', selectedFile.value)

    const res = await $fetch<{ success: boolean; message: string; stats: any }>('/api/backup/restore', {
      method: 'POST',
      body: formData
    })

    if (res && res.success) {
      alert('¡Base de datos restaurada exitosamente!')
      selectedFile.value = null
      await fetchStats()
    }
  } catch (err: any) {
    console.error('Error al restaurar:', err)
    alert(err?.data?.message || err?.message || 'Error al restaurar la base de datos.')
  } finally {
    isRestoring.value = false
  }
}

onMounted(() => {
  fetchStats()
})
</script>
