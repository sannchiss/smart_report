-- =====================================================================
-- SmartReport — Esquema Unificado Idempotente para Supabase
-- Módulos: Gestores / Supervisores y Mercaderistas
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query -> Run
-- =====================================================================

-- 1. Dotación fija de Gestores / Supervisores
CREATE TABLE IF NOT EXISTS gestores_maestro (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  rut TEXT DEFAULT '',
  cargo TEXT NOT NULL DEFAULT 'GESTOR VENTAS',
  zona TEXT NOT NULL,
  subgerente TEXT NOT NULL DEFAULT '',
  cobertura_semanal INTEGER NOT NULL DEFAULT 15,
  cobertura_sem5 INTEGER NOT NULL DEFAULT 15,
  val_prev INTEGER NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gestores_maestro_zona ON gestores_maestro (zona);
CREATE INDEX IF NOT EXISTS idx_gestores_maestro_activo ON gestores_maestro (activo);

-- 2. Dotación fija de Mercaderistas
CREATE TABLE IF NOT EXISTS mercaderistas_maestro (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  rut TEXT DEFAULT '',
  cargo TEXT NOT NULL DEFAULT 'MERCADERISTA',
  sala TEXT DEFAULT '',
  cadena TEXT DEFAULT '',
  sucursal TEXT DEFAULT '',
  id_truck TEXT DEFAULT '',
  user_jefe_gestor TEXT DEFAULT '',
  nombre_gestor TEXT NOT NULL DEFAULT '',
  subgerente TEXT NOT NULL DEFAULT '',
  zona TEXT NOT NULL,
  val_prev INTEGER NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mercaderistas_maestro_zona ON mercaderistas_maestro (zona);
CREATE INDEX IF NOT EXISTS idx_mercaderistas_maestro_gestor ON mercaderistas_maestro (nombre_gestor);
CREATE INDEX IF NOT EXISTS idx_mercaderistas_maestro_activo ON mercaderistas_maestro (activo);

-- 3. Respaldo unificado de cortes históricos (Gestores y Mercaderistas)
CREATE TABLE IF NOT EXISTS historico_reportes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_modulo TEXT NOT NULL CHECK (tipo_modulo IN ('gestores', 'mercaderistas')),
  periodo_mes TEXT NOT NULL,             -- Ej: '2026-12' o 'Diciembre 2026'
  fecha_corte DATE NOT NULL,             -- Ej: '2026-12-25'
  nombre_archivo TEXT DEFAULT '',
  data_base_json JSONB,
  matriz_consolidada_json JSONB,
  td_resumen_json JSONB,
  total_visitas INTEGER NOT NULL DEFAULT 0,
  cumplimiento_global NUMERIC(6,4) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tipo_modulo, periodo_mes)
);

CREATE INDEX IF NOT EXISTS idx_historico_reportes_modulo_fecha
  ON historico_reportes (tipo_modulo, fecha_corte DESC);

-- 4. Registro Diario Consolidado (1 fila por fecha_corte, 2 bloques independientes)
CREATE TABLE IF NOT EXISTS teamcore_daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date DATE UNIQUE NOT NULL,
  period_label TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'parcial_gestores'
    CHECK (status IN ('parcial_gestores', 'parcial_mercaderistas', 'consolidado')),
  -- Bloque A: Supervisores / Gestores (aislado)
  gestores_loaded_at TIMESTAMPTZ,
  gestores_file_name TEXT DEFAULT '',
  gestores_summary JSONB,
  gestores_td JSONB,
  gestores_rows JSONB,
  gestores_matrix_json JSONB,
  -- Bloque B: Mercaderistas (aislado)
  mercaderistas_loaded_at TIMESTAMPTZ,
  mercaderistas_file_name TEXT DEFAULT '',
  mercaderistas_summary JSONB,
  mercaderistas_td JSONB,
  mercaderistas_rows JSONB,
  mercaderistas_matrix_json JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Migración idempotente para instancias existentes
ALTER TABLE teamcore_daily_reports
  ADD COLUMN IF NOT EXISTS gestores_matrix_json JSONB,
  ADD COLUMN IF NOT EXISTS mercaderistas_matrix_json JSONB;

CREATE INDEX IF NOT EXISTS idx_daily_reports_date
  ON teamcore_daily_reports (report_date DESC);

-- 5. Módulo Asignación Salas (Dotación Vigente × GeoVictoria, 1 corte por semana Lunes-Domingo)
CREATE TABLE IF NOT EXISTS asignacion_salas_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start DATE UNIQUE NOT NULL,
  week_end DATE NOT NULL,
  week_label TEXT NOT NULL DEFAULT '',
  dotacion_file_name TEXT DEFAULT '',
  geo_file_name TEXT DEFAULT '',
  summary_json JSONB,
  supervisor_summary_json JSONB,
  week_dates_json JSONB,
  rows_json JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_asignacion_salas_week
  ON asignacion_salas_reports (week_start DESC);
