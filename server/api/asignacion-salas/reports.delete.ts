import { defineEventHandler, getQuery, createError } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_PREFIX = 'asignacion_salas_'

export default defineEventHandler(async (event) => {
  const weekStart = String(getQuery(event).week || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    throw createError({ statusCode: 400, statusMessage: 'Parámetro week inválido (YYYY-MM-DD).' })
  }

  let syncedSupabase = false
  const supabase = getSupabaseAdmin()
  if (supabase) {
    const { error } = await supabase
      .from('asignacion_salas_reports')
      .delete()
      .eq('week_start', weekStart)
    if (!error) syncedSupabase = true
    else if (process.env.NETLIFY) {
      throw createError({ statusCode: 500, statusMessage: `Error Supabase: ${error.message}` })
    }
  } else if (process.env.NETLIFY) {
    throw createError({ statusCode: 503, statusMessage: 'Supabase no configurado en Netlify.' })
  }

  if (!process.env.NETLIFY) {
    try {
      const { getDb } = await import('~/server/utils/db')
      getDb().prepare('DELETE FROM app_settings WHERE key = ?').run(`${SETTINGS_PREFIX}${weekStart}`)
    } catch {}
  }

  return { success: true, syncedSupabase, weekStart }
})
