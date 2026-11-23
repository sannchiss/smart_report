import fs from 'node:fs'
import { useJornadasAbiertasProcessor } from '../composables/useJornadasAbiertasProcessor.ts'

const dir = 'C:/Users/sannc/.gemini/antigravity/brain/77aef0f9-b1d6-4428-a4bb-21e0c3c25448/.user_uploaded/'
const mk = (f, n) => new File([fs.readFileSync(dir + f)], n)
const p = useJornadasAbiertasProcessor()
const dot = await p.parseDotacionFile(mk('media_1793825130470_a83d185a.xlsx', 'dot.xlsx'))
console.log('DOT rows', dot.length)
console.log(dot.slice(0, 2))
const cnt = (arr, k) => arr.reduce((m, r) => ((m[r[k]] = (m[r[k]] || 0) + 1), m), {})
console.log('sucursales', cnt(dot, 'sucursal'))
console.log('zonas', cnt(dot, 'zona'))
console.log('cargos', cnt(dot, 'descripcionCargo'))
const ja = await p.parseAsistenciaFile(mk('media_1793825130470_319bb6f7.xlsx', 'ja.xlsx'), dot)
console.log('JA rows (mercaderistas)', ja.length, 'abiertas', ja.filter(r => r.esJornadaAbierta).length)
console.log('fechas', Object.keys(cnt(ja, 'fecha')).slice(0, 40))
console.log('zonasJA', cnt(ja, 'zona'))
console.log('sinSup', ja.filter(r => r.gestor === 'SIN SUPERVISOR').length)
console.log(ja[0])
