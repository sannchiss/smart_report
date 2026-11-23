import { defineEventHandler, setHeaders, createError } from 'h3'
import { getDb, getDbPath } from '~/server/utils/db'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

export default defineEventHandler(async (event) => {
  try {
    const db = getDb()
    const nowStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const tempFileName = `SmartReport_Backup_${nowStr}.db`
    const tempFilePath = path.join(os.tmpdir(), tempFileName)

    // Usar la función nativa online backup de SQLite para consistencia ACID
    await db.backup(tempFilePath)

    const fileBuffer = fs.readFileSync(tempFilePath)

    // Limpiar archivo temporal
    try {
      fs.unlinkSync(tempFilePath)
    } catch (e) {}

    setHeaders(event, {
      'Content-Type': 'application/vnd.sqlite3',
      'Content-Disposition': `attachment; filename="${tempFileName}"`,
      'Content-Length': fileBuffer.length.toString()
    })

    return fileBuffer
  } catch (err: any) {
    console.error('Error al exportar respaldo de SQLite:', err)
    throw createError({
      statusCode: 500,
      statusMessage: 'Error al generar el archivo de respaldo de la base de datos.'
    })
  }
})
