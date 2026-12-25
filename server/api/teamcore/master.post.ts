import { defineEventHandler, readBody, createError } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_KEY = 'teamcore_gestores_master_v2'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const workers = body?.workers

    if (!Array.isArray(workers)) {
      throw createError({ statusCode: 400, statusMessage: 'El campo "workers" debe ser un arreglo.' })
    }

    const now = new Date().toISOString()

    // 1. Espejo local en SQLite
    const db = getDb()
    db.prepare(`
      INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(SETTINGS_KEY, JSON.stringify(workers), now)

    // 2. Sincronizar con Supabase si está configurado
    let syncedSupabase = false
    const supabase = getSupabaseAdmin()
    if (supabase && workers.length > 0) {
      const payload = workers.map((w: any) => ({
        usuario: String(w.usuario || '').trim(),
        zona: String(w.zona || '').trim(),
        subgerente: String(w.subgerente || '').trim(),
        cargo: String(w.cargo || 'GESTOR VENTAS').trim(),
        nombre_tcore: String(w.nombreTcore || w.nombreCompleto || '').trim(),
        nombre_completo: String(w.nombreCompleto || w.nombreTcore || '').trim(),
        rut: String(w.rut || '').trim(),
        usuario_2: String(w.usuario2 || `${w.usuario}@ccu_cl`).trim(),
        cobertura_semanal: Math.round(Number(w.coberturaSemanal) || 15),
        cobertura_sem5: Math.round(Number(w.coberturaSem5 ?? (w.cargo === 'SUPERVISOR PT' ? 5 : w.coberturaSemanal)) || 5),
        val_prev: Math.round(Number(w.val31Aug) || 0),
        active: w.active !== false,
        updated_at: now
      }))

      const { error } = await supabase
        .from('teamcore_master_gestores')
        .upsert(payload, { onConflict: 'usuario' })

      if (!error) syncedSupabase = true
      else console.warn('Error sincronizando Gestores con Supabase:', error.message)
    }

    return {
      success: true,
      count: workers.length,
      syncedSupabase,
      updatedAt: now,
      message: syncedSupabase
        ? 'Maestros guardados en Supabase y SQLite.'
        : 'Maestros guardados localmente en SQLite.'
    }
  } catch (err: any) {
    throw createError({ statusCode: 500, statusMessage: err.message || 'Error guardando maestros.' })
  }
})
