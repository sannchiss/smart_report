import { defineEventHandler } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'
import { MERCADERISTAS_MASTER_CATALOG } from '~/utils/mercaderistasMaster'

const SETTINGS_KEY = 'teamcore_mercaderistas_master_v1'

export default defineEventHandler(async () => {
  // 1. Intentar Supabase primero
  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('teamcore_master_mercaderistas')
        .select('*')
        .order('zona', { ascending: true })
        .order('nombre', { ascending: true })

      if (!error && Array.isArray(data) && data.length > 0) {
        const workers = data.map((r: any) => ({
          usuario: r.usuario,
          zona: r.zona,
          subgerente: r.subgerente || '',
          sucursal: r.sucursal || '',
          cadena: r.cadena || '',
          userJefeGestor: r.user_jefe_gestor || '',
          nombreCompletoGestor: r.nombre_completo_gestor || '',
          idTruck: r.id_truck || '',
          sala: r.sala || '',
          nombre: r.nombre,
          rut: r.rut || '',
          cargo: r.cargo || 'MERCADERISTA',
          valPrev: Number(r.val_prev) || 0,
          active: r.active !== false
        }))
        return { success: true, source: 'supabase', updatedAt: new Date().toISOString(), workers }
      }
    } catch (err) {
      console.warn('Supabase master mercaderistas fallback a SQLite:', err)
    }
  }

  // 2. Fallback SQLite
  try {
    const db = getDb()
    const row = db
      .prepare('SELECT value, updated_at FROM app_settings WHERE key = ?')
      .get(SETTINGS_KEY) as { value: string; updated_at: string } | undefined

    if (row && row.value) {
      const parsed = JSON.parse(row.value)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return { success: true, source: 'sqlite', updatedAt: row.updated_at, workers: parsed }
      }
    }
  } catch (err: any) {
    console.error('Error SQLite maestros Mercaderistas:', err)
  }

  return { success: true, source: 'default', updatedAt: null, workers: MERCADERISTAS_MASTER_CATALOG }
})
