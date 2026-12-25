import { defineEventHandler, getQuery } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const ATTENDANCE_KEY = 'teamcore_gestores_attendance_v1'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const reportType = String(query.type || 'gestores').trim() === 'mercaderistas' ? 'mercaderistas' : 'gestores'

  // 1. Intentar Supabase primero
  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('teamcore_attendance')
        .select('usuario, fecha, estado')
        .eq('report_type', reportType)

      if (!error && Array.isArray(data)) {
        const attendance: Record<string, Record<string, string>> = {}
        for (const row of data) {
          if (!attendance[row.usuario]) attendance[row.usuario] = {}
          attendance[row.usuario][row.fecha] = row.estado
        }
        return {
          success: true,
          source: 'supabase',
          updatedAt: new Date().toISOString(),
          attendance
        }
      }
    } catch (err) {
      console.warn('Supabase attendance fallback a SQLite:', err)
    }
  }

  // 2. Fallback SQLite
  try {
    const db = getDb()
    const key = reportType === 'mercaderistas' ? 'teamcore_mercaderistas_attendance_v1' : ATTENDANCE_KEY
    const row = db
      .prepare('SELECT value, updated_at FROM app_settings WHERE key = ?')
      .get(key) as { value: string; updated_at: string } | undefined

    if (row && row.value) {
      return {
        success: true,
        source: 'sqlite',
        updatedAt: row.updated_at,
        attendance: JSON.parse(row.value)
      }
    }
  } catch (err: any) {
    console.error('Error SQLite asistencias:', err)
  }

  return { success: true, source: 'empty', updatedAt: null, attendance: {} }
})
