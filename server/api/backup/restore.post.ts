import { defineEventHandler, readMultipartFormData, createError } from 'h3'
import { getDb, getDbPath, closeDb, getDbStats } from '~/server/utils/db'
import fs from 'node:fs'

const SQLITE_HEADER = 'SQLite format 3\0'

export default defineEventHandler(async (event) => {
  try {
    const formData = await readMultipartFormData(event)
    if (!formData || formData.length === 0) {
      throw createError({ statusCode: 400, statusMessage: 'No se envió ningún archivo de respaldo.' })
    }

    const fileItem = formData.find(f => f.name === 'backupFile' || f.filename)
    if (!fileItem || !fileItem.data) {
      throw createError({ statusCode: 400, statusMessage: 'Archivo de respaldo no válido.' })
    }

    const buffer = fileItem.data

    // Validar cabecera mágica de SQLite
    const header = buffer.subarray(0, 16).toString('utf-8')
    if (!header.startsWith('SQLite format 3')) {
      throw createError({
        statusCode: 400,
        statusMessage: 'El archivo subido no es una base de datos SQLite válida de SmartReport.'
      })
    }

    // Cerrar instancia activa
    closeDb()

    // Reemplazar archivo de base de datos
    const targetPath = getDbPath()
    fs.writeFileSync(targetPath, buffer)

    // Eliminar posibles archivos WAL / SHM antiguos para evitar inconsistencias
    try {
      if (fs.existsSync(`${targetPath}-wal`)) fs.unlinkSync(`${targetPath}-wal`)
      if (fs.existsSync(`${targetPath}-shm`)) fs.unlinkSync(`${targetPath}-shm`)
    } catch (e) {}

    // Reabrir e inicializar
    getDb()
    const stats = getDbStats()

    return {
      success: true,
      message: 'Base de datos restaurada exitosamente.',
      stats
    }
  } catch (err: any) {
    console.error('Error al restaurar respaldo:', err)
    // Asegurar que la base de datos se reabra
    try { getDb() } catch (e) {}
    throw createError({
      statusCode: err.statusCode || 500,
      statusMessage: err.statusMessage || 'Error al procesar la restauración del respaldo.'
    })
  }
})
