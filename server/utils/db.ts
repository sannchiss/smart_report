import Database from 'better-sqlite3'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import zlib from 'node:zlib'

let dbInstance: Database.Database | null = null

/**
 * Obtiene la ruta física para almacenar el archivo SQLite.
 * En Windows/Electron en producción: %APPDATA%/SmartReport/smartreport.db
 * En desarrollo local: ./data/smartreport.db
 */
export function getDbPath(): string {
  // 1. Ruta configurable por variable de entorno (Docker, VPS, servidores en la nube)
  if (process.env.DB_PATH) {
    const customPath = path.resolve(process.env.DB_PATH)
    const customDir = path.dirname(customPath)
    if (!fs.existsSync(customDir)) {
      fs.mkdirSync(customDir, { recursive: true })
    }
    return customPath
  }

  // 2. Si se ejecuta como aplicación de escritorio empaquetada con Electron
  if (process.env.ELECTRON === 'true') {
    const appData = process.env.APPDATA || (
      process.platform === 'darwin'
        ? path.join(os.homedir(), 'Library', 'Application Support')
        : path.join(os.homedir(), '.config')
    )
    const baseDir = path.join(appData, 'SmartReport')
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true })
    }
    return path.join(baseDir, 'smartreport.db')
  }

  // 3. Servidor web (tanto desarrollo como producción standalone)
  const localDir = path.resolve(process.cwd(), 'data')
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true })
  }
  return path.join(localDir, 'smartreport.db')
}

/**
 * Inicializa y retorna la instancia singleton de SQLite con WAL mode y migraciones.
 */
export function getDb(): Database.Database {
  if (dbInstance && dbInstance.open) {
    return dbInstance
  }

  const dbPath = getDbPath()
  dbInstance = new Database(dbPath)

  // Modo WAL (Write-Ahead Logging) para rendimiento concurrente de alta velocidad
  dbInstance.pragma('journal_mode = WAL')
  dbInstance.pragma('foreign_keys = ON')

  initMigrations(dbInstance)

  return dbInstance
}

/**
 * Cierra la base de datos de manera segura (útil para respaldos y reinicios)
 */
export function closeDb(): void {
  if (dbInstance && dbInstance.open) {
    dbInstance.close()
    dbInstance = null
  }
}

/**
 * Migraciones DDL automáticas al arranque del sistema
 */
function initMigrations(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS report_executions (
      id TEXT PRIMARY KEY,
      report_type TEXT NOT NULL,
      title TEXT NOT NULL,
      period TEXT,
      execution_date TEXT NOT NULL,
      source_files TEXT,
      parameters TEXT,
      summary_kpis TEXT,
      excel_filename TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_report_executions_type ON report_executions(report_type);
    CREATE INDEX IF NOT EXISTS idx_report_executions_date ON report_executions(execution_date);

    CREATE TABLE IF NOT EXISTS report_snapshots (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL,
      dataset_name TEXT NOT NULL,
      total_records INTEGER NOT NULL,
      compressed_data BLOB NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (report_id) REFERENCES report_executions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_report_snapshots_report_id ON report_snapshots(report_id);

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)
}

/**
 * Comprime cualquier estructura de datos en Buffer Gzip
 */
export function compressData(data: any): Buffer {
  const jsonStr = JSON.stringify(data)
  return zlib.gzipSync(Buffer.from(jsonStr, 'utf-8'), { level: 6 })
}

/**
 * Descomprime un Buffer Gzip y retorna el objeto original
 */
export function decompressData<T = any>(buffer: Buffer): T {
  const decompressed = zlib.gunzipSync(buffer)
  return JSON.parse(decompressed.toString('utf-8'))
}

/**
 * Obtiene métricas y estado actual de la base de datos
 */
export function getDbStats() {
  const db = getDb()
  const dbPath = getDbPath()
  let fileSize = 0
  if (fs.existsSync(dbPath)) {
    fileSize = fs.statSync(dbPath).size
  }

  const reportsCount = (db.prepare('SELECT COUNT(*) as count FROM report_executions').get() as any)?.count || 0
  const snapshotsCount = (db.prepare('SELECT COUNT(*) as count FROM report_snapshots').get() as any)?.count || 0

  return {
    path: dbPath,
    sizeBytes: fileSize,
    sizeFormatted: (fileSize / (1024 * 1024)).toFixed(2) + ' MB',
    totalReports: reportsCount,
    totalSnapshots: snapshotsCount,
    walMode: true
  }
}
