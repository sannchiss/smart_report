import fs from 'node:fs'
import ExcelJS from 'exceljs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const val = v => String(v?.result ?? v ?? '').trim()
const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
const dot = await p.parseDotacionFile(mk('media_1793840515528_f30313d7.xlsx', 'dot.xlsx'))
const ja = await p.parseAsistenciaFile(mk('media_1793840515526_87ba4490.xlsx', 'ja.xlsx'), dot)
const cnt = (arr, f) => arr.reduce((m, r) => ((m[f(r)] = (m[f(r)] || 0) + 1), m), {})
console.log('APP: dot', dot.length, 'ja', ja.length, 'abiertas(estricto)', ja.filter(r => r.esJornadaAbierta).length)
const td = p.generateTDZona(ja)
console.log(td.dates.join(' '))
td.table1.rows.forEach((r, i) => console.log(r.rowKey, JSON.stringify(Object.values(r.dates)), r.totalGeneral, '| turnos', td.table2.rows[i].totalGeneral))

// reporte de referencia
const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(dir + 'media_1793840515526_608ee29d.xlsx')
const ws = wb.getWorksheet('TD ZONA')
console.log('REF TD ZONA'); for (const r of [5, 6, 7, 8, 9, 10, 15, 16, 17, 18, 19]) console.log(r, JSON.stringify(ws.getRow(r).values.slice(1, 10).map(x => x?.result ?? x)))
// reglas alternativas sobre GA cruda
const ga = new ExcelJS.Workbook(); await ga.xlsx.readFile(dir + 'media_1793840515526_87ba4490.xlsx')
const g = ga.worksheets[0]
const dotCargo = new Map(dot.map(d => [d.rutCompleto, d.descripcionCargo]))
let all = 0, ning = 0, perm = {}, jjM_ninguno_merc = 0, jjM_any_merc = 0
for (let r = 3; r <= g.rowCount; r++) {
  const row = g.getRow(r); const id = val(row.getCell(3).value).replace(/\./g, '').toUpperCase(); if (!id) continue
  if (val(row.getCell(21).value).toUpperCase() !== 'M') continue
  const cargo = (dotCargo.get(id) || val(row.getCell(28).value)).toUpperCase()
  const merc = cargo.startsWith('MERCADERISTA')
  const per = val(row.getCell(6).value) || 'Ninguno'
  if (merc) { jjM_any_merc++; perm[per] = (perm[per] || 0) + 1; if (per.toLowerCase() === 'ninguno') jjM_ninguno_merc++ }
}
console.log('GA cruda JJ=M mercaderista: cualquier permiso', jjM_any_merc, '| solo Ninguno', jjM_ninguno_merc, perm)
// hoja JA del reporte de referencia: composición de los casos que contó
const ja2 = wb.getWorksheet('JA'); const comp = {}
for (let r = 3; r <= ja2.rowCount; r++) { const row = ja2.getRow(r); if (val(row.getCell(21).value).toUpperCase() === 'M') { const k = val(row.getCell(6).value); comp[k] = (comp[k] || 0) + 1 } }
console.log('REF hoja JA, JJ=M por permiso:', comp)
