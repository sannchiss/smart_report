import ExcelJS from 'exceljs'

const base = 'C:/Users/sannc/Desktop/reportes covertidor Johanna/Reporte Jornadas Abiertas/Report JA 14-10-2026/'
const files = {
  dot: base + 'Vigentes 14-10-2026 DOT.xlsx',
  ga: base + 'GestióndeAsistencia del 07 al 14 de octubre.xlsx'
}

const fmt = (v) => {
  if (v instanceof Date) return `${String(v.getUTCDate()).padStart(2, '0')}-${String(v.getUTCMonth() + 1).padStart(2, '0')}-${v.getUTCFullYear()}`
  if (v && typeof v === 'object' && 'result' in v) return fmt(v.result)
  return String(v ?? '').trim()
}

for (const [k, f] of Object.entries(files)) {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(f)
  console.log(`\n===== ${k.toUpperCase()} =====`)
  wb.eachSheet(ws => {
    console.log(`Hoja "${ws.name}" filas=${ws.rowCount} cols=${ws.columnCount}`)
    for (let r = 1; r <= Math.min(3, ws.rowCount); r++) {
      console.log(`  R${r}:`, (ws.getRow(r).values || []).slice(1, 16).map(fmt).join(' | '))
    }
  })
  if (k === 'ga') {
    const ws = wb.worksheets[0]
    // Buscar columna Fecha en cabeceras
    let headerRow = 1, fechaCol = -1, idCol = -1
    for (let r = 1; r <= 5 && fechaCol < 0; r++) {
      ws.getRow(r).eachCell((c, col) => {
        const t = fmt(c.value).toLowerCase()
        if (t === 'fecha') { fechaCol = col; headerRow = r }
        if (t.startsWith('identificador') || t === 'rut') idCol = col
      })
    }
    console.log(`Columna Fecha=${fechaCol} Identificador=${idCol} header=${headerRow}`)
    const byDate = {}
    const ids = new Set()
    for (let r = headerRow + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r)
      const d = fmt(row.getCell(fechaCol).value)
      if (!d) continue
      byDate[d] = (byDate[d] || 0) + 1
      if (idCol > 0) ids.add(fmt(row.getCell(idCol).value))
    }
    console.log('Registros por fecha:', byDate)
    console.log('Dias distintos:', Object.keys(byDate).length, ' Personas distintas:', ids.size)
  }
}
