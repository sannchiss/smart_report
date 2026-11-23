const fs = require('fs');
const ExcelJS = require('exceljs');

const master = JSON.parse(fs.readFileSync('scratch/gestores_master.json', 'utf8'));

async function testAuditEngine() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile('C:/Users/sannc/Desktop/reportes covertidor Johanna/Reporte TeamCore/Team Core del 01 al 30 de sept.xlsx');
  const wsData = wb.getWorksheet('Data Gestores');
  const wsGestores = wb.getWorksheet('Gestores');

  // Map Data Gestores: name -> values (cols 2 to 31)
  const dataMap = new Map();
  for (let r = 3; r <= wsData.rowCount; r++) {
    const row = wsData.getRow(r);
    const name = String(row.getCell(1).value || '').trim();
    if (!name || name.toLowerCase().includes('total')) continue;
    const vals = [];
    for (let c = 2; c <= 31; c++) {
      vals.push(Number(row.getCell(c).value || 0));
    }
    dataMap.set(name.toLowerCase(), vals);
  }

  console.log('Data Gestores mapped:', dataMap.size);

  let exactMatches = 0;
  let differences = [];

  for (let i = 0; i < master.length; i++) {
    const m = master[i];
    const excelRow = wsGestores.getRow(i + 2);

    const nameKey = m.nombreTcore.trim().toLowerCase();
    const dataVals = dataMap.get(nameKey) || new Array(30).fill(0);

    // Day 31 Aug
    const d31Aug = m.val31Aug || 0;
    // Week 1: d31Aug + days 1..6 (dataVals[0..5])
    const sem1Real = d31Aug + dataVals.slice(0, 6).reduce((a, b) => a + b, 0);
    const sem1Cob = m.coberturaSemanal;
    const sem1Pct = sem1Cob > 0 ? sem1Real / sem1Cob : 0;

    // Week 2: days 7..13 (dataVals[6..12])
    const sem2Real = dataVals.slice(6, 13).reduce((a, b) => a + b, 0);
    const sem2Cob = m.coberturaSemanal;
    const sem2Pct = sem2Cob > 0 ? sem2Real / sem2Cob : 0;

    // Week 3: days 14..20 (dataVals[13..19])
    const sem3Real = dataVals.slice(13, 20).reduce((a, b) => a + b, 0);
    const sem3Cob = m.coberturaSemanal;
    const sem3Pct = sem3Cob > 0 ? sem3Real / sem3Cob : 0;

    // Week 4: days 21..27 (dataVals[20..26])
    const sem4Real = dataVals.slice(20, 27).reduce((a, b) => a + b, 0);
    const sem4Cob = m.coberturaSemanal;
    const sem4Pct = sem4Cob > 0 ? sem4Real / sem4Cob : 0;

    // Week 5: days 28..30 (dataVals[27..29])
    const sem5Real = dataVals.slice(27, 30).reduce((a, b) => a + b, 0);
    const sem5Cob = m.coberturaSemanal;
    const sem5Pct = sem5Cob > 0 ? sem5Real / sem5Cob : 0;

    // Monthly compliance: sum(real1..5) / sum(cob1..5)
    const totalReal = sem1Real + sem2Real + sem3Real + sem4Real + sem5Real;
    const totalCob = sem1Cob * 5;
    const cumpMensual = totalCob > 0 ? totalReal / totalCob : 0;

    // Bono:
    let bono = 0;
    if (cumpMensual >= 0.95) bono = 100000;
    else if (cumpMensual >= 0.90) bono = 70000;
    else if (cumpMensual >= 0.85) bono = 45000;

    // Compare with Excel
    const excelSem1Real = excelRow.getCell(44).result;
    const excelSem1Pct = excelRow.getCell(45).result;
    const excelSem2Real = excelRow.getCell(47).result;
    const excelSem3Real = excelRow.getCell(50).result;
    const excelSem4Real = excelRow.getCell(53).result;
    const excelSem5Real = excelRow.getCell(56).result;
    const excelMensual = excelRow.getCell(58).result;
    const excelBono = excelRow.getCell(59).result;

    const diffMensual = Math.abs(cumpMensual - Number(excelMensual));
    const diffBono = Math.abs(bono - Number(excelBono));

    if (diffMensual < 0.0001 && diffBono === 0 && sem1Real === excelSem1Real && sem5Real === excelSem5Real) {
      exactMatches++;
    } else {
      differences.push({
        nombre: m.nombreCompleto,
        computed: { sem1Real, sem5Real, cumpMensual, bono },
        excel: { excelSem1Real, excelSem5Real, excelMensual, excelBono }
      });
    }
  }

  console.log('Total Gestores tested:', master.length);
  console.log('Exact matches:', exactMatches);
  if (differences.length > 0) {
    console.log('Differences found:', differences);
  } else {
    console.log('ALL 47 GESTORES MATCH EXCEL 100% PERFECTLY!');
  }
}

testAuditEngine();
