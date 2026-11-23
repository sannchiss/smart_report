#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const serverEntry = path.join(rootDir, '.output', 'server', 'index.mjs')

// Manejo global de excepciones para evitar que el servicio se caiga por errores imprevistos
process.on('uncaughtException', (err) => {
  console.error('⚠️ [ALERTA] Excepción no capturada capturada por supervisor:', err.message)
  if (err.stack) console.error(err.stack)
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ [ALERTA] Promesa rechazada no controlada:', reason)
})

// Si no existe la compilación previa (.output), compilar automáticamente
if (!fs.existsSync(serverEntry)) {
  console.log('📦 No se encontró el bundle de producción en .output/server.')
  console.log('⚡ Compilando la aplicación para producción (nuxt build)...')

  const buildResult = spawnSync('npx', ['nuxt', 'build'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, NODE_ENV: 'production' }
  })

  if (buildResult.status !== 0) {
    console.error('❌ Error durante la compilación de Nuxt.')
    process.exit(buildResult.status || 1)
  }
  console.log('✅ Compilación completada con éxito.\n')
}

const port = process.env.PORT || process.env.NITRO_PORT || 3000
const host = process.env.HOST || process.env.NITRO_HOST || '0.0.0.0'
process.env.PORT = port.toString()
process.env.NITRO_PORT = port.toString()
process.env.HOST = host
process.env.NITRO_HOST = host

console.log(`====================================================`)
console.log(`🌐 SmartReport Enterprise - Servidor de Producción`)
console.log(`📍 URL Local:    http://localhost:${port}`)
console.log(`🌍 Red / Wi-Fi:  http://0.0.0.0:${port} (o con tu IP local)`)
console.log(`📂 Entrypoint:   ${serverEntry}`)
console.log(`🛡️ Protección contra caídas: ACTIVA`)
console.log(`====================================================\n`)

// Cargar dinámicamente el servidor Nitro de producción
const serverUrl = 'file://' + serverEntry.replace(/\\/g, '/')
try {
  await import(serverUrl)
} catch (error) {
  console.error('❌ Error fatal al iniciar el servidor Nitro:', error)
  process.exit(1)
}
