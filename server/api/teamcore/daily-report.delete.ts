import { defineEventHandler, getQuery, createError } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_PREFIX = 'teamcore_daily_report_'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const reportDate = String(query.date || '').trim()
  const moduleParam = String(query.module || 'all').trim()

  if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) {
    throw createError({ statusCode: 400, statusMessage: 'El parámetro "date" debe tener formato YYYY-MM-DD.' })
  }
  if (!['all', 'gestores', 'mercaderistas'].includes(moduleParam)) {
    throw createError({ statusCode: 400, statusMessage: 'El parámetro "module" debe ser all, gestores o mercaderistas.' })
  }

  const key = `${SETTINGS_PREFIX}${reportDate}`
  const db = getDb()
  const now = new Date().toISOString()

  let remainingStatus: string | null = null

  // 1. Actualizar o eliminar espejo local SQLite
  if (moduleParam === 'all') {
    db.prepare('DELETE FROM app_settings WHERE key = ?').run(key)
  } else {
    const existingRow = db
      .prepare('SELECT value FROM app_settings WHERE key = ?')
      .get(key) as { value: string } | undefined

    if (existingRow?.value) {
      try {
        const parsed = JSON.parse(existingRow.value)
        if (moduleParam === 'gestores') {
          parsed.gestoresLoadedAt = null
          parsed.gestoresFileName = ''
          parsed.gestoresSummary = null
          parsed.gestoresTd = null
          parsed.gestoresRows = null
          parsed.gestoresMatrixJson = null
        } else {
          parsed.mercaderistasLoadedAt = null
          parsed.mercaderistasFileName = ''
          parsed.mercaderistasSummary = null
          parsed.mercaderistasTd = null
          parsed.mercaderistasRows = null
          parsed.mercaderistasMatrixJson = null
        }

        const hasG = !!parsed.gestoresLoadedAt
        const hasM = !!parsed.mercaderistasLoadedAt

        if (!hasG && !hasM) {
          db.prepare('DELETE FROM app_settings WHERE key = ?').run(key)
          remainingStatus = null
        } else {
          parsed.status = hasG ? 'parcial_gestores' : 'parcial_mercaderistas'
          parsed.updatedAt = now
          remainingStatus = parsed.status
          db.prepare(`
            INSERT INTO app_settings (key, value, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
          `).run(key, JSON.stringify(parsed), now)
        }
      } catch {
        db.prepare('DELETE FROM app_settings WHERE key = ?').run(key)
      }
    }
  }

  // 2. Sincronizar eliminación en Supabase
  let syncedSupabase = false
  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      if (moduleParam === 'all') {
        const { error } = await supabase
          .from('teamcore_daily_reports')
          .delete()
          .eq('report_date', reportDate)
        if (!error) syncedSupabase = true
      } else {
        const { data: remote } = await supabase
          .from('teamcore_daily_reports')
          .select('gestores_loaded_at, mercaderistas_loaded_at')
          .eq('report_date', reportDate)
          .maybeSingle()

        if (remote) {
          const hasG = moduleParam !== 'gestores' && !!remote.gestores_loaded_at
          const hasM = moduleParam !== 'mercaderistas' && !!remote.mercaderistas_loaded_at

          if (!hasG && !hasM) {
            const { error } = await supabase
              .from('teamcore_daily_reports')
              .delete()
              .eq('report_date', reportDate)
            if (!error) {
              syncedSupabase = true
              remainingStatus = null
            }
          } else {
            const nextStatus = hasG ? 'parcial_gestores' : 'parcial_mercaderistas'
            const patch: Record<string, any> = {
              status: nextStatus,
              updated_at: now
            }
            if (moduleParam === 'gestores') {
              patch.gestores_loaded_at = null
              patch.gestores_file_name = ''
              patch.gestores_summary = null
              patch.gestores_td = null
              patch.gestores_rows = null
              patch.gestores_matrix_json = null
            } else {
              patch.mercaderistas_loaded_at = null
              patch.mercaderistas_file_name = ''
              patch.mercaderistas_summary = null
              patch.mercaderistas_td = null
              patch.mercaderistas_rows = null
              patch.mercaderistas_matrix_json = null
            }
            const { error } = await supabase
              .from('teamcore_daily_reports')
              .update(patch)
              .eq('report_date', reportDate)
            if (!error) {
              syncedSupabase = true
              remainingStatus = nextStatus
            }
          }
        }
      }
    } catch (err) {
      console.warn('Error eliminando en Supabase teamcore_daily_reports:', err)
    }
  }

  return {
    success: true,
    syncedSupabase,
    reportDate,
    module: moduleParam,
    remainingStatus
  }
})
