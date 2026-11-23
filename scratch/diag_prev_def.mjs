import fs from 'node:fs'
import ExcelJS from 'exceljs'
const f = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/media_1793825488377_96d63b64.xlsx'
const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(f)
const ws = wb.getWorksheet('JA')
const val = v => String(v?.result ?? v ?? '').trim()
console.log('hdr', JSON.stringify(ws.getRow(2).values.slice(1).map(val)))
const colM = {}, combos = {}
let n = 0
for (let r = 3; r <= ws.rowCount; r++) {
  const row = ws.getRow(r)
  if (!val(row.getCell(3).value)) continue
  n++
  for (let c = 1; c <= 35; c++) if (val(row.getCell(c).value).toUpperCase() === 'M') colM[c] = (colM[c] || 0) + 1
}
console.log('rows', n, 'celdas "M" por columna', colM)
// combos permiso x (col9 tipo, col13 tipo2, col17, col21) con M
const perm = {}
for (let r = 3; r <= ws.rowCount; r++) {
  const row = ws.getRow(r)
  if (!val(row.getCell(3).value)) continue
  const flags = [9, 13, 17, 21].filter(c => val(row.getCell(c).value).toUpperCase().includes('M')).join(',')
  if (flags) { const k = val(row.getCell(6).value) + ' | M en cols ' + flags + ' | cargo ' + val(row.getCell(29).value).slice(0, 14); perm[k] = (perm[k] || 0) + 1 }
}
console.log(perm)
// muestra de 3 filas con M en col 21
let shown = 0
for (let r = 3; r <= ws.rowCount && shown < 3; r++) {
  const row = ws.getRow(r)
  if (val(row.getCell(21).value).toUpperCase() === 'M') { console.log(r, JSON.stringify(row.values.slice(1, 36).map(val))); shown++ }
}
