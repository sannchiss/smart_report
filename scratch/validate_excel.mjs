import ExcelJS from 'exceljs';

const xlsxPath = 'C:/Users/sannc/.gemini/antigravity/brain/4a0ca04c-4cdf-41d2-bde2-849e9f85182a/.user_uploaded/media_1791492120703_17fa9b43.xlsx';

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);

  const gSheet = wb.getWorksheet('Gestores');
  const tdSheet = wb.getWorksheet('TD Gestor');

  console.log('=== VALIDACIÓN DE HOJA GESTORES (EXCEL) ===');
  // Colaborador 1: Maicol Letelier (fila 2)
  for (let r = 2; r <= 15; r++) {
    const row = gSheet.getRow(r);
    const nombre = row.getCell(6).value;
    const zona = row.getCell(2).value;
    const cargo = row.getCell(4).value;
    const val31 = row.getCell(11).value;
    const s1 = row.getCell(45).value?.result ?? row.getCell(45).value;
    const s2 = row.getCell(48).value?.result ?? row.getCell(48).value;
    const s3 = row.getCell(51).value?.result ?? row.getCell(51).value;
    const s4 = row.getCell(54).value?.result ?? row.getCell(54).value;
    const s5 = row.getCell(57).value?.result ?? row.getCell(57).value;
    const mensual = row.getCell(58).value?.result ?? row.getCell(58).value;
    const bono = row.getCell(59).value?.result ?? row.getCell(59).value;

    console.log(`${zona} | ${nombre} (${cargo}): S1=${(s1*100).toFixed(1)}% S2=${(s2*100).toFixed(1)}% S3=${(s3*100).toFixed(1)}% S4=${(s4*100).toFixed(1)}% S5=${(s5*100).toFixed(1)}% M=${(mensual*100).toFixed(1)}% Bono=${bono}`);
  }
}

main();
