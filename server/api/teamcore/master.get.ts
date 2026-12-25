import { defineEventHandler } from 'h3'
import { getDb } from '~/server/utils/db'
import { getSupabaseAdmin } from '~/server/utils/supabase'
import { GESTORES_MASTER_CATALOG } from '~/utils/gestoresMaster'

const SETTINGS_KEY = 'teamcore_gestores_master_v2'

export default defineEventHandler(async () => {
  // 1. Intentar cargar desde Supabase primero
  const supabase = getSupabaseAdmin()
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('teamcore_master_gestores')
        .select('*')
        .order('zona', { ascending: true })
        .order('nombre_completo', { ascending: true })

      if (!error && Array.isArray(data) && data.length > 0) {
        const workers = data.map((r: any) => ({
          usuario: r.usuario,
          zona: r.zona,
          subgerente: r.subgerente || '',
          cargo: r.cargo || 'GESTOR VENTAS',
          nombreTcore: r.nombre_tcore || r.nombre_completo,
          nombreCompleto: r.nombre_completo,
          rut: r.rut || '',
          usuario2: r.usuario_2 || `${r.usuario}@ccu_cl`,
          coberturaSemanal: Number(r.cobertura_semanal) || 15,
          coberturaSem5: Number(r.cobertura_sem5) || (r.cargo === 'SUPERVISOR PT' ? 5 : Number(r.cobertura_semanal) || 15),
          val31Aug: Number(r.val_prev) || 0,
          active: r.active !== false
        }))
        return { success: true, source: 'supabase', updatedAt: new Date().toISOString(), workers }
      }
    } catch (err) {
      console.warn('Supabase master gestores fallback a SQLite:', err)
    }
  }

  // 2. Fallback automático a SQLite local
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
    console.error('Error SQLite maestros Gestores:', err)
  }

  return { success: true, source: 'default', updatedAt: null, workers: GESTORES_MASTER_CATALOG }
})
