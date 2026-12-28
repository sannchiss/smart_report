// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  srcDir: '.',
  future: {
    compatibilityVersion: 3
  },
  ssr: false,

  components: [
    {
      path: '~/components',
      pathPrefix: false
    }
  ],

  app: {
    head: {
      title: 'SmartReport - Plataforma de Inteligencia y Reportería',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Plataforma empresarial de generación, visualización y exportación de reportes a Excel con gráficos.' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap' }
      ]
    }
  },

  css: ['~/assets/css/main.css'],

  modules: [
    '@nuxtjs/tailwindcss',
    '@vueuse/nuxt',
    '@pinia/nuxt'
  ],

  build: {
    transpile: ['echarts', 'vue-echarts', 'resize-detector']
  },

  experimental: {
    appManifest: false
  },

  vite: {
    resolve: {
      alias: {
        '#app-manifest': '\0#app-manifest'
      }
    },
    server: {
      allowedHosts: true,
      hmr: {
        overlay: false
      }
    },
    plugins: [
      {
        name: 'vite-plugin-fix-app-manifest',
        enforce: 'pre',
        resolveId(id: string) {
          if (id === '#app-manifest' || id.includes('#app-manifest')) {
            return '\0#app-manifest'
          }
        },
        load(id: string) {
          if (id === '\0#app-manifest' || id === '#app-manifest' || id.includes('#app-manifest')) {
            return 'export default {}; export const manifest = {};'
          }
        }
      }
    ]
  },

  nitro: {
    preset: process.env.NITRO_PRESET || 'node-server'
  },

  devServer: {
    port: 3000
  },

  typescript: {
    strict: true
  }
})
