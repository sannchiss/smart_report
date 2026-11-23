import ExcelJS from 'exceljs'

// Simular funciones de parseo de fechas idénticas a useJornadasAbiertasProcessor.ts
function excelSerialToDate(serial) {
  const utcMilliseconds = Math.round((serial - 25569) * 86400 * 1000)
  return new Date(utcMilliseconds)
}

function formatDate(val) {
  if (val === null || val === undefined || val === '') return ''
  
  if (typeof val === 'number') {
    if (val > 1000) {
      const d = excelSerialToDate(val)
      const day = String(d.getUTCDate()).padStart(2, '0')
      const mon = String(d.getUTCMonth() + 1).padStart(2, '0')
      const yr = d.getUTCFullYear()
      return `${day}-${mon}-${yr}`
    }
    return String(val)
  }

  if (val instanceof Date) {
    const d = String(val.getUTCDate()).padStart(2, '0')
    const m = String(val.getUTCMonth() + 1).padStart(2, '0')
    const y = val.getUTCFullYear()
    return `${d}-${m}-${y}`
  }

  const str = String(val).trim()
  if (/^\d{5,7}$/.test(str)) {
    const num = Number(str)
    if (!isNaN(num) && num > 1000) {
      const d = excelSerialToDate(num)
      const day = String(d.getUTCDate()).padStart(2, '0')
      const mon = String(d.getUTCMonth() + 1).padStart(2, '0')
      const yr = d.getUTCFullYear()
      return `${day}-${mon}-${yr}`
    }
  }

  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/)
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0')
    const m = dmyMatch[2].padStart(2, '0')
    let y = dmyMatch[3]
    if (y.length === 2) y = `20${y}`
    return `${d}-${m}-${y}`
  }

  const ymdMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)
  if (ymdMatch) {
    const y = ymdMatch[1]
    const m = ymdMatch[2].padStart(2, '0')
    const d = ymdMatch[3].padStart(2, '0')
    return `${d}-${m}-${y}`
  }

  return str
}

console.log('--- TEST 1: VERIFICACIÓN DE SERIAL NUMBERS DE EXCEL A FECHA LATAM CHILE (DD-MM-YYYY) ---')
const testCases = [
  { input: 46158, expected: '16-05-2026', label: '16 de mayo 2026 (Imagen 2 usuario)' },
  { input: 39203, expected: '01-05-2007', label: '1 de mayo 2007 (Imagen 2 usuario)' },
  { input: 45505, expected: '01-08-2024', label: '1 de agosto 2024 (Imagen 2 usuario)' },
  { input: 40070, expected: '14-09-2009', label: '14 de septiembre 2009 (Imagen 2 usuario)' },
  { input: 42341, expected: '03-12-2015', label: '3 de diciembre 2015 (Imagen 2 usuario)' },
  { input: 46295, expected: '30-09-2026', label: '30 de septiembre 2026' },
  { input: 2958465, expected: '31-12-9999', label: '31 de diciembre 9999 (Indefinido)' },
  { input: '46158', expected: '16-05-2026', label: 'Serial como string "46158"' },
  { input: '16/05/2026', expected: '16-05-2026', label: 'String con barra "16/05/2026"' },
  { input: '2026-05-16', expected: '16-05-2026', label: 'String ISO "2026-05-16"' }
]

let allPassed = true
for (const tc of testCases) {
  const result = formatDate(tc.input)
  const ok = result === tc.expected
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${tc.label}: entrada=${tc.input} -> salida=${result} (esperado=${tc.expected})`)
  if (!ok) allPassed = false
}

console.log('\n--- TEST 2: SIMULACIÓN DE FILTRADO JERÁRQUICO Y PROPAGACIÓN ---')
const sampleDotacion = [
  { rutCompleto: '11111111-1', nombreCompleto: 'Juan Pérez', inicioContrato: '16-05-2026', antiguedad: '01-05-2007', finEstimado: '30-09-2026', finContrato: '31-12-9999' },
  { rutCompleto: '22222222-2', nombreCompleto: 'Ana Gómez', inicioContrato: '01-08-2024', antiguedad: '01-08-2024', finEstimado: '30-09-2026', finContrato: '30-09-2026' },
  { rutCompleto: '33333333-3', nombreCompleto: 'Carlos Soto', inicioContrato: '14-09-2009', antiguedad: '14-09-2009', finEstimado: '31-12-9999', finContrato: '31-12-9999' },
  { rutCompleto: '44444444-4', nombreCompleto: 'Elena Mora', inicioContrato: '03-12-2015', antiguedad: '03-12-2015', finEstimado: '30-09-2026', finContrato: '31-12-9999' }
]

// Filtrar por inicioContrato en el año 2026 (mes mayo, día 16 -> '16-05-2026')
const selectedFechasInicio = ['16-05-2026']
const filteredByDate = sampleDotacion.filter(d => selectedFechasInicio.includes(d.inicioContrato))

console.log(`Dotación total cargada: ${sampleDotacion.length}`)
console.log(`Dotación filtrada por inicioContrato ['16-05-2026']: ${filteredByDate.length} colaborador(es)`)
const okFilter = filteredByDate.length === 1 && filteredByDate[0].rutCompleto === '11111111-1'
console.log(`[${okFilter ? 'PASS' : 'FAIL'}] Filtro jerárquico devuelve exactamente a Juan Pérez`)
if (!okFilter) allPassed = false

if (allPassed) {
  console.log('\n>>> TODOS LOS TESTS DE PARSEO DE FECHAS Y FILTRADO PASARON EXITOSAMENTE! <<<')
} else {
  console.error('\n>>> AL MENOS UN TEST FALLÓ <<<')
  process.exit(1)
}
