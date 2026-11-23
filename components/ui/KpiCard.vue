<template>
  <div class="inspira-card inspira-card-hover p-5 relative overflow-hidden group">
    <!-- Glow de fondo interactivo -->
    <div
      class="absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-10 blur-2xl group-hover:opacity-20 transition-opacity pointer-events-none"
      :class="glowColorClass"
    ></div>

    <div class="flex items-start justify-between">
      <div class="space-y-1">
        <span class="text-xs font-semibold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase">
          {{ title }}
        </span>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white font-mono">
            {{ value }}
          </span>
          <span v-if="unit" class="text-xs text-zinc-400 font-medium">{{ unit }}</span>
        </div>
      </div>

      <div
        class="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
        :class="iconBgClass"
      >
        <component :is="icon" class="w-5 h-5" :class="iconColorClass" />
      </div>
    </div>

    <!-- Subtexto o tendencia -->
    <div v-if="trend || subtitle" class="mt-4 flex items-center gap-2 text-xs">
      <span
        v-if="trend"
        class="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md"
        :class="trendColorClass"
      >
        <span>{{ trend.startsWith('+') || trend.startsWith('-') ? '' : '+' }}{{ trend }}</span>
      </span>
      <span class="text-zinc-500 dark:text-zinc-400 truncate">
        {{ subtitle || 'vs. periodo anterior' }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    value: string | number
    unit?: string
    subtitle?: string
    trend?: string
    trendType?: 'positive' | 'negative' | 'neutral'
    icon: any
    color?: 'brand' | 'emerald' | 'amber' | 'rose' | 'sky'
  }>(),
  {
    color: 'brand',
    trendType: 'positive'
  }
)

const glowColorClass = computed(() => {
  switch (props.color) {
    case 'emerald': return 'bg-emerald-500'
    case 'amber': return 'bg-amber-500'
    case 'rose': return 'bg-rose-500'
    case 'sky': return 'bg-sky-500'
    default: return 'bg-brand-500'
  }
})

const iconBgClass = computed(() => {
  switch (props.color) {
    case 'emerald': return 'bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20'
    case 'amber': return 'bg-amber-500/10 text-amber-500 dark:bg-amber-500/20'
    case 'rose': return 'bg-rose-500/10 text-rose-500 dark:bg-rose-500/20'
    case 'sky': return 'bg-sky-500/10 text-sky-500 dark:bg-sky-500/20'
    default: return 'bg-brand-500/10 text-brand-500 dark:bg-brand-500/20'
  }
})

const iconColorClass = computed(() => {
  switch (props.color) {
    case 'emerald': return 'text-emerald-600 dark:text-emerald-400'
    case 'amber': return 'text-amber-600 dark:text-amber-400'
    case 'rose': return 'text-rose-600 dark:text-rose-400'
    case 'sky': return 'text-sky-600 dark:text-sky-400'
    default: return 'text-brand-600 dark:text-brand-400'
  }
})

const trendColorClass = computed(() => {
  if (props.trendType === 'positive') {
    return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/40'
  }
  if (props.trendType === 'negative') {
    return 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/50 dark:border-rose-800/40'
  }
  return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
})
</script>
