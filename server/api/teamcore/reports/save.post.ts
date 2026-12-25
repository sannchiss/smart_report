import { defineEventHandler, readBody, createError } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseAdmin()
  if (!supabase) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Supabase no está configurado en el servidor (.env).'
    })
  }

  try {
    const body = await readBody(event)
    const {
      reportType,
      title,
      periodLabel,
      periodStart,
      periodEnd,
      sourceFilename = '',
      summary = {},
      rawMatrixJson = null,
      rows = []
    } = body || {}

    if (!reportType || !['gestores', 'mercaderistas'].includes(reportType)) {
      throw createError({ statusCode: 400, statusMessage: 'reportType inválido.' })
    }
    if (!title || !periodStart || !periodEnd) {
      throw createError({ statusCode: 400, statusMessage: 'title, periodStart y periodEnd son obligatorios.' })
    }

    const { data: insertedReport, error: repErr } = await supabase
      .from('teamcore_reports')
      .insert({
        report_type: reportType,
        title: String(title).trim(),
        period_label: String(periodLabel || `${periodStart} al ${periodEnd}`).trim(),
        period_start: periodStart,
        period_end: periodEnd,
        source_filename: sourceFilename || '',
        total_workers: Number(summary.totalWorkers) || rows.length,
        total_visitas: Number(summary.totalVisitas) || 0,
        avg_sem1: Number(summary.avgSem1) || 0,
        avg_sem2: Number(summary.avgSem2) || 0,
        avg_sem3: Number(summary.avgSem3) || 0,
        avg_sem4: Number(summary.avgSem4) || 0,
        avg_sem5: Number(summary.avgSem5) || 0,
        avg_mensual: Number(summary.avgMensual) || 0,
        total_bonos: Math.round(Number(summary.totalBonos) || 0),
        raw_matrix_json: rawMatrixJson
      })
      .select('id, created_at')
      .single()

    if (repErr || !insertedReport) {
      throw new Error(repErr?.message || 'Error al insertar cabecera del reporte.')
    }

    const reportId = insertedReport.id

    if (Array.isArray(rows) && rows.length > 0) {
      const payload = rows.map((r: any) => ({
        report_id: reportId,
        report_type: reportType,
        usuario: String(r.usuario || '').trim(),
        nombre: String(r.nombre || '').trim(),
        zona: String(r.zona || '').trim(),
        subgerente: String(r.subgerente || '').trim(),
        gestor_a_cargo: String(r.gestorACargo || '').trim(),
        cargo: String(r.cargo || '').trim(),
        sem1_cob: Math.round(Number(r.sem1Cob) || 0),
        sem1_real: Math.round(Number(r.sem1Real) || 0),
        sem1_pct: Number(r.sem1Pct) || 0,
        sem2_cob: Math.round(Number(r.sem2Cob) || 0),
        sem2_real: Math.round(Number(r.sem2Real) || 0),
        sem2_pct: Number(r.sem2Pct) || 0,
        sem3_cob: Math.round(Number(r.sem3Cob) || 0),
        sem3_real: Math.round(Number(r.sem3Real) || 0),
        sem3_pct: Number(r.sem3Pct) || 0,
        sem4_cob: Math.round(Number(r.sem4Cob) || 0),
        sem4_real: Math.round(Number(r.sem4Real) || 0),
        sem4_pct: Number(r.sem4Pct) || 0,
        sem5_cob: Math.round(Number(r.sem5Cob) || 0),
        sem5_real: Math.round(Number(r.sem5Real) || 0),
        sem5_pct: Number(r.sem5Pct) || 0,
        total_cob: Math.round(Number(r.totalCob) || 0),
        total_real: Math.round(Number(r.totalReal) || 0),
        cumplimiento_mensual: Number(r.cumplimientoMensual) || 0,
        bono_teamcore: Math.round(Number(r.bonoTeamcore) || 0),
        daily_visits: r.dailyVisits || {}
      }))

      // Insertar en lotes de 200 para evitar payloads excesivos
      const chunkSize = 200
      for (let i = 0; i < payload.length; i += chunkSize) {
        const chunk = payload.slice(i, i + chunkSize)
        const { error: rowErr } = await supabase.from('teamcore_report_rows').insert(chunk)
        if (rowErr) {
          await supabase.from('teamcore_reports').delete().eq('id', reportId)
          throw new Error(`Error al insertar filas del reporte: ${rowErr.message}`)
        }
      }
    }

    return {
      success: true,
      id: reportId,
      rowsSaved: rows.length,
      createdAt: insertedReport.created_at,
      message: `Reporte guardado en Supabase (${rows.length} registros).`
    }
  } catch (err: any) {
    console.error('Error guardando reporte TeamCore en Supabase:', err)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Error interno al guardar reporte en Supabase.'
    })
  }
})
