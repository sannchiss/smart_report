import { defineEventHandler, readBody, createError } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_PREFIX = 'asignacion_salas_'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const weekStart = String(body?.weekStart || '').trim()
  const weekEnd = String(body?.weekEnd || '').trim()

  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart) || !/^\d{4}-\d{2}-\d{2}$/.test(weekEnd)) {
    throw createError({ statusCode: 400, statusMessage: 'weekStart y weekEnd son obligatorios (YYYY-MM-DD).' })
  }

  const now = new Date().toISOString()
  const record = {
    weekStart,
    weekEnd,
    weekLabel: String(body?.weekLabel || `${weekStart} al ${weekEnd}`).trim(),
    dotacionFileName: String(body?.dotacionFileName || '').trim(),
    geoFileName: String(body?.geoFileName || '').trim(),
    summary: body?.summary || null,
    supervisorSummary: Array.isArray(body?.supervisorSummary) ? body.supervisorSummary : [],
    weekDates: Array.isArray(body?.weekDates) ? body.weekDates : [],
    rows: Array.isArray(body?.rows) ? body.rows : [],
    updatedAt: now
  }

  let syncedSupabase = false
  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { error } = await supabase.from('asignacion_salas_reports').upsert(
      [
        {
          week_start: record.weekStart,
          week_end: record.weekEnd,
          week_label: record.weekLabel,
          dotacion_file_name: record.dotacionFileName,
          geo_file_name: record.geoFileName,
          summary_json: record.summary,
          supervisor_summary_json: record.supervisorSummary,
          week_dates_json: record.weekDates,
          rows_json: record.rows,
          updated_at: now
        }
      ],
      { onConflict: 'week_start' }
    )
    if (!error) {
      syncedSupabase = true
    } else if (process.env.NETLIFY) {
      throw createError({ statusCode: 500, statusMessage: `Error Supabase: ${error.message}` })
    }
  } else if (process.env.NETLIFY) {
    throw createError({ statusCode: 503, statusMessage: 'Supabase no configurado en Netlify.' })
  }

  if (!process.env.NETLIFY) {
    try {
      const { getDb } = await import('~/server/utils/db')
      const db = getDb()
      db.prepare(`
        INSERT INTO app_settings (key, value, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
      `).run(`${SETTINGS_PREFIX}${weekStart}`, JSON.stringify(record), now)
    } catch {}
  }

  return { success: true, syncedSupabase, weekStart, updatedAt: now }
})
