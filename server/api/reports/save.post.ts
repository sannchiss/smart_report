import { defineEventHandler, readBody, createError } from 'h3'
import crypto from 'node:crypto'
import { getDb, compressData } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)

    const {
      reportType,
      title,
      period,
      sourceFiles = [],
      parameters = {},
      summaryKpis = {},
      excelFilename = '',
      notes = '',
      datasets = {}
    } = body || {}

    if (!reportType || !title) {
      throw createError({
        statusCode: 400,
        statusMessage: 'El tipo de reporte (reportType) y el título (title) son obligatorios.'
      })
    }

    const db = getDb()
    const reportId = crypto.randomUUID()
    const now = new Date().toISOString()

    // Usar transacción atómica para garantizar que reporte y snapshots se guarden juntos
    const insertExecution = db.prepare(`
      INSERT INTO report_executions (
        id, report_type, title, period, execution_date,
        source_files, parameters, summary_kpis, excel_filename, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const insertSnapshot = db.prepare(`
      INSERT INTO report_snapshots (
        id, report_id, dataset_name, total_records, compressed_data, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `)

    const transaction = db.transaction(() => {
      insertExecution.run(
        reportId,
        reportType,
        title,
        period || null,
        now,
        JSON.stringify(sourceFiles),
        JSON.stringify(parameters),
        JSON.stringify(summaryKpis),
        excelFilename || null,
        notes || null,
        now
      )

      let totalSnapshotsSaved = 0
      for (const [key, data] of Object.entries(datasets)) {
        if (data && Array.isArray(data)) {
          const snapshotId = crypto.randomUUID()
          const compressed = compressData(data)
          insertSnapshot.run(
            snapshotId,
            reportId,
            key,
            data.length,
            compressed,
            now
          )
          totalSnapshotsSaved++
        }
      }

      return totalSnapshotsSaved
    })

    const snapshotsCount = transaction()

    return {
      success: true,
      id: reportId,
      title,
      reportType,
      snapshotsCount,
      executionDate: now,
      message: 'Reporte guardado exitosamente en la base de datos local.'
    }
  } catch (err: any) {
    console.error('Error al guardar reporte en SQLite:', err)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Error interno al persistir el reporte en la base de datos.'
    })
  }
})
