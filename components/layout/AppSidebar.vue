<template>
  <aside
    class="fixed top-0 left-0 h-screen z-40 flex flex-col transition-all duration-300 border-r border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-xl"
    :class="[isCollapsed ? 'w-20' : 'w-64']"
  >
    <!-- Logo & Brand Header -->
    <div class="h-16 flex items-center justify-between px-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
      <NuxtLink to="/" class="flex items-center gap-3 overflow-hidden group">
        <div class="w-10 h-10 min-w-[2.5rem] rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-glow-sm shadow-brand-500/30 group-hover:scale-105 transition-transform">
          <BarChart3 class="w-5 h-5" />
        </div>
        <div v-if="!isCollapsed" class="flex flex-col truncate">
          <span class="font-bold text-sm tracking-tight text-zinc-900 dark:text-white flex items-center gap-1.5">
            SmartReport
            <span class="text-[10px] px-1.5 py-0.2 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded font-mono font-medium">v2.0</span>
          </span>
          <span class="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">Analítica & Reportería</span>
        </div>
      </NuxtLink>

      <button
        type="button"
        @click="isCollapsed = !isCollapsed"
        class="hidden lg:flex p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors"
        :title="isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'"
      >
        <PanelLeftClose v-if="!isCollapsed" class="w-4 h-4" />
        <PanelLeftOpen v-else class="w-4 h-4" />
      </button>
    </div>

    <!-- Navegación -->
    <div class="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      <!-- Sección General -->
      <div>
        <p v-if="!isCollapsed" class="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          General
        </p>
        <ul class="space-y-1">
          <li>
            <NuxtLink
              to="/"
              class="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group"
              :class="[
                $route.path === '/'
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-semibold border border-brand-500/20'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/80'
              ]"
            >
              <LayoutDashboard class="w-4 h-4 min-w-[1rem]" />
              <span v-if="!isCollapsed" class="truncate">Panel de Control</span>
            </NuxtLink>
          </li>

          <!-- Historial de Reportes -->
          <li>
            <NuxtLink
              to="/reports/history"
              class="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group"
              :class="[
                $route.path === '/reports/history'
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-semibold border border-brand-500/20'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/80'
              ]"
            >
              <History class="w-4 h-4 min-w-[1rem] text-indigo-500" />
              <span v-if="!isCollapsed" class="truncate">Historial Guardado</span>
            </NuxtLink>
          </li>
        </ul>
      </div>

      <!-- Sección Reportes Solicitados -->
      <div>
        <p v-if="!isCollapsed" class="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          Módulos de Reporte
        </p>
        <ul class="space-y-1">
          <li v-for="item in reportLinks" :key="item.to">
            <NuxtLink
              :to="item.to"
              class="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group relative"
              :class="[
                $route.path === item.to
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-semibold border border-brand-500/20'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/80'
              ]"
            >
              <component :is="item.icon" class="w-4 h-4 min-w-[1rem]" :class="item.iconColor" />
              <span v-if="!isCollapsed" class="truncate flex-1">{{ item.label }}</span>
              <span
                v-if="!isCollapsed && item.badge"
                class="text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold"
                :class="item.badgeClass"
              >
                {{ item.badge }}
              </span>
            </NuxtLink>
          </li>
        </ul>
      </div>

      <!-- Conexión a Base de Datos & Estado -->
      <div>
        <p v-if="!isCollapsed" class="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          Almacenamiento & Respaldos
        </p>
        <ul class="space-y-1">
          <li>
            <NuxtLink
              to="/settings/backups"
              class="flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all"
              :class="[
                $route.path === '/settings/backups'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/80 dark:hover:bg-zinc-900/80'
              ]"
            >
              <Database class="w-4 h-4 text-emerald-500 min-w-[1rem]" />
              <div v-if="!isCollapsed" class="flex flex-col truncate">
                <span class="text-zinc-800 dark:text-zinc-200 font-medium">SQLite Local</span>
                <span class="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  WAL Mode • Respaldos
                </span>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </div>
    </div>

    <!-- Pie de Sidebar: Perfil y Modo Oscuro -->
    <div class="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between">
      <div v-if="!isCollapsed" class="flex items-center gap-2.5 truncate">
        <div class="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-700 dark:text-zinc-300">
          SR
        </div>
        <div class="flex flex-col truncate">
          <span class="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">Operaciones Admin</span>
          <span class="text-[10px] text-zinc-400 truncate">admin@smartreport.cl</span>
        </div>
      </div>

      <ThemeToggle />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  BarChart3,
  LayoutDashboard,
  Clock,
  Target,
  ShoppingBag,
  Store,
  Building2,
  Database,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
  CalendarCheck
} from 'lucide-vue-next'
import ThemeToggle from '~/components/ui/ThemeToggle.vue'

const isCollapsed = ref(false)

const reportLinks = [
  {
    to: '/reports/jornadas-abiertas',
    label: 'Jornadas Abiertas',
    icon: Clock,
    iconColor: 'text-amber-500',
    badge: '18 Act.',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
  },
  {
    to: '/reports/fuera-rango',
    label: 'Marcas Fuera de Rango',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
    badge: 'Nuevo',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
  },
  {
    to: '/reports/teamcore',
    label: 'Reporte TeamCore',
    icon: Target,
    iconColor: 'text-brand-500',
    badge: 'OSA 94%',
    badgeClass: 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
  },
  {
    to: '/reports/asignacion-salas',
    label: 'Asignación Salas',
    icon: CalendarCheck,
    iconColor: 'text-emerald-500',
    badge: 'Nuevo',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
  },
  {
    to: '/reports/smu',
    label: 'Reporte SMU',
    icon: ShoppingBag,
    iconColor: 'text-rose-500',
    badge: 'Unimarc',
    badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
  },
  {
    to: '/reports/locales-pendientes',
    label: 'Locales Pendientes',
    icon: Store,
    iconColor: 'text-sky-500',
    badge: '42 pend.',
    badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
  },
  {
    to: '/reports/walmart',
    label: 'Reporte Walmart',
    icon: Building2,
    iconColor: 'text-blue-500',
    badge: 'Lider',
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
  }
]
</script>
