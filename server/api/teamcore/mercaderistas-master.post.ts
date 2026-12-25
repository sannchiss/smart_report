import { defineEventHandler, readBody, createError } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_KEY = 'teamcore_mercaderistas_master_v1'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const workers = body?.workers

    if (!Array.isArray(workers)) {
      throw createError({ statusCode: 400, statusMessage: 'El campo "workers" debe ser un arreglo.' })
    }

    const now = new Date().toISOString()

    // 1. Espejo SQLite
    const db = getDb()
    db.prepare(`
      INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(SETTINGS_KEY, JSON.stringify(workers), now)

    // 2. Sincronizar con Supabase
    let syncedSupabase = false
    const supabase = getSupabaseAdmin()
    if (supabase && workers.length > 0) {
      const payload = workers.map((w: any) => ({
        usuario: String(w.usuario || '').trim(),
        zona: String(w.zona || '').trim().toUpperCase(),
        subgerente: String(w.subgerente || '').trim().toUpperCase(),
        sucursal: String(w.sucursal || '').trim(),
        cadena: String(w.cadena || '').trim(),
        user_jefe_gestor: String(w.userJefeGestor || '').trim(),
        nombre_completo_gestor: String(w.nombreCompletoGestor || '').trim().toUpperCase(),
        id_truck: String(w.idTruck || '').trim(),
        sala: String(w.sala || '').trim(),
        nombre: String(w.nombre || w.usuario || '').trim(),
        rut: String(w.rut || '').trim(),
        cargo: String(w.cargo || 'MERCADERISTA').trim(),
        val_prev: Math.round(Number(w.valPrev) || 0),
        active: w.active !== false,
        updated_at: now
      }))

      // Upsert en lotes de 200
      let allOk = true
      for (let i = 0; i < payload.length; i += 200) {
        const { error } = await supabase
          .from('teamcore_master_mercaderistas')
          .upsert(payload.slice(i, i + 200), { onConflict: 'usuario' })
        if (error) {
          console.warn('Error sincronizando Mercaderistas con Supabase:', error.message)
          allOk = false
          break
        }
      }
      syncedSupabase = allOk
    }

    return {
      success: true,
      count: workers.length,
      syncedSupabase,
      updatedAt: now,
      message: syncedSupabase
        ? 'Mercaderistas guardados en Supabase y SQLite.'
        : 'Mercaderistas guardados localmente en SQLite.'
    }
  } catch (err: any) {
    throw createError({ statusCode: 500, statusMessage: err.message || 'Error guardando mercaderistas.' })
  }
})
