<template>
  <div class="relative w-full rounded-2xl overflow-hidden bg-white/50 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/70 p-4 transition-all">
    <!-- Header del Gráfico -->
    <div v-if="title || $slots.header" class="flex items-center justify-between mb-4">
      <div>
        <h4 v-if="title" class="text-sm font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
          {{ title }}
        </h4>
        <p v-if="subtitle" class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          {{ subtitle }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <slot name="actions" />
        <button
          type="button"
          @click="refreshChart"
          title="Refrescar gráfico"
          class="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors"
        >
          <RotateCw class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Contenedor ECharts -->
    <div :style="{ height: height }" class="w-full relative">
      <client-only>
        <v-chart
          ref="chartRef"
          :option="computedOption"
          :autoresize="true"
          :theme="isDark ? 'dark' : ''"
          class="w-full h-full"
        />
        <template #fallback>
          <div class="w-full h-full flex items-center justify-center text-xs text-zinc-400">
            Cargando visualización...
          </div>
        </template>
      </client-only>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RotateCw } from 'lucide-vue-next'
import type { EChartsOption } from 'echarts'

const props = withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    option: EChartsOption
    height?: string
  }>(),
  {
    height: '350px'
  }
)

const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const chartRef = ref<any>(null)

// Adaptación de opciones al modo oscuro / claro
const computedOption = computed(() => {
  const baseBg = 'transparent'
  const textColor = isDark.value ? '#94a3b8' : '#475569'
  const splitLineColor = isDark.value ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)'

  const merged = {
    backgroundColor: baseBg,
    textStyle: {
      fontFamily: 'Plus Jakarta Sans, sans-serif'
    },
    ...props.option
  }

  return merged
})

// Refrescar render
const refreshChart = () => {
  if (chartRef.value) {
    chartRef.value.resize()
  }
}

// Método expuesto para capturar snapshot en alta resolución para ExcelJS
const getChartBase64 = (): string | null => {
  try {
    if (!chartRef.value) return null
    // Obtenemos la instancia nativa de ECharts
    const instance = chartRef.value.chart || chartRef.value
    if (typeof instance.getDataURL === 'function') {
      return instance.getDataURL({
        type: 'png',
        pixelRatio: 2.5, // Alta resolución para Excel
        backgroundColor: '#ffffff' // Fondo blanco para que luzca perfecto en Excel
      })
    }
  } catch (err) {
    console.error('Error al capturar imagen del gráfico:', err)
  }
  return null
}

defineExpose({
  getChartBase64,
  refreshChart
})
</script>
