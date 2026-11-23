import ExcelJS from 'exceljs';
import { GESTORES_MASTER_CATALOG } from '../utils/gestoresMaster.ts';

const xlsxPath = 'C:/Users/sannc/.gemini/antigravity/brain/4a0ca04c-4cdf-41d2-bde2-849e9f85182a/.user_uploaded/media_1791492120703_17fa9b43.xlsx';

async function verifyAllCalculations() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);

  const dataSheet = wb.getWorksheet('Data Gestores');
  const rows = [];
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

  const dataMap = new Map();
  rows.forEach(r => dataMap.set(r.nombre.trim().toLowerCase(), r.values));

  const auditRows = [];

  for (const master of GESTORES_MASTER_CATALOG) {
    const k1 = master.nombreTcore.trim().toLowerCase();
    const k2 = master.nombreCompleto.trim().toLowerCase();
    const visits = dataMap.get(k1) || dataMap.get(k2) || new Array(30).fill(0);
    const val31 = master.val31Aug || 0;
    const cobSem = master.coberturaSemanal || 20;

    // Semanas:
    // Sem 1: val31 + dias 1..6 (indices 0..5)
    let r1 = val31;
    for (let i = 0; i < 6; i++) r1 += visits[i];
    // Sem 2: dias 7..13 (indices 6..12)
    let r2 = 0;
    for (let i = 6; i < 13; i++) r2 += visits[i];
    // Sem 3: dias 14..20 (indices 13..19)
    let r3 = 0;
    for (let i = 13; i < 20; i++) r3 += visits[i];
    // Sem 4: dias 21..27 (indices 20..26)
    let r4 = 0;
    for (let i = 20; i < 27; i++) r4 += visits[i];
    // Sem 5: dias 28..30 (indices 27..29)
    let r5 = 0;
    for (let i = 27; i < 30; i++) r5 += visits[i];

    const s1Pct = r1 / cobSem;
    const s2Pct = r2 / cobSem;
    const s3Pct = r3 / cobSem;
    const s4Pct = r4 / cobSem;
    const s5Pct = r5 / cobSem;

    const totalReal = r1 + r2 + r3 + r4 + r5;
    const totalCob = cobSem * 5;
    const cumpMensual = totalReal / totalCob;

    auditRows.push({
      master,
      zona: master.zona,
      nombre: master.nombreCompleto,
      cargo: master.cargo,
      s1Pct, s2Pct, s3Pct, s4Pct, s5Pct, cumpMensual
    });
  }

  // Group by zone
  const zones = ['Centro Sur', 'Norte', 'Santiago', 'Sur'];
  let grandS1 = 0, grandS2 = 0, grandS3 = 0, grandS4 = 0, grandS5 = 0, grandM = 0;

  for (const z of zones) {
    const list = auditRows.filter(r => r.zona === z);
    list.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    console.log(`\n=== ZONA: ${z} (${list.length} gestores) ===`);
    let sum1 = 0, sum2 = 0, sum3 = 0, sum4 = 0, sum5 = 0, sumM = 0;
    for (const g of list) {
      sum1 += g.s1Pct; sum2 += g.s2Pct; sum3 += g.s3Pct; sum4 += g.s4Pct; sum5 += g.s5Pct; sumM += g.cumpMensual;
      console.log(`  ${g.nombre.padEnd(40)} | ${(g.s1Pct*100).toFixed(1)}% | ${(g.s2Pct*100).toFixed(1)}% | ${(g.s3Pct*100).toFixed(1)}% | ${(g.s4Pct*100).toFixed(1)}% | ${(g.s5Pct*100).toFixed(1)}% | ${(g.cumpMensual*100).toFixed(1)}%`);
    }
    const c = list.length;
    console.log(`  >>> ${z} TOTAL: ${(sum1/c*100).toFixed(1)}% | ${(sum2/c*100).toFixed(1)}% | ${(sum3/c*100).toFixed(1)}% | ${(sum4/c*100).toFixed(1)}% | ${(sum5/c*100).toFixed(1)}% | ${(sumM/c*100).toFixed(1)}%`);
    grandS1 += sum1; grandS2 += sum2; grandS3 += sum3; grandS4 += sum4; grandS5 += sum5; grandM += sumM;
  }

  const N = auditRows.length;
  console.log(`\n=== GRAND TOTAL (${N} gestores) ===`);
  console.log(`  >>> ${(grandS1/N*100).toFixed(1)}% | ${(grandS2/N*100).toFixed(1)}% | ${(grandS3/N*100).toFixed(1)}% | ${(grandS4/N*100).toFixed(1)}% | ${(grandS5/N*100).toFixed(1)}% | ${(grandM/N*100).toFixed(1)}%`);
}

verifyAllCalculations();
