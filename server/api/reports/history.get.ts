import { defineEventHandler, getQuery, createError } from 'h3'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const type = (query.type as string)?.trim()
    const search = (query.search as string)?.trim()
    const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 200)
    const offset = Math.max(Number(query.offset) || 0, 0)

    const db = getDb()

    let sql = 'SELECT * FROM report_executions WHERE 1=1'
    const params: any[] = []

    if (type && type !== 'all') {
      sql += ' AND report_type = ?'
      params.push(type)
    }

    if (search) {
      sql += ' AND (title LIKE ? OR period LIKE ? OR notes LIKE ? OR excel_filename LIKE ?)'
      const term = `%${search}%`
      params.push(term, term, term, term)
    }

    // Contar total de registros coincidentes
    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total')
    const total = (db.prepare(countSql).get(...params) as any)?.total || 0

    // Ordenar por fecha de ejecución descendente con paginación
    sql += ' ORDER BY execution_date DESC LIMIT ? OFFSET ?'
    params.push(limit, offset)

    const rows = db.prepare(sql).all(...params) as any[]

    const reports = rows.map((row) => {
      let sourceFiles = []
      let parameters = {}
      let summaryKpis = {}

      try {
        if (row.source_files) sourceFiles = JSON.parse(row.source_files)
      } catch (e) {}

      try {
        if (row.parameters) parameters = JSON.parse(row.parameters)
      } catch (e) {}

      try {
        if (row.summary_kpis) summaryKpis = JSON.parse(row.summary_kpis)
      } catch (e) {}

      return {
        id: row.id,
        reportType: row.report_type,
        title: row.title,
        period: row.period,
        executionDate: row.execution_date,
        sourceFiles,
        parameters,
        summaryKpis,
        excelFilename: row.excel_filename,
        notes: row.notes,
        createdAt: row.created_at
      }
    })

    return {
      success: true,
      total,
      limit,
      offset,
      reports
    }
  } catch (err: any) {
    console.error('Error al consultar historial de reportes:', err)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Error al obtener el historial de reportes.'
    })
  }
})
