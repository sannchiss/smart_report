import fs from 'node:fs'
import ExcelJS from 'exceljs'
const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const val = v => String(v?.result ?? v ?? '').trim()
const d = new ExcelJS.Workbook(); await d.xlsx.readFile(dir + 'media_1793825130470_a83d185a.xlsx')
const dset = new Set(); const dws = d.worksheets[0]
for (let r = 2; r <= dws.rowCount; r++) { const x = val(dws.getRow(r).getCell(1).value).replace(/\./g, '').toUpperCase(); if (x) dset.add(x) }
const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(dir + 'media_1793825130470_319bb6f7.xlsx')
const ws = wb.worksheets[0]; const seen = {}
for (let r = 3; r <= ws.rowCount; r++) {
  const row = ws.getRow(r); const id = val(row.getCell(3).value).replace(/\./g, '').toUpperCase()
  if (!id || dset.has(id)) continue
  const k = id + ' | ' + val(row.getCell(2).value) + ' ' + val(row.getCell(1).value) + ' | ' + val(row.getCell(4).value) + ' | ' + val(row.getCell(28).value)
  seen[k] = (seen[k] || 0) + 1
}
console.log(seen)
// formato de grupos de mercaderistas matcheados: ejemplo de 12 grupos distintos
const g = new Set(); for (let r = 3; r <= ws.rowCount && g.size < 12; r += 701) g.add(val(ws.getRow(r).getCell(4).value)); console.log([...g])
