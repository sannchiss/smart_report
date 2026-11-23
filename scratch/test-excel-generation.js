import ExcelJS from 'exceljs'
import fs from 'node:fs'
import path from 'node:path'

async function testExcelGeneration() {
  console.log('Testing ExcelJS with embedded image...')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'SmartReport Test'
  workbook.created = new Date()

  const worksheet = workbook.addWorksheet('Reporte Test')

  // Header Title
  worksheet.mergeCells('A1:F2')
  const titleCell = worksheet.getCell('A1')
  titleCell.value = '📊 REPORTE DE PRUEBA SMARTREPORT'
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF312E81' }
  }
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }

  // Sample 1x1 transparent/red PNG in base64
  const samplePngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  const imageId = workbook.addImage({
    base64: samplePngBase64,
    extension: 'png'
  })

  worksheet.addImage(imageId, {
    tl: { col: 0.5, row: 3.5 },
    ext: { width: 300, height: 150 }
  })

  // Table Headers
  const headers = ['ID', 'Colaborador', 'Local', 'Cadena', 'Horas', 'Estado']
  const headerRow = worksheet.getRow(12)
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1)
    cell.value = h
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } }
  })

  // Sample row
  const dataRow = worksheet.getRow(13)
  dataRow.values = ['', 'J-101', 'Matías González', 'Lider Buenaventura', 'Walmart', 6.5, 'Abierta Normal']

  const outDir = path.resolve('scratch')
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true })
  }
  const filePath = path.join(outDir, 'test_report_with_image.xlsx')
  await workbook.xlsx.writeFile(filePath)

  console.log('SUCCESS: Excel file created at:', filePath)
  console.log('File size in bytes:', fs.statSync(filePath).size)
}

testExcelGeneration().catch(console.error)
