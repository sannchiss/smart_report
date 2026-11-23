import ExcelJS from 'exceljs';
import fs from 'fs';
import { GESTORES_MASTER_CATALOG } from '../utils/gestoresMaster.ts';

const xlsxPath = 'C:/Users/sannc/.gemini/antigravity/brain/4a0ca04c-4cdf-41d2-bde2-849e9f85182a/.user_uploaded/media_1791492120703_17fa9b43.xlsx';

async function testMatch() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);

  const dataSheet = wb.getWorksheet('Data Gestores');
  const rows = [];
  // Row 4 is first data row
  for (let r = 4; r <= dataSheet.rowCount; r++) {
    const row = dataSheet.getRow(r);
    const nombre = row.getCell(1).value;
    if (!nombre) continue;
    const values = [];
    for (let c = 2; c <= 31; c++) {
      values.push(Number(row.getCell(c).value) || 0);
    }
    rows.push({ nombre: String(nombre), values });
  }

  console.log('Total rows in Data Gestores:', rows.length);

  // Check matching against GESTORES_MASTER_CATALOG
  const dataMap = new Map();
  rows.forEach(r => dataMap.set(r.nombre.trim().toLowerCase(), r.values));

  let matched = 0;
  let unmatched = [];

  for (const master of GESTORES_MASTER_CATALOG) {
    const k1 = master.nombreTcore.trim().toLowerCase();
    const k2 = master.nombreCompleto.trim().toLowerCase();
    if (dataMap.has(k1) || dataMap.has(k2)) {
      matched++;
    } else {
      unmatched.push({ masterTcore: master.nombreTcore, masterComp: master.nombreCompleto });
    }
  }

  console.log(`Matched: ${matched} / ${GESTORES_MASTER_CATALOG.length}`);
  if (unmatched.length > 0) {
    console.log('Unmatched:', unmatched);
  }
}

testMatch();
