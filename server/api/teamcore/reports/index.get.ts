import { defineEventHandler, getQuery, createError } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return { success: true, source: 'offline', reports: [] }
  }

  try {
    const query = getQuery(event)
    const type = String(query.type || '').trim()

    let req = supabase
      .from('teamcore_reports')
      .select('id, report_type, title, period_label, period_start, period_end, source_filename, total_workers, total_visitas, avg_sem1, avg_sem2, avg_sem3, avg_sem4, avg_sem5, avg_mensual, total_bonos, created_at')
      .order('period_start', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100)

    if (type === 'gestores' || type === 'mercaderistas') {
      req = req.eq('report_type', type)
    }

    const { data, error } = await req
    if (error) throw new Error(error.message)

    return {
      success: true,
      source: 'supabase',
      reports: data || []
    }
  } catch (err: any) {
    console.error('Error listando reportes TeamCore:', err)
    throw createError({ statusCode: 500, statusMessage: err.message })
  }
})
