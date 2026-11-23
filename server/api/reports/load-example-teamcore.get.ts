import { defineEventHandler, getQuery } from 'h3'
import path from 'node:path'
import fs from 'node:fs'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const type = (query.type as string) || 'gestores' // 'gestores' | 'mercaderistas'

  const candidates = [
    path.join('C:', 'Users', 'sannc', 'Desktop', 'reportes covertidor Johanna', 'Reporte TeamCore'),
    path.join(process.cwd(), 'data example', 'Reporte TeamCore'),
    path.join(process.cwd(), 'data example')
  ]

  const fileName = type === 'mercaderistas'
    ? 'detalle_cumplimiento_de_visitas mercaderistas.csv'
    : 'detalle_cumplimiento_de_visitas gestores.csv'

  let targetPath = ''
  for (const dir of candidates) {
    const p = path.join(dir, fileName)
    if (fs.existsSync(p)) {
      targetPath = p
      break
    }
  }

  if (!targetPath) {
    throw createError({
      statusCode: 404,
      statusMessage: `No se encontró el archivo de ejemplo para ${type} en las rutas esperadas.`
    })
  }

  // Read file as buffer and then decode with fallback
  const buffer = fs.readFileSync(targetPath)
  let content = ''
  try {
    // Try UTF-8
    content = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    // Fallback to windows-1252 / latin1
    content = new TextDecoder('windows-1252').decode(buffer)
  }

  return {
    success: true,
    fileName,
    fileSize: buffer.length,
    reportType: type,
    content
  }
})
