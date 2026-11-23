import ExcelJS from 'exceljs'

const up = 'C:/Users/sannc/.gemini/antigravity/brain/fd13a1b5-1cd3-4ad5-b38d-3e7e00d96744/.user_uploaded/'
const GA = up + 'media_1793819021740_159277e4.xlsx'
const DOT = up + 'media_1793819021737_191474b2.xlsx'

const ZMAP = { ANTOFAGASTA: 'NORTE', ARICA: 'NORTE', CALAMA: 'NORTE', COPIAPO: 'NORTE', IQUIQUE: 'NORTE', 'LA SERENA': 'NORTE', 'VIÑA DEL MAR': 'NORTE', SANTIAGO: 'SANTIAGO', CURICO: 'CENTRO SUR', TALCA: 'CENTRO SUR', CHILLAN: 'CENTRO SUR', COYHAIQUE: 'SUR', OSORNO: 'SUR', 'PUERTO MONTT': 'SUR', CASTRO: 'SUR', TEMUCO: 'SUR', VALDIVIA: 'SUR', 'LOS ÁNGELES': 'SUR', 'LOS ANGELES': 'SUR' }
const txt = (v) => {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toISOString()
  if (typeof v === 'object') { if ('result' in v) return txt(v.result); if ('richText' in v) return v.richText.map(t => t.text).join(''); if ('text' in v) return String(v.text) }
  return String(v).trim()
}
const rk = (v) => txt(v).toUpperCase().replace(/\./g, '').replace(/\s+/g, '').split('-')[0]
const fdate = (s) => { const m = s.match(/(\d{2})-(\d{2})-(\d{4})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : s }

const wbD = new ExcelJS.Workbook(); await wbD.xlsx.readFile(DOT)
const wsD = wbD.worksheets[0]
const dot = new Map()
for (let r = 2; r <= wsD.rowCount; r++) {
  const row = wsD.getRow(r); const k = rk(row.getCell(1).value); if (!k) continue
  const suc = txt(row.getCell(39).value).toUpperCase()
  dot.set(k, { cargo: txt(row.getCell(44).value).toUpperCase(), suc, zona: ZMAP[suc] || '??' + suc })
}
console.log('DOT personas:', dot.size)

const wbG = new ExcelJS.Workbook(); await wbG.xlsx.readFile(GA)
const wsG = wbG.worksheets[0]
const A = { cases: 0, den: 0, byDate: {} }, B = { cases: 0, den: 0, byDate: {}, byZone: {} }
const noDot = new Set(); const cargoMismatch = {}; const jaApp_notOfficial = {}
for (let r = 3; r <= wsG.rowCount; r++) {
  const row = wsG.getRow(r); const k = rk(row.getCell(3).value); if (!k) continue
  const fecha = fdate(txt(row.getCell(5).value))
  const permiso = txt(row.getCell(6).value) || 'Ninguno'
  const jj = txt(row.getCell(21).value).toUpperCase()
  const gaCargo = txt(row.getCell(28).value).toUpperCase()
  const d = dot.get(k)
  // ---- App actual ----
  const cargoDot = d?.cargo || gaCargo
  const appMerc = gaCargo ? gaCargo.startsWith('MERCADERISTA') : cargoDot.startsWith('MERCADERISTA')
  if (appMerc) {
    A.den++; (A.byDate[fecha] ||= { c: 0, d: 0 }).d++
    if (jj.includes('M')) { A.cases++; A.byDate[fecha].c++; if (permiso.toLowerCase() !== 'ninguno') jaApp_notOfficial[permiso] = (jaApp_notOfficial[permiso] || 0) + 1 }
  }
  // ---- Excel oficial ----
  if (!d) { noDot.add(k + ' ' + gaCargo); continue }
  if (gaCargo.startsWith('MERCADERISTA') !== d.cargo.startsWith('MERCADERISTA')) { const key = `GA:${gaCargo} / DOT:${d.cargo}`; cargoMismatch[key] = (cargoMismatch[key] || 0) + 1 }
  if (!d.cargo.startsWith('MERCADERISTA')) continue
  B.den++; (B.byDate[fecha] ||= { c: 0, d: 0 }).d++
  const z = (B.byZone[d.zona] ||= { c: 0, d: 0 }); z.d++
  if (permiso.toLowerCase() === 'ninguno' && jj === 'M') { B.cases++; B.byDate[fecha].c++; z.c++ }
}
const pct = (c, d) => d ? (100 * c / d).toFixed(2) + '%' : '-'
console.log(`\nAPP ACTUAL   -> casos ${A.cases} / dotación ${A.den} = ${pct(A.cases, A.den)}`)
console.log(`EXCEL OFICIAL-> casos ${B.cases} / dotación ${B.den} = ${pct(B.cases, B.den)}`)
console.log('\nPor fecha (app c/d | oficial c/d):')
for (const f of Object.keys(A.byDate)) console.log(`  ${f}: ${A.byDate[f].c}/${A.byDate[f].d}  |  ${B.byDate[f]?.c}/${B.byDate[f]?.d}  (${pct(B.byDate[f]?.c, B.byDate[f]?.d)})`)
console.log('\nOficial por zona:', Object.fromEntries(Object.entries(B.byZone).map(([z, v]) => [z, `${v.c}/${v.d} = ${pct(v.c, v.d)}`])))
console.log('\nCasos que la app cuenta con Permiso != Ninguno:', jaApp_notOfficial)
console.log('\nRUT en GA sin match en DOT:', noDot.size, [...noDot].slice(0, 15))
console.log('\nDiferencias de cargo GA vs DOT (filas):', cargoMismatch)
