import fs from 'node:fs'
import ExcelJS from 'exceljs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

const f = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/media_1793825488377_96d63b64.xlsx'
const buf = fs.readFileSync(f)
const p = useJornadasAbiertasProcessor()
const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf)
const show = (name, maxR = 30) => {
  const ws = wb.getWorksheet(name); console.log('==', name, ws.rowCount)
  for (let r = 1; r <= Math.min(maxR, ws.rowCount); r++) {
    const v = ws.getRow(r).values.slice(1).map(x => (x && x.result !== undefined ? x.result : x))
    if (v.some(x => x !== null && x !== undefined && x !== '')) console.log(r, JSON.stringify(v.slice(0, 14)))
  }
}
show('TD ZONA', 28)
const dot = await p.parseDotacionFile(new File([buf], 'prev.xlsx'))
const ja = await p.parseAsistenciaFile(new File([buf], 'prev.xlsx'), dot)
console.log('prev dot', dot.length, 'ja', ja.length, 'abiertas', ja.filter(r => r.esJornadaAbierta).length)
const td = p.generateTDZona(ja)
console.log('dates', td.dates)
for (const r of td.table1.rows) console.log(r.rowKey, JSON.stringify(r.dates), r.totalGeneral)
console.log('total', td.table1.grandTotal, 'den', td.table2.grandTotal, td.table3.grandTotal)
