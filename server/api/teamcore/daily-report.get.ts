import { defineEventHandler, getQuery } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_PREFIX = 'teamcore_daily_report_'

const mapSupabaseRow = (r: any) => ({
  reportDate: r.report_date,
  periodLabel: r.period_label || '',
  status: r.status,
  gestoresLoadedAt: r.gestores_loaded_at || null,
  gestoresFileName: r.gestores_file_name || '',
  gestoresSummary: r.gestores_summary || null,
  gestoresTd: r.gestores_td || null,
  gestoresRows: r.gestores_rows || null,
  gestoresMatrixJson: r.gestores_matrix_json || null,
  mercaderistasLoadedAt: r.mercaderistas_loaded_at || null,
  mercaderistasFileName: r.mercaderistas_file_name || '',
  mercaderistasSummary: r.mercaderistas_summary || null,
  mercaderistasTd: r.mercaderistas_td || null,
  mercaderistasRows: r.mercaderistas_rows || null,
  mercaderistasMatrixJson: r.mercaderistas_matrix_json || null,
  updatedAt: r.updated_at || null
})

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const reportDate = typeof query.date === 'string' && query.date.trim() ? query.date.trim() : null

  // 1. Intentar Supabase primero
  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      if (reportDate) {
        const { data, error } = await supabase
          .from('teamcore_daily_reports')
          .select('*')
          .eq('report_date', reportDate)
          .maybeSingle()

        if (!error) {
          return {
            success: true,
            source: 'supabase',
            report: data ? mapSupabaseRow(data) : null
          }
        }
        console.warn('Error Supabase daily-report detail:', error.message)
        if (process.env.NETLIFY) {
          return { success: false, source: 'supabase', error: error.message, report: null }
        }
      } else {
        const { data, error } = await supabase
          .from('teamcore_daily_reports')
          .select('report_date, period_label, status, gestores_loaded_at, gestores_file_name, gestores_summary, mercaderistas_loaded_at, mercaderistas_file_name, mercaderistas_summary, updated_at')
          .order('report_date', { ascending: false })
          .limit(60)

        if (!error && Array.isArray(data)) {
          return {
            success: true,
            source: 'supabase',
            dates: data.map((r: any) => ({
              reportDate: r.report_date,
              periodLabel: r.period_label || '',
              status: r.status,
              gestoresLoadedAt: r.gestores_loaded_at || null,
              gestoresFileName: r.gestores_file_name || '',
              gestoresSummary: r.gestores_summary || null,
              mercaderistasLoadedAt: r.mercaderistas_loaded_at || null,
              mercaderistasFileName: r.mercaderistas_file_name || '',
              mercaderistasSummary: r.mercaderistas_summary || null,
              updatedAt: r.updated_at || null
            }))
          }
        }
        if (error) {
          console.warn('Error Supabase daily-report list:', error.message)
          if (process.env.NETLIFY) {
            return { success: false, source: 'supabase', error: error.message, dates: [] }
          }
        }
      }
    } catch (err: any) {
      console.warn('Supabase daily-report fallback:', err)
      if (process.env.NETLIFY) {
        return { success: false, source: 'supabase', error: err?.message || 'Error Supabase', report: null, dates: [] }
      }
    }
  } else if (process.env.NETLIFY) {
    return {
      success: false,
      source: 'offline',
      error: 'Faltan variables SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en Netlify.',
      report: null,
      dates: []
    }
  }

  // 2. Fallback SQLite solo local (lazy import para no romper Netlify Functions)
  try {
    const { getDb } = await import('~/server/utils/db')
    const db = getDb()
    if (reportDate) {
      const row = db
        .prepare('SELECT value, updated_at FROM app_settings WHERE key = ?')
        .get(`${SETTINGS_PREFIX}${reportDate}`) as { value: string; updated_at: string } | undefined

      return {
        success: true,
        source: 'sqlite',
        report: row?.value ? JSON.parse(row.value) : null
      }
    }

    const rows = db
      .prepare('SELECT key, value, updated_at FROM app_settings WHERE key LIKE ? ORDER BY key DESC LIMIT 60')
      .all(`${SETTINGS_PREFIX}%`) as Array<{ key: string; value: string; updated_at: string }>

    const dates = rows
      .map((r) => {
        try {
          const parsed = JSON.parse(r.value)
          return {
            reportDate: parsed.reportDate,
            periodLabel: parsed.periodLabel || '',
            status: parsed.status,
            gestoresLoadedAt: parsed.gestoresLoadedAt || null,
            gestoresFileName: parsed.gestoresFileName || '',
            gestoresSummary: parsed.gestoresSummary || null,
            mercaderistasLoadedAt: parsed.mercaderistasLoadedAt || null,
            mercaderistasFileName: parsed.mercaderistasFileName || '',
            mercaderistasSummary: parsed.mercaderistasSummary || null,
            updatedAt: parsed.updatedAt || r.updated_at
          }
        } catch {
          return null
        }
      })
      .filter(Boolean)

    return { success: true, source: 'sqlite', dates }
  } catch (err: any) {
    console.error('Error SQLite daily-report:', err)
    return { success: true, source: 'empty', report: null, dates: [] }
  }
})
