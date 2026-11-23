import ExcelJS from 'exceljs'
import saveAs from 'file-saver'

export interface ExcelColumnDefinition {
  header: string
  key: string
  width?: number
  format?: 'string' | 'number' | 'currency' | 'percentage' | 'date'
  align?: 'left' | 'center' | 'right'
}

export interface ExcelKpiItem {
  label: string
  value: string | number
  subtext?: string
}

export interface ExportReportOptions {
  fileName: string
  sheetName?: string
  reportTitle: string
  subtitle?: string
  generatedBy?: string
  filtersSummary?: Record<string, string>
  kpis?: ExcelKpiItem[]
  columns: ExcelColumnDefinition[]
  data: Record<string, any>[]
  chartBase64?: string
  chartTitle?: string
}

export function useExcelExport() {
  const isExporting = ref(false)

  const exportReport = async (options: ExportReportOptions) => {
    isExporting.value = true

    try {
      const workbook = new ExcelJS.Workbook()
      workbook.creator = 'SmartReport Enterprise'
      workbook.lastModifiedBy = options.generatedBy || 'SmartReport Admin'
      workbook.created = new Date()
      workbook.modified = new Date()

      const worksheet = workbook.addWorksheet(options.sheetName || 'Reporte', {
        views: [{ showGridLines: true }]
      })

      let currentRow = 1

      // 1. Encabezado principal y banner
      worksheet.mergeCells(`A${currentRow}:G${currentRow + 1}`)
      const titleCell = worksheet.getCell(`A${currentRow}`)
      titleCell.value = `📊 ${options.reportTitle.toUpperCase()}`
      titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } }
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF312E81' } // Dark indigo
      }
      titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }
      currentRow += 2

      // Subtítulo y fecha de generación
      worksheet.mergeCells(`A${currentRow}:G${currentRow}`)
      const metaCell = worksheet.getCell(`A${currentRow}`)
      const dateStr = new Date().toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' })
      metaCell.value = `${options.subtitle || 'Reporte de operaciones y control'} | Generado: ${dateStr}`
      metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF64748B' } }
      metaCell.alignment = { vertical: 'middle', horizontal: 'left' }
      currentRow += 2

      // 2. Resumen de Filtros aplicados si existen
      if (options.filtersSummary && Object.keys(options.filtersSummary).length > 0) {
        worksheet.getCell(`A${currentRow}`).value = 'Filtros aplicados:'
        worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 10, color: { argb: 'FF475569' } }

        const filterTexts = Object.entries(options.filtersSummary)
          .map(([k, v]) => `${k}: ${v}`)
          .join('  |  ')
        worksheet.mergeCells(`B${currentRow}:G${currentRow}`)
        worksheet.getCell(`B${currentRow}`).value = filterTexts
        worksheet.getCell(`B${currentRow}`).font = { size: 10, color: { argb: 'FF334155' } }
        currentRow += 2
      }

      // 3. KPIs destacados en filas
      if (options.kpis && options.kpis.length > 0) {
        const kpiStartCol = 1
        options.kpis.forEach((kpi, idx) => {
          const colLetter = String.fromCharCode(65 + idx * 2)
          const nextColLetter = String.fromCharCode(65 + idx * 2 + 1)
          
          worksheet.mergeCells(`${colLetter}${currentRow}:${nextColLetter}${currentRow}`)
          worksheet.mergeCells(`${colLetter}${currentRow + 1}:${nextColLetter}${currentRow + 1}`)

          const labelCell = worksheet.getCell(`${colLetter}${currentRow}`)
          labelCell.value = kpi.label.toUpperCase()
          labelCell.font = { size: 9, bold: true, color: { argb: 'FF6B7280' } }
          labelCell.alignment = { horizontal: 'center', vertical: 'middle' }
          labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }

          const valCell = worksheet.getCell(`${colLetter}${currentRow + 1}`)
          valCell.value = kpi.value
          valCell.font = { size: 14, bold: true, color: { argb: 'FF1E1B4B' } }
          valCell.alignment = { horizontal: 'center', vertical: 'middle' }
          valCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
        })
        currentRow += 3
      }

      // 4. Inserción del Gráfico ECharts (si se proveyó base64)
      if (options.chartBase64) {
        worksheet.getCell(`A${currentRow}`).value = `📈 ${options.chartTitle || 'Visualización de Tendencia / Distribución'}`
        worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 12, color: { argb: 'FF1E293B' } }
        currentRow += 1

        const cleanBase64 = options.chartBase64.replace(/^data:image\/png;base64,/, '')
        const imageId = workbook.addImage({
          base64: cleanBase64,
          extension: 'png'
        })

        // Posicionar imagen en el Excel
        worksheet.addImage(imageId, {
          tl: { col: 0.1, row: currentRow - 0.5 },
          ext: { width: 750, height: 350 }
        })

        // Dejar espacio de filas para que el gráfico no tape la tabla
        currentRow += 18
      }

      // 5. Tabla de Datos
      worksheet.getCell(`A${currentRow}`).value = 'DETALLE DE REGISTROS'
      worksheet.getCell(`A${currentRow}`).font = { bold: true, size: 11, color: { argb: 'FF1E293B' } }
      currentRow += 1

      const headerRow = worksheet.getRow(currentRow)
      headerRow.height = 26

      options.columns.forEach((col, idx) => {
        const cell = headerRow.getCell(idx + 1)
        cell.value = col.header
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF4F46E5' } // Indigo 600
        }
        cell.alignment = {
          horizontal: col.align || 'left',
          vertical: 'middle'
        }
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF6366F1' } },
          bottom: { style: 'medium', color: { argb: 'FF312E81' } },
          left: { style: 'thin', color: { argb: 'FF6366F1' } },
          right: { style: 'thin', color: { argb: 'FF6366F1' } }
        }
      })
      currentRow += 1

      // Filas de datos
      options.data.forEach((item, rowIdx) => {
        const row = worksheet.getRow(currentRow)
        row.height = 20

        const isEven = rowIdx % 2 === 0
        const rowBgColor = isEven ? 'FFFFFFFF' : 'FFF8FAFC'

        options.columns.forEach((col, colIdx) => {
          const cell = row.getCell(colIdx + 1)
          const rawValue = item[col.key]

          cell.value = rawValue ?? '-'
          cell.font = { size: 9.5, color: { argb: 'FF1E293B' } }
          cell.alignment = {
            horizontal: col.align || 'left',
            vertical: 'middle'
          }
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: rowBgColor }
          }
          cell.border = {
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          }

          // Formatos numéricos
          if (typeof rawValue === 'number') {
            if (col.format === 'currency') {
              cell.numFmt = '$#,##0'
            } else if (col.format === 'percentage') {
              cell.numFmt = '0.0%'
            } else if (col.format === 'number') {
              cell.numFmt = '#,##0'
            }
          }
        })
        currentRow += 1
      })

      // Auto-dimensionar columnas
      options.columns.forEach((col, idx) => {
        const worksheetCol = worksheet.getColumn(idx + 1)
        if (col.width) {
          worksheetCol.width = col.width
        } else {
          const maxLen = Math.max(
            col.header.length,
            ...options.data.map(d => String(d[col.key] || '').length)
          )
          worksheetCol.width = Math.min(Math.max(maxLen + 4, 12), 40)
        }
      })

      // Generar archivo binario y descargar
      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })

      const finalFileName = options.fileName.endsWith('.xlsx')
        ? options.fileName
        : `${options.fileName}.xlsx`

      saveAs(blob, finalFileName)
    } catch (error) {
      console.error('Error al exportar reporte Excel:', error)
      throw error
    } finally {
      isExporting.value = false
    }
  }

  return {
    isExporting,
    exportReport
  }
}
