import fs from 'node:fs'
import ExcelJS from 'exceljs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
const dot = await p.parseDotacionFile(mk('media_1793840067190_7197f1c2.xlsx', 'dot.xlsx'))
const ja = await p.parseAsistenciaFile(mk('media_1793840067171_edb2fc73.xlsx', 'ja.xlsx'), dot)
const cnt = (arr, f) => arr.reduce((m, r) => ((m[f(r)] = (m[f(r)] || 0) + 1), m), {})
console.log('NUEVOS: dot', dot.length, 'ja', ja.length, 'abiertas', ja.filter(r => r.esJornadaAbierta).length, 'sinDot', ja.filter(r => r.sinDotacion).length)
const byF = cnt(ja, r => r.fecha), byA = cnt(ja.filter(r => r.esJornadaAbierta), r => r.fecha)
Object.keys(byF).sort(p.compareDatesDMY).forEach(f => console.log(f, byF[f], byA[f] || 0))
console.log('sucursales', Object.keys(cnt(dot, r => r.sucursal)).length, 'zonas', cnt(dot, r => r.zona))

// consolidado previo 28-10
const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(dir + 'media_1793840249128_026e66d1.xlsx')
console.log('hojas previo:', wb.worksheets.map(w => w.name + ':' + w.rowCount).join(' | '))
const ws = wb.getWorksheet('TD ZONA')
for (const r of [3, 5, 6, 7, 8, 9, 10, 19]) console.log(r, JSON.stringify(ws.getRow(r).values.slice(1, 11).map(x => x?.result ?? x)))
const ds = wb.getWorksheet('DASHBOARD EJECUTIVO')
for (let r = 1; r <= 14; r++) { const v = ds.getRow(r).values.slice(1, 8).map(x => x?.result ?? x).filter(x => x !== null && x !== undefined && x !== ''); if (v.length) console.log('D', r, JSON.stringify(v).slice(0, 200)) }
