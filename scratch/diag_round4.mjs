import fs from 'node:fs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'
const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
const dot = await p.parseDotacionFile(mk('media_1793841231561_a51c4fc1.xlsx', 'dot.xlsx'))
const ja = await p.parseAsistenciaFile(mk('media_1793841231563_9a50f8e4.xlsx', 'ja.xlsx'), dot)
const dates = [...new Set(ja.map(a => a.fecha))].sort(p.compareDatesDMY)
console.log('dot', dot.length, 'filas JA', ja.length, 'dias', dates.length, dates[0], '->', dates[dates.length - 1])
let acc = 0
dates.forEach(d => { const n = ja.filter(a => a.fecha === d).length; const o = ja.filter(a => a.fecha === d && a.esJornadaAbierta).length; acc += n; console.log(d, 'turnos', n, 'JA', o, 'acum', acc) })
const w1 = ja.filter(a => dates.slice(0, 7).includes(a.fecha)).length, w2 = ja.filter(a => dates.slice(7).includes(a.fecha)).length
console.log('semana 1 (22-10..28-10):', w1, '| semana 2 (29-10..04-11):', w2, '| total', w1 + w2)
