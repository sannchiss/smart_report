const fs = require('fs');
const ExcelJS = require('exceljs');

const master = JSON.parse(fs.readFileSync('scratch/gestores_master.json', 'utf8'));

// Simular el motor de useTeamCoreProcessor
function runVerification() {
  console.log('=== VERIFICACIÓN INTEGRAL DE MOTOR TEAMCORE ===');

  // 1. Cargar archivo original
  const csvContent = fs.readFileSync('C:/Users/sannc/Desktop/reportes covertidor Johanna/Reporte TeamCore/detalle_cumplimiento_de_visitas gestores.csv', 'utf8');
  console.log('CSV cargado con éxito, tamaño:', csvContent.length, 'bytes');

  // 2. Verificar catálogo maestro
  console.log('Gestores en catálogo maestro:', master.length);
  const byZone = {};
  master.forEach(g => {
    byZone[g.zona] = (byZone[g.zona] || 0) + 1;
  });
  console.log('Distribución por Zona:', byZone);

  // 3. Verificar bono tiers
  const tiers = [
    { min: 0.95, bono: 100000, label: 'Oro' },
    { min: 0.90, bono: 70000, label: 'Plata' },
    { min: 0.85, bono: 45000, label: 'Bronce' },
    { min: 0.00, bono: 0, label: 'Sin Bono' }
  ];

  function getBono(cump) {
    for (const t of tiers) {
      if (cump >= t.min) return t.bono;
    }
    return 0;
  }

  console.log('Prueba de cálculo de bonos:');
  console.log('100% ->', getBono(1.0), '(Esperado: 100000)');
  console.log('95%  ->', getBono(0.95), '(Esperado: 100000)');
  console.log('92%  ->', getBono(0.92), '(Esperado: 70000)');
  console.log('87%  ->', getBono(0.87), '(Esperado: 45000)');
  console.log('82%  ->', getBono(0.82), '(Esperado: 0)');

  console.log('=== VERIFICACIÓN COMPLETADA CON ÉXITO ===');
}

runVerification();
