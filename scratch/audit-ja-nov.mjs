import ExcelJS from 'exceljs'

const up = 'C:/Users/sannc/.gemini/antigravity/brain/fd13a1b5-1cd3-4ad5-b38d-3e7e00d96744/.user_uploaded/'
const GA = up + 'media_1793819021740_159277e4.xlsx'
const DOT = up + 'media_1793819021737_191474b2.xlsx'

const txt = (v) => {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toISOString()
  if (typeof v === 'object') {
    if ('result' in v) return txt(v.result)
    if ('richText' in v) return v.richText.map(t => t.text).join('')
    if ('text' in v) return String(v.text)
  }
  return String(v).trim()
}

// ---------- DOT ----------
const wbD = new ExcelJS.Workbook(); await wbD.xlsx.readFile(DOT)
const wsD = wbD.worksheets[0]
console.log('DOT sheets:', wbD.worksheets.map(w => w.name), 'rows', wsD.rowCount, 'cols', wsD.columnCount)
const hdr = {}
wsD.getRow(1).eachCell((c, i) => { hdr[i] = txt(c.value) })
console.log('DOT headers:', Object.entries(hdr).map(([i, h]) => `${i}:${h}`).join(' | '))

// ---------- GA ----------
const wbG = new ExcelJS.Workbook(); await wbG.xlsx.readFile(GA)
const wsG = wbG.worksheets[0]
console.log('\nGA sheets:', wbG.worksheets.map(w => w.name), 'rows', wsG.rowCount, 'cols', wsG.columnCount)
for (let r = 1; r <= 4; r++) console.log(`GA R${r}:`, (wsG.getRow(r).values || []).slice(1).map(txt).join(' | '))

const stats = { rows: 0, byDate: {}, permiso: {}, jj: {}, cargo: {}, tipo2: {} }
for (let r = 3; r <= wsG.rowCount; r++) {
  const row = wsG.getRow(r)
  if (!txt(row.getCell(3).value)) continue
  stats.rows++
  const fecha = txt(row.getCell(5).value)
  const permiso = txt(row.getCell(6).value) || '(vacío)'
  const jj = txt(row.getCell(21).value) || '(vacío)'
  const t2 = txt(row.getCell(13).value) || '(vacío)'
  const cargo = txt(row.getCell(28).value).toUpperCase() || '(vacío)'
  const d = (stats.byDate[fecha] ||= { total: 0, jjM: 0, jjM_ninguno: 0 })
  d.total++
  if (jj.toUpperCase().includes('M')) { d.jjM++; if (permiso.toLowerCase() === 'ninguno') d.jjM_ninguno++ }
  stats.permiso[permiso] = (stats.permiso[permiso] || 0) + 1
  stats.jj[jj] = (stats.jj[jj] || 0) + 1
  stats.tipo2[t2] = (stats.tipo2[t2] || 0) + 1
  stats.cargo[cargo] = (stats.cargo[cargo] || 0) + 1
}
console.log('\nGA filas:', stats.rows)
console.log('Por fecha:', stats.byDate)
console.log('Permiso:', stats.permiso)
console.log('JJ (col 21):', stats.jj)
console.log('Tipo2 (col 13):', stats.tipo2)
console.log('Cargo GA (col 28):', stats.cargo)
