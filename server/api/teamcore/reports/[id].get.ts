import { defineEventHandler, getRouterParam, createError } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseAdmin()
  if (!supabase) {
    throw createError({ statusCode: 503, statusMessage: 'Supabase no configurado.' })
  }

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ID de reporte requerido.' })
  }

  try {
    const { data: report, error: repErr } = await supabase
      .from('teamcore_reports')
      .select('*')
      .eq('id', id)
      .single()

    if (repErr || !report) {
      throw createError({ statusCode: 404, statusMessage: 'Reporte no encontrado en Supabase.' })
    }

    const { data: rows, error: rowsErr } = await supabase
      .from('teamcore_report_rows')
      .select('*')
      .eq('report_id', id)
      .order('zona', { ascending: true })
      .order('nombre', { ascending: true })

    if (rowsErr) throw new Error(rowsErr.message)

    return {
      success: true,
      report,
      rows: rows || []
    }
  } catch (err: any) {
    throw createError({ statusCode: err.statusCode || 500, statusMessage: err.message })
  }
})
