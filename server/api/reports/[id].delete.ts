import { defineEventHandler, createError } from 'h3'
import { getDb } from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  try {
    const id = event.context.params?.id
    if (!id) {
      throw createError({ statusCode: 400, statusMessage: 'ID de reporte no suministrado.' })
    }

    const db = getDb()
    const deleteSnapshot = db.prepare('DELETE FROM report_snapshots WHERE report_id = ?')
    const deleteExecution = db.prepare('DELETE FROM report_executions WHERE id = ?')

    const transaction = db.transaction(() => {
      deleteSnapshot.run(id)
      const res = deleteExecution.run(id)
      return res.changes
    })

    const changes = transaction()

    if (changes === 0) {
      throw createError({ statusCode: 404, statusMessage: 'El reporte no existe o ya fue eliminado.' })
    }

    return {
      success: true,
      id,
      message: 'Reporte y datos asociados eliminados exitosamente.'
    }
  } catch (err: any) {
    console.error('Error al eliminar reporte:', err)
    throw createError({
      statusCode: err.statusCode || 500,
      statusMessage: err.statusMessage || 'Error al eliminar el reporte.'
    })
  }
})
