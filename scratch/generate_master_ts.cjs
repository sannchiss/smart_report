const fs = require('fs');

const master = JSON.parse(fs.readFileSync('scratch/gestores_master.json', 'utf8'));

const tsContent = `export interface GestorMasterItem {
  usuario: string
  zona: string
  subgerente: string
  cargo: string
  nombreTcore: string
  nombreCompleto: string
  rut: string
  usuario2?: string
  coberturaSemanal: number
  val31Aug: number
}

export const GESTORES_MASTER_CATALOG: GestorMasterItem[] = ${JSON.stringify(master, null, 2)}

export function findGestorInMaster(nameOrUser: string): GestorMasterItem | undefined {
  if (!nameOrUser) return undefined
  const clean = nameOrUser.trim().toLowerCase()
  return GESTORES_MASTER_CATALOG.find(
    g => g.nombreTcore.trim().toLowerCase() === clean ||
         g.nombreCompleto.trim().toLowerCase() === clean ||
         g.usuario.trim().toLowerCase() === clean
  )
}

export const BONO_TIERS = [
  { minPct: 0.95, amount: 100000, label: 'Oro ($100.000)', color: 'emerald' },
  { minPct: 0.90, amount: 70000, label: 'Plata ($70.000)', color: 'blue' },
  { minPct: 0.85, amount: 45000, label: 'Bronce ($45.000)', color: 'amber' },
  { minPct: 0.00, amount: 0, label: 'Sin Bono ($0)', color: 'zinc' }
] as const

export function calculateBonoTeamCore(cumpMensual: number): { amount: number; label: string; color: string } {
  if (cumpMensual >= 0.95) return { amount: 100000, label: 'Oro ($100.000)', color: 'emerald' }
  if (cumpMensual >= 0.90) return { amount: 70000, label: 'Plata ($70.000)', color: 'blue' }
  if (cumpMensual >= 0.85) return { amount: 45000, label: 'Bronce ($45.000)', color: 'amber' }
  return { amount: 0, label: 'Sin Bono ($0)', color: 'zinc' }
}
`

fs.writeFileSync('utils/gestoresMaster.ts', tsContent, 'utf8');
console.log('utils/gestoresMaster.ts generated successfully!');
