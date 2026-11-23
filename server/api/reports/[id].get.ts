import { defineEventHandler, createError } from 'h3'
import { getDb, decompressData } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  try {
    const id = event.context.params?.id
    if (!id) {
      throw createError({ statusCode: 400, statusMessage: 'ID de reporte no suministrado.' })
    }

    const db = getDb()
    const reportRow = db.prepare('SELECT * FROM report_executions WHERE id = ?').get(id) as any

    if (!reportRow) {
      throw createError({ statusCode: 404, statusMessage: `Reporte con ID ${id} no encontrado.` })
    }

    const snapshotRows = db.prepare('SELECT * FROM report_snapshots WHERE report_id = ?').all(id) as any[]

    const datasets: Record<string, any> = {}
    for (const snap of snapshotRows) {
      try {
        datasets[snap.dataset_name] = decompressData(snap.compressed_data)
      } catch (err) {
        console.error(`Error al descomprimir snapshot ${snap.dataset_name}:`, err)
        datasets[snap.dataset_name] = []
      }
    }

    let sourceFiles = []
    let parameters = {}
    let summaryKpis = {}

    try {
      if (reportRow.source_files) sourceFiles = JSON.parse(reportRow.source_files)
    } catch (e) {}

    try {
      if (reportRow.parameters) parameters = JSON.parse(reportRow.parameters)
    } catch (e) {}

    try {
      if (reportRow.summary_kpis) summaryKpis = JSON.parse(reportRow.summary_kpis)
    } catch (e) {}

    return {
      success: true,
      report: {
        id: reportRow.id,
        reportType: reportRow.report_type,
        title: reportRow.title,
        period: reportRow.period,
        executionDate: reportRow.execution_date,
        sourceFiles,
        parameters,
        summaryKpis,
        excelFilename: reportRow.excel_filename,
        notes: reportRow.notes,
        createdAt: reportRow.created_at
      },
      datasets
    }
  } catch (err: any) {
    console.error('Error al obtener reporte por ID:', err)
    throw createError({
      statusCode: err.statusCode || 500,
      statusMessage: err.statusMessage || 'Error al obtener el reporte detallado.'
    })
  }
})
