import { defineEventHandler, readBody, createError } from 'h3'
import { getSupabaseAdmin } from '~/server/utils/supabase'

const SETTINGS_PREFIX = 'teamcore_daily_report_'

const computeStatus = (hasGestores: boolean, hasMercaderistas: boolean) => {
  if (hasGestores && hasMercaderistas) return 'consolidado'
  if (hasGestores) return 'parcial_gestores'
  return 'parcial_mercaderistas'
}

const buildRanking = (rows: any[] | null | undefined) => {
  if (!Array.isArray(rows) || rows.length === 0) return { top3: [], bottom3: [] }
  const valid = rows
    .filter((r) => Number.isFinite(Number(r?.cumplimientoMensual)))
    .map((r) => ({
      nombre: String(r.nombre || r.nombreCompleto || r.nombreTcore || r.usuario || '').trim(),
      zona: String(r.zona || '').trim(),
      pct: Number(r.cumplimientoMensual) || 0,
      real: Math.round(Number(r.totalReal) || 0),
      cob: Math.round(Number(r.totalCob) || 0)
    }))
    .filter((r) => r.nombre && r.cob > 0)

  const sortedDesc = [...valid].sort((a, b) => b.pct - a.pct)
  const sortedAsc = [...valid].sort((a, b) => a.pct - b.pct)
  return {
    top3: sortedDesc.slice(0, 3),
    bottom3: sortedAsc.slice(0, 3)
  }
}

const enrichSummary = (summary: any, rows: any[] | null | undefined) => {
  const base = summary && typeof summary === 'object' ? { ...summary } : {}
  if (!Array.isArray(base.top3) || !Array.isArray(base.bottom3)) {
    const ranking = buildRanking(rows)
    base.top3 = ranking.top3
    base.bottom3 = ranking.bottom3
  }
  if (!Number.isFinite(Number(base.totalVisitas)) && Array.isArray(rows)) {
    base.totalVisitas = rows.reduce((acc, r) => acc + (Number(r?.totalReal) || 0), 0)
  }
  return base
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const moduleType = body?.module as 'gestores' | 'mercaderistas'
    const reportDate = String(body?.reportDate || new Date().toISOString().slice(0, 10)).trim()

    if (moduleType !== 'gestores' && moduleType !== 'mercaderistas') {
      throw createError({ statusCode: 400, statusMessage: 'El campo "module" debe ser "gestores" o "mercaderistas".' })
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) {
      throw createError({ statusCode: 400, statusMessage: 'El campo "reportDate" debe tener formato YYYY-MM-DD.' })
    }

    const now = new Date().toISOString()
    const rows = body?.rows ?? null
    const summary = enrichSummary(body?.summary, rows)
    const fileName = String(body?.fileName || '').trim()
    const periodLabel = String(body?.periodLabel || '').trim()
    const td = body?.td ?? null
    const hasMatrix = body?.matrixJson !== undefined

    // 1. Guardar en Supabase (prioritario, funciona tanto en local como en Netlify Functions)
    let syncedSupabase = false
    let finalStatus = computeStatus(moduleType === 'gestores', moduleType === 'mercaderistas')
    const supabase = getSupabaseAdmin()

    if (supabase) {
      const { data: remote } = await supabase
        .from('teamcore_daily_reports')
        .select('gestores_loaded_at, mercaderistas_loaded_at, period_label, gestores_file_name, mercaderistas_file_name')
        .eq('report_date', reportDate)
        .maybeSingle()

      const hasG = moduleType === 'gestores' || !!remote?.gestores_loaded_at
      const hasM = moduleType === 'mercaderistas' || !!remote?.mercaderistas_loaded_at
      finalStatus = computeStatus(hasG, hasM)

      const patch: Record<string, any> = {
        report_date: reportDate,
        period_label: periodLabel || remote?.period_label || '',
        status: finalStatus,
        updated_at: now
      }

      if (moduleType === 'gestores') {
        patch.gestores_loaded_at = now
        patch.gestores_file_name = fileName || remote?.gestores_file_name || ''
        patch.gestores_summary = summary
        patch.gestores_td = td
        patch.gestores_rows = rows
        if (hasMatrix) patch.gestores_matrix_json = body.matrixJson
      } else {
        patch.mercaderistas_loaded_at = now
        patch.mercaderistas_file_name = fileName || remote?.mercaderistas_file_name || ''
        patch.mercaderistas_summary = summary
        patch.mercaderistas_td = td
        patch.mercaderistas_rows = rows
        if (hasMatrix) patch.mercaderistas_matrix_json = body.matrixJson
      }

      const { error } = await supabase
        .from('teamcore_daily_reports')
        .upsert([patch], { onConflict: 'report_date' })

      if (!error) {
        syncedSupabase = true
      } else {
        console.warn('Error upsert teamcore_daily_reports en Supabase:', error.message)
        if (process.env.NETLIFY) {
          throw createError({ statusCode: 500, statusMessage: `Error Supabase: ${error.message}` })
        }
      }
    } else if (process.env.NETLIFY) {
      throw createError({
        statusCode: 503,
        statusMessage: 'Faltan variables SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en Netlify.'
      })
    }

    // 2. Espejo SQLite solo fuera de Netlify (lazy import)
    if (!process.env.NETLIFY) {
      try {
        const { getDb } = await import('~/server/utils/db')
        const db = getDb()
        const key = `${SETTINGS_PREFIX}${reportDate}`
        const existingRow = db
          .prepare('SELECT value FROM app_settings WHERE key = ?')
          .get(key) as { value: string } | undefined

        let current: Record<string, any> = {
          reportDate,
          periodLabel,
          gestoresLoadedAt: null,
          gestoresFileName: '',
          gestoresSummary: null,
          gestoresTd: null,
          gestoresRows: null,
          mercaderistasLoadedAt: null,
          mercaderistasFileName: '',
          mercaderistasSummary: null,
          mercaderistasTd: null,
          mercaderistasRows: null
        }
        if (existingRow?.value) {
          try { current = { ...current, ...JSON.parse(existingRow.value) } } catch {}
        }
        if (periodLabel) current.periodLabel = periodLabel

        if (moduleType === 'gestores') {
          current.gestoresLoadedAt = now
          current.gestoresFileName = fileName || current.gestoresFileName || ''
          current.gestoresSummary = summary
          current.gestoresTd = td
          current.gestoresRows = rows
          if (hasMatrix) current.gestoresMatrixJson = body.matrixJson
        } else {
          current.mercaderistasLoadedAt = now
          current.mercaderistasFileName = fileName || current.mercaderistasFileName || ''
          current.mercaderistasSummary = summary
          current.mercaderistasTd = td
          current.mercaderistasRows = rows
          if (hasMatrix) current.mercaderistasMatrixJson = body.matrixJson
        }

        current.status = computeStatus(!!current.gestoresLoadedAt, !!current.mercaderistasLoadedAt)
        current.updatedAt = now
        if (!syncedSupabase) finalStatus = current.status

        db.prepare(`
          INSERT INTO app_settings (key, value, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
        `).run(key, JSON.stringify(current), now)
      } catch (sqliteErr) {
        console.warn('No se pudo guardar espejo SQLite:', sqliteErr)
      }
    }

    return {
      success: true,
      syncedSupabase,
      reportDate,
      status: finalStatus,
      updatedAt: now
    }
  } catch (err: any) {
    throw createError({ statusCode: err?.statusCode || 500, statusMessage: err?.message || 'Error guardando reporte diario consolidado.' })
  }
})
