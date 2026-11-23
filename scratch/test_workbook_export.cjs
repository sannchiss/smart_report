const fs = require('fs');
const ExcelJS = require('exceljs');

const master = JSON.parse(fs.readFileSync('scratch/gestores_master.json', 'utf8'));

async function testExport() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SmartReport AI';

  // 1. Sheet: Gestores
  const ws = wb.addWorksheet('Gestores', {
    views: [{ state: 'frozen', xSplit: 7, ySplit: 1 }]
  });

  const headers = [
    'Usuario', 'Zona', 'Subgerente', 'Cargo', 'NOMBRE TCORE', 'NOMBRE', 'RUT',
    'Usuario', 'Usuario_2', 'Contraseña',
    '31', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
    '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
    '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31',
    'Cob Sem 1', 'Enc Real Sem 1', '% Cump sem 1',
    'Cob Sem 2', 'Enc Real Sem 2', '% Cump sem 2',
    'Cob Sem 3', 'Enc Real Sem 3', '% Cump sem 3',
    'Cob Sem 4', 'Enc Real Sem 4', '% Cump sem 4',
    'Cob Sem 5', 'Enc Real Sem 5', '% Cump sem 5',
    'CUMPLIMIENTO MENSUAL', 'bono Teamcore'
  ];

  const headerRow = ws.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } };

  for (let i = 0; i < master.length; i++) {
    const g = master[i];
    const rIdx = i + 2;
    const rowVals = [
      g.usuario, g.zona, g.subgerente, g.cargo, g.nombreTcore, g.nombreCompleto, g.rut,
      g.usuario, `${g.usuario}@ccu_cl`, '2020ccu',
      g.val31Aug,
      // 30 days dummy
      ...new Array(30).fill(2),
      // day 31 (empty)
      0
    ];

    const r = ws.addRow(rowVals);

    // Week 1: Cob, Real, %
    r.getCell(43).value = g.coberturaSemanal;
    r.getCell(44).value = { formula: `SUM(K${rIdx}:Q${rIdx})`, result: g.val31Aug + 12 };
    r.getCell(45).value = { formula: `AR${rIdx}/AQ${rIdx}`, result: (g.val31Aug + 12) / g.coberturaSemanal };
    r.getCell(45).numFmt = '0.0%';

    // Week 2: Cob, Real, %
    r.getCell(46).value = { formula: `AQ${rIdx}`, result: g.coberturaSemanal };
    r.getCell(47).value = { formula: `SUM(R${rIdx}:X${rIdx})`, result: 14 };
    r.getCell(48).value = { formula: `AU${rIdx}/AT${rIdx}`, result: 14 / g.coberturaSemanal };
    r.getCell(48).numFmt = '0.0%';

    // Week 3
    r.getCell(49).value = { formula: `AT${rIdx}`, result: g.coberturaSemanal };
    r.getCell(50).value = { formula: `SUM(Y${rIdx}:AE${rIdx})`, result: 14 };
    r.getCell(51).value = { formula: `AX${rIdx}/AW${rIdx}`, result: 14 / g.coberturaSemanal };
    r.getCell(51).numFmt = '0.0%';

    // Week 4
    r.getCell(52).value = { formula: `AW${rIdx}`, result: g.coberturaSemanal };
    r.getCell(53).value = { formula: `SUM(AF${rIdx}:AL${rIdx})`, result: 14 };
    r.getCell(54).value = { formula: `BA${rIdx}/AZ${rIdx}`, result: 14 / g.coberturaSemanal };
    r.getCell(54).numFmt = '0.0%';

    // Week 5
    r.getCell(55).value = { formula: `AZ${rIdx}`, result: g.coberturaSemanal };
    r.getCell(56).value = { formula: `SUM(AM${rIdx}:AP${rIdx})`, result: 6 };
    r.getCell(57).value = { formula: `BD${rIdx}/BC${rIdx}`, result: 6 / g.coberturaSemanal };
    r.getCell(57).numFmt = '0.0%';

    // Cumplimiento mensual
    r.getCell(58).value = {
      formula: `SUM((AR${rIdx}+AU${rIdx}+AX${rIdx}+BA${rIdx}+BD${rIdx})/(AQ${rIdx}+AT${rIdx}+AW${rIdx}+AZ${rIdx}+BC${rIdx}))`,
      result: (g.val31Aug + 60) / (g.coberturaSemanal * 5)
    };
    r.getCell(58).numFmt = '0.0%';

    // Bono Teamcore
    r.getCell(59).value = {
      formula: `IFERROR(VLOOKUP(BF${rIdx},$BH$59:$BJ$62,3),0)`,
      result: 45000
    };
    r.getCell(59).numFmt = '$#,##0';
  }

  // Bonus table at BH59:BJ62
  ws.getCell('BH59').value = 0;
  ws.getCell('BI59').value = 0.84;
  ws.getCell('BJ59').value = 0;

  ws.getCell('BH60').value = 0.85;
  ws.getCell('BI60').value = 0.89;
  ws.getCell('BJ60').value = 45000;

  ws.getCell('BH61').value = 0.90;
  ws.getCell('BI61').value = 0.94;
  ws.getCell('BJ61').value = 70000;

  ws.getCell('BH62').value = 0.95;
  ws.getCell('BI62').value = 1.00;
  ws.getCell('BJ62').value = 100000;

  await wb.xlsx.writeFile('scratch/test_gestores_output.xlsx');
  console.log('Exported scratch/test_gestores_output.xlsx successfully!');
}

testExport();
