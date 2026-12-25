import { defineEventHandler, readBody, createError } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const ATTENDANCE_KEY = 'teamcore_gestores_attendance_v1'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const attendance = body?.attendance
    const reportType = body?.reportType === 'mercaderistas' ? 'mercaderistas' : 'gestores'

    if (!attendance || typeof attendance !== 'object') {
      throw createError({
        statusCode: 400,
        statusMessage: 'El campo "attendance" debe ser un objeto válido.'
      })
    }

    const now = new Date().toISOString()

    // 1. Espejo SQLite
    const db = getDb()
    const key = reportType === 'mercaderistas' ? 'teamcore_mercaderistas_attendance_v1' : ATTENDANCE_KEY
    db.prepare(`
      INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(key, JSON.stringify(attendance), now)

    // 2. Sincronizar con Supabase si está configurado
    let syncedSupabase = false
    const supabase = getSupabaseAdmin()
    if (supabase) {
      const rows: Array<{ report_type: string; usuario: string; fecha: string; estado: string; updated_at: string }> = []
      const validStates = new Set(['P', 'I', 'L', 'V'])

      for (const [usuario, datesMap] of Object.entries(attendance)) {
        if (!datesMap || typeof datesMap !== 'object') continue
        for (const [fecha, estado] of Object.entries(datesMap as Record<string, any>)) {
          const st = String(estado || '').trim().toUpperCase()
          if (validStates.has(st) && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
            rows.push({ report_type: reportType, usuario, fecha, estado: st, updated_at: now })
          }
        }
      }

      // Reemplazar registros de este report_type de forma limpia
      const { error: delErr } = await supabase
        .from('teamcore_attendance')
        .delete()
        .eq('report_type', reportType)

      if (!delErr) {
        let ok = true
        for (let i = 0; i < rows.length; i += 200) {
          const { error: insErr } = await supabase
            .from('teamcore_attendance')
            .insert(rows.slice(i, i + 200))
          if (insErr) {
            console.warn('Error sincronizando asistencias con Supabase:', insErr.message)
            ok = false
            break
          }
        }
        syncedSupabase = ok
      } else {
        console.warn('Error limpiando asistencias en Supabase:', delErr.message)
      }
    }

    return {
      success: true,
      syncedSupabase,
      updatedAt: now,
      message: syncedSupabase
        ? 'Asistencias guardadas en Supabase y SQLite.'
        : 'Asistencias guardadas localmente en SQLite.'
    }
  } catch (err: any) {
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Error interno al guardar asistencias.'
    })
  }
})
