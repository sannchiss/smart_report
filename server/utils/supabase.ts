import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null = null
let initialized = false

/**
 * Retorna el cliente server-only de Supabase (usa Service Role / Secret Key).
 * Si faltan variables de entorno, retorna null para activar el fallback automático a SQLite.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (initialized) return cachedClient
  initialized = true

  const url = (process.env.SUPABASE_URL || '').trim()
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim()

  if (!url || !key) {
    return null
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })

  return cachedClient
}
