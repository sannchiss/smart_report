import { defineEventHandler, getQuery } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_PREFIX = 'asignacion_salas_'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const weekStart = typeof query.week === 'string' && query.week.trim() ? query.week.trim() : null

  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      if (weekStart) {
        const { data, error } = await supabase
          .from('asignacion_salas_reports')
          .select('*')
          .eq('week_start', weekStart)
          .maybeSingle()

        if (!error) {
          return {
            success: true,
            source: 'supabase',
            report: data
              ? {
                  weekStart: data.week_start,
                  weekEnd: data.week_end,
                  weekLabel: data.week_label || '',
                  dotacionFileName: data.dotacion_file_name || '',
                  geoFileName: data.geo_file_name || '',
                  summary: data.summary_json || null,
                  supervisorSummary: data.supervisor_summary_json || [],
                  weekDates: data.week_dates_json || [],
                  rows: data.rows_json || [],
                  updatedAt: data.updated_at || null
                }
              : null
          }
        }
        if (process.env.NETLIFY) {
          return { success: false, source: 'supabase', error: error.message, report: null }
        }
      } else {
        const { data, error } = await supabase
          .from('asignacion_salas_reports')
          .select('week_start, week_end, week_label, dotacion_file_name, geo_file_name, summary_json, updated_at')
          .order('week_start', { ascending: false })
          .limit(52)

        if (!error && Array.isArray(data)) {
          return {
            success: true,
            source: 'supabase',
            reports: data.map((r: any) => ({
              weekStart: r.week_start,
              weekEnd: r.week_end,
              weekLabel: r.week_label || '',
              dotacionFileName: r.dotacion_file_name || '',
              geoFileName: r.geo_file_name || '',
              summary: r.summary_json || null,
              updatedAt: r.updated_at || null
            }))
          }
        }
        if (error && process.env.NETLIFY) {
          return { success: false, source: 'supabase', error: error.message, reports: [] }
        }
      }
    } catch (err: any) {
      if (process.env.NETLIFY) {
        return { success: false, source: 'supabase', error: err?.message || 'Error Supabase', reports: [], report: null }
      }
    }
  } else if (process.env.NETLIFY) {
    return { success: false, source: 'offline', error: 'Supabase no configurado en Netlify.', reports: [], report: null }
  }

  // Fallback SQLite solo local
  try {
    const { getDb } = await import('~/server/utils/db')
    const db = getDb()
    if (weekStart) {
      const row = db
        .prepare('SELECT value FROM app_settings WHERE key = ?')
        .get(`${SETTINGS_PREFIX}${weekStart}`) as { value: string } | undefined
      return { success: true, source: 'sqlite', report: row?.value ? JSON.parse(row.value) : null }
    }
    const rows = db
      .prepare('SELECT value, updated_at FROM app_settings WHERE key LIKE ? ORDER BY key DESC LIMIT 52')
      .all(`${SETTINGS_PREFIX}%`) as Array<{ value: string; updated_at: string }>
    const reports = rows
      .map((r) => {
        try {
          const p = JSON.parse(r.value)
          return {
            weekStart: p.weekStart,
            weekEnd: p.weekEnd,
            weekLabel: p.weekLabel || '',
            dotacionFileName: p.dotacionFileName || '',
            geoFileName: p.geoFileName || '',
            summary: p.summary || null,
            updatedAt: p.updatedAt || r.updated_at
          }
        } catch {
          return null
        }
      })
      .filter(Boolean)
    return { success: true, source: 'sqlite', reports }
  } catch {
    return { success: true, source: 'empty', reports: [], report: null }
  }
})
