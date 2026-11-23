import { defineNuxtPlugin } from '#app'
import VChart from 'vue-echarts'
import * as echarts from 'echarts'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.component('VChart', VChart)
})
