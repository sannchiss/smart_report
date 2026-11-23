import fs from 'node:fs'
import ExcelJS from 'exceljs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const outName = process.argv[2] || 'Reporte_Jornadas_Abiertas_Consolidado_2026-11-04.xlsx'
const datesArg = process.argv[3] // opcional: "22-10-2026,23-10-2026,..."
fs.mkdirSync('output', { recursive: true })

// file-saver es de navegador: se intercepta writeBuffer para guardar el .xlsx en disco
const proto = Object.getPrototypeOf(new ExcelJS.Workbook().xlsx)
const orig = proto.writeBuffer
proto.writeBuffer = async function (...a) { const b = await orig.apply(this, a); fs.writeFileSync('output/' + outName, Buffer.from(b)); return b }

const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
// Uso: node --experimental-strip-types scripts/generate_consolidated.mjs <salida.xlsx> [fechas,separadas,por,coma] [dotacion.xlsx] [asistencia.xlsx]
const dotFile = process.argv[4] || 'media_1793840067190_7197f1c2.xlsx'
const jaFile = process.argv[5] || 'media_1793840067171_edb2fc73.xlsx'
const dot = await p.parseDotacionFile(mk(dotFile, 'dot.xlsx'))
const ja = await p.parseAsistenciaFile(mk(jaFile, 'ja.xlsx'), dot)
const options = datesArg ? { selectedDates: datesArg.split(',') } : undefined
await p.exportWorkbook(dot, ja, outName, options)

const td = p.generateTDZona(options?.selectedDates ? ja.filter(a => options.selectedDates.includes(a.fecha)) : ja)
console.log('Fechas:', td.dates.join(', '))
console.log('Zona | casos JA | turnos | tasa')
td.table1.rows.forEach((r, i) => console.log(r.rowKey, r.totalGeneral, td.table2.rows[i].totalGeneral, (td.table3.rows[i].totalGeneral * 100).toFixed(2) + '%'))
console.log('TOTAL', td.table1.grandTotal, td.table2.grandTotal, (td.table3.grandTotal * 100).toFixed(2) + '%')
console.log('Por fecha casos:', JSON.stringify(td.table1.totalsPerDate))
