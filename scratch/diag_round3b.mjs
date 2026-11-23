import fs from 'node:fs'
import ExcelJS from 'exceljs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'
const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const val = v => String(v?.result ?? v ?? '').trim()
const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
const dot = await p.parseDotacionFile(mk('media_1793840515528_f30313d7.xlsx', 'dot.xlsx'))
const ja = await p.parseAsistenciaFile(mk('media_1793840515526_87ba4490.xlsx', 'ja.xlsx'), dot)
const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(dir + 'media_1793840515526_608ee29d.xlsx')
const ws = wb.getWorksheet('JA'); const ref = new Set(); const refCargo = {}
for (let r = 3; r <= ws.rowCount; r++) { const row = ws.getRow(r); const id = val(row.getCell(3).value).replace(/\./g, '').toUpperCase(); if (!id) continue; ref.add(id + '|' + val(row.getCell(5).value)); const c = val(row.getCell(31).value); refCargo[c] = (refCargo[c] || 0) + 1 }
console.log('ref filas', ref.size, 'cargos ref:', refCargo)
const extra = ja.filter(a => !ref.has(a.identificador + '|' + a.fecha))
const cnt = (arr, f) => arr.reduce((m, r) => ((m[f(r)] = (m[f(r)] || 0) + 1), m), {})
console.log('en app y no en ref:', extra.length, cnt(extra, a => a.cargoDot), 'sinDot', extra.filter(a => a.sinDotacion).length)
const appSet = new Set(ja.map(a => a.identificador + '|' + a.fecha))
const miss = [...ref].filter(k => !appSet.has(k)); console.log('en ref y no en app:', miss.length)
// dotación de ref (hoja dot) vs nueva
const wd = wb.getWorksheet('dot'); const rd = new Map()
for (let r = 2; r <= wd.rowCount; r++) { const row = wd.getRow(r); const id = val(row.getCell(3).value).replace(/\./g, '').toUpperCase(); if (id) rd.set(id, [val(row.getCell(10).value), val(row.getCell(11).value)]) }
console.log('dot ref', rd.size, 'dot nueva', dot.length)
const chg = dot.filter(d => rd.has(d.rutCompleto) && (rd.get(d.rutCompleto)[1].toUpperCase() !== d.descripcionCargo))
console.log('cargo distinto entre dot ref y DOT_28-10:', chg.length, chg.slice(0, 5).map(d => d.rutCompleto + ' ' + rd.get(d.rutCompleto)[1] + ' -> ' + d.descripcionCargo))
const ex2 = extra.slice(0, 5).map(a => a.identificador + ' ' + a.fecha + ' ' + a.cargoDot + ' ' + a.grupo.slice(0, 30)); console.log(ex2)
