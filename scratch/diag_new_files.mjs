import fs from 'node:fs'
import ExcelJS from 'exceljs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
const dot = await p.parseDotacionFile(mk('media_1793825130470_a83d185a.xlsx', 'dot.xlsx'))
const wb = new ExcelJS.Workbook()
await wb.xlsx.readFile(dir + 'media_1793825130470_319bb6f7.xlsx')
const ws = wb.worksheets[0]
const cnt = (arr, f) => arr.reduce((m, r) => ((m[f(r)] = (m[f(r)] || 0) + 1), m), {})

// 1. duplicados dotacion
const dupDot = cnt(dot, r => r.rutCompleto)
console.log('Dot duplicados RUT:', Object.entries(dupDot).filter(([, v]) => v > 1).length)
// 2. raw JA
let raw = 0, rawM = 0, rawMNinguno = 0, noDotMatch = new Set(), noDotRows = 0
const dotSet = new Set(dot.map(d => d.rutCompleto))
const permisos = {}
const clean = v => String(v?.result ?? v ?? '').trim()
const cargosNoMatch = {}
for (let r = 3; r <= ws.rowCount; r++) {
  const row = ws.getRow(r)
  const id = clean(row.getCell(3).value)
  if (!id) continue
  raw++
  const rutC = id.replace(/\./g, '').toUpperCase()
  const inDot = dotSet.has(rutC)
  if (!inDot) { noDotMatch.add(rutC); noDotRows++; const c = clean(row.getCell(28).value); cargosNoMatch[c] = (cargosNoMatch[c] || 0) + 1 }
  const jj = clean(row.getCell(21).value).toUpperCase()
  const per = clean(row.getCell(6).value) || 'Ninguno'
  if (jj === 'M') { rawM++; permisos[per] = (permisos[per] || 0) + 1; if (per.toLowerCase() === 'ninguno') rawMNinguno++ }
}
console.log({ rawRows: raw, rawJJ_M: rawM, rawM_Ninguno: rawMNinguno })
console.log('Permisos con JJ=M:', permisos)
console.log('RUT en JA sin match en dotación:', noDotMatch.size, 'filas:', noDotRows)
console.log('Cargos (GA col28) de los sin match:', cargosNoMatch)

const ja = await p.parseAsistenciaFile(mk('media_1793825130470_319bb6f7.xlsx', 'ja.xlsx'), dot)
console.log('JA mercaderista rows', ja.length, 'abiertas', ja.filter(r => r.esJornadaAbierta).length)
const sinDotEnJa = ja.filter(r => !dotSet.has(r.identificador))
console.log('JA filas mercaderista sin dotación (zona/suc por defecto):', sinDotEnJa.length, cnt(sinDotEnJa, r => r.zona + '|' + r.sucursal))
console.log('Por fecha total / abiertas:')
const byF = cnt(ja, r => r.fecha), byFA = cnt(ja.filter(r => r.esJornadaAbierta), r => r.fecha)
for (const f of Object.keys(byF)) console.log(f, byF[f], byFA[f] || 0)
console.log('Feriados:', cnt(ja.filter(r => r.esFeriado), r => r.fecha))
console.log('JJ values:', cnt(ja, r => r.jj))
console.log('abiertas por zona', cnt(ja.filter(r => r.esJornadaAbierta), r => r.zona))
console.log('Sin supervisor en dotación:', dot.filter(d => d.nombreSupervisor === 'SIN SUPERVISOR').length)
