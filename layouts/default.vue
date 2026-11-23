<template>
  <div class="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#090a0f] text-zinc-900 dark:text-zinc-100 selection:bg-brand-500 selection:text-white">
    <!-- Sidebar fija -->
    <AppSidebar />

    <!-- Contenido principal -->
    <div class="flex-1 flex flex-col pl-20 lg:pl-64 transition-all duration-300 min-w-0">
      <AppNavbar />

      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <slot />
      </main>

      <footer class="py-4 px-6 border-t border-zinc-200/80 dark:border-zinc-800/80 text-center text-xs text-zinc-400">
        SmartReport Enterprise &copy; {{ new Date().getFullYear() }} — Inteligencia Operacional & Exportación de Reportes
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppSidebar from '~/components/layout/AppSidebar.vue'
import AppNavbar from '~/components/layout/AppNavbar.vue'
</script>
