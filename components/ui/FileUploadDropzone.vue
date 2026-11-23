<template>
  <div
    class="relative rounded-2xl border-2 border-dashed transition-all duration-300 p-8 text-center cursor-pointer group select-none overflow-hidden"
    :class="[
      isDragging
        ? 'border-brand-500 bg-brand-500/10 scale-[1.01] shadow-glow-md'
        : 'border-zinc-300 dark:border-zinc-700/80 hover:border-brand-500/60 dark:hover:border-brand-500/60 bg-white/50 dark:bg-zinc-900/30 hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60 shadow-sm'
    ]"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
    @click="triggerFileInput"
  >
    <!-- Hidden native file input -->
    <input
      ref="fileInputRef"
      type="file"
      :accept="accept"
      class="hidden"
      @change="onInputChange"
    />

    <!-- Glow decorativo al arrastrar -->
    <div
      v-if="isDragging"
      class="absolute inset-0 bg-gradient-to-r from-brand-500/10 via-indigo-500/10 to-teal-500/10 pointer-events-none animate-pulse"
    ></div>

    <div class="relative z-10 max-w-lg mx-auto flex flex-col items-center space-y-4 pointer-events-none">
      <!-- Icono animado -->
      <div
        class="w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-inner"
        :class="[
          isDragging
            ? 'bg-brand-500 text-white scale-110 rotate-3 shadow-glow-sm'
            : isProcessing
            ? 'bg-amber-500/10 text-amber-500 animate-spin'
            : 'bg-brand-500/10 text-brand-600 dark:text-brand-400 group-hover:scale-105 group-hover:bg-brand-500/20'
        ]"
      >
        <Loader2 v-if="isProcessing" class="w-8 h-8" />
        <ArrowDownToLine v-else-if="isDragging" class="w-8 h-8 animate-bounce" />
        <UploadCloud v-else class="w-8 h-8" />
      </div>

      <!-- Textos -->
      <div class="space-y-1">
        <h4 class="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-center gap-2">
          <span>{{ isDragging ? '¡Suelta el archivo aquí!' : title }}</span>
          <span
            v-if="badgeText"
            class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20"
          >
            {{ badgeText }}
          </span>
        </h4>

        <p class="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
          {{ isDragging ? 'El archivo será procesado automáticamente al soltarlo' : description }}
        </p>
      </div>

      <!-- Botón o indicador de archivo cargado -->
      <div class="pt-2 pointer-events-auto flex flex-wrap items-center justify-center gap-3">
        <div
          v-if="loadedFileName"
          class="flex items-center gap-2"
        >
          <div
            class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-medium shadow-sm"
          >
            <CheckCircle2 class="w-4 h-4 text-emerald-500 shrink-0" />
            <span class="font-mono truncate max-w-xs">{{ loadedFileName }}</span>
            <span class="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">Listo</span>
          </div>

          <button
            type="button"
            :disabled="isProcessing"
            @click.stop="triggerFileInput"
            class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-all cursor-pointer"
            title="Reemplazar archivo"
          >
            <FileSpreadsheet class="w-3.5 h-3.5" />
            <span>Cambiar</span>
          </button>
        </div>

        <button
          v-else
          type="button"
          :disabled="isProcessing"
          @click.stop="triggerFileInput"
          class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-500 active:bg-brand-700 rounded-xl transition-all shadow-md hover:shadow-glow-sm cursor-pointer disabled:opacity-50"
        >
          <FileSpreadsheet class="w-4 h-4" />
          <span>{{ isProcessing ? 'Procesando archivo...' : buttonLabel }}</span>
        </button>

        <slot name="extra-actions" />
      </div>

      <!-- Ayuda de formatos admitidos -->
      <div class="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono pt-1">
        Arrastra y suelta tu archivo aquí • Formatos admitidos: {{ accept }}
      </div>
    </div>

    <!-- Overlay animado al arrastrar encima -->
    <div
      v-if="isDragging"
      class="absolute inset-0 z-30 bg-brand-600/15 dark:bg-brand-500/20 border-2 border-brand-500 rounded-2xl flex flex-col items-center justify-center backdrop-blur-sm pointer-events-none transition-all"
    >
      <div class="w-16 h-16 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-glow-md animate-bounce mb-3">
        <ArrowDownToLine class="w-8 h-8" />
      </div>
      <p class="text-base font-bold text-zinc-900 dark:text-white">¡Suelta tu archivo Excel aquí!</p>
      <p class="text-xs text-brand-600 dark:text-brand-400 mt-1 font-semibold">El archivo se cargará y procesará de inmediato</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  Loader2,
  ArrowDownToLine
} from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    buttonLabel?: string
    accept?: string
    isProcessing?: boolean
    loadedFileName?: string
    badgeText?: string
  }>(),
  {
    title: 'Importar Archivo Excel',
    description: 'Arrastra y suelta tu archivo aquí, o haz clic en el área para examinar tus carpetas.',
    buttonLabel: 'Seleccionar Archivo',
    accept: '.xlsx, .xls',
    isProcessing: false
  }
)

const emit = defineEmits<{
  (e: 'file-selected', file: File): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
let dragCounter = 0

const triggerFileInput = () => {
  if (fileInputRef.value && !props.isProcessing) {
    fileInputRef.value.value = ''
    fileInputRef.value.click()
  }
}

const onDragEnter = (e: DragEvent) => {
  e.preventDefault()
  dragCounter++
  isDragging.value = true
}

const onDragOver = (e: DragEvent) => {
  e.preventDefault()
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = 'copy'
  }
  isDragging.value = true
}

const onDragLeave = (e: DragEvent) => {
  e.preventDefault()
  dragCounter--
  if (dragCounter <= 0) {
    isDragging.value = false
    dragCounter = 0
  }
}

const onDrop = (event: DragEvent) => {
  event.preventDefault()
  event.stopPropagation()
  isDragging.value = false
  dragCounter = 0

  const files = event.dataTransfer?.files
  if (!files || files.length === 0) return

  const file = files[0]
  emit('file-selected', file)
}

const onInputChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  emit('file-selected', file)
}
</script>
