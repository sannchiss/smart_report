export interface GestorMasterItem {
  usuario: string
  zona: string
  subgerente: string
  cargo: string
  nombreTcore: string
  nombreCompleto: string
  rut: string
  usuario2?: string
  coberturaSemanal: number
  coberturaSem5?: number
  val31Aug: number
  active?: boolean
}

export type AttendanceStatus = 'P' | 'I' | 'L' | 'V' | ''

export type GestorAttendanceMap = Record<string, Record<string, AttendanceStatus>>

export const GESTORES_MASTER_CATALOG: GestorMasterItem[] = [
  {
    "usuario": "mletelier",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Maicol Letelier",
    "nombreCompleto": "MAICOL ANTONIO LETELIER YANEZ",
    "rut": "18891510-8",
    "usuario2": "mletelier@ccu_cl",
    "coberturaSemanal": 19,
    "coberturaSem5": 19,
    "val31Aug": 0
  },
  {
    "usuario": "mgguzman",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Maria Gabriela Guzman",
    "nombreCompleto": "MARIA GABRIELA GUZMAN MURGA",
    "rut": "12297789-7",
    "usuario2": "mgguzman@ccu_cl",
    "coberturaSemanal": 20,
    "coberturaSem5": 20,
    "val31Aug": 0
  },
  {
    "usuario": "Francisco  Javier Gutierrez Valdes",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Francisco  Javier Gutierrez Valdes",
    "nombreCompleto": "FRANCISCO GUTIERREZ VALDES",
    "rut": "",
    "usuario2": "franciscogutierrezvaldez@ccu_cl",
    "coberturaSemanal": 21,
    "coberturaSem5": 21,
    "val31Aug": 0
  },
  {
    "usuario": "mmolina",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Marco Antonio Molina Garcia",
    "nombreCompleto": "MARCO ANTONIO MOLINA GARCIA",
    "rut": "12552963-1",
    "usuario2": "mmolina@ccu_cl",
    "coberturaSemanal": 20,
    "coberturaSem5": 20,
    "val31Aug": 0
  },
  {
    "usuario": "mvera",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Michael Vera",
    "nombreCompleto": "MICHAEL CRISTOPHER VERA ZAMORANO",
    "rut": "18154340-K",
    "usuario2": "mvera@ccu_cl",
    "coberturaSemanal": 15,
    "coberturaSem5": 15,
    "val31Aug": 4
  },
  {
    "usuario": "cnavarro",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "CHRISTIAN  NAVARRO PABLETE",
    "nombreCompleto": "CHRISTIAN ALEXANDER NAVARRO POBLETE",
    "rut": "19718168-0",
    "usuario2": "cnavarro@ccu_cl",
    "coberturaSemanal": 19,
    "coberturaSem5": 19,
    "val31Aug": 0
  },
  {
    "usuario": "franciscohernandez",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "PABLO BRAVO ALBORNOZ",
    "nombreCompleto": "Pablo Bravo Alvornoz",
    "rut": "",
    "usuario2": "PABLO BRAVO ALBORNOZ@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "christophercortes",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Christopher Elias Cortes Arcos",
    "nombreCompleto": "CRISTOPHER ELIAS CORTES ARCOS",
    "rut": "21354896-4",
    "usuario2": "christophercortes@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "alejandrocerda",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Alejandro Marcelo Cerda Martinez",
    "nombreCompleto": "ALEJANDRO MARCELO CERDA MARTINEZ",
    "rut": "17255317-6",
    "usuario2": "alejandrocerda@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "mavilugron",
    "zona": "Centro Sur",
    "subgerente": "CRISTIAN CAMPOS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Marlitt Vilugron",
    "nombreCompleto": "MARLITT CATERINE VILUGRON BUSTOS",
    "rut": "13135685-4",
    "usuario2": "mavilugron@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "fabianartrescardenas",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Fabian Franco Artres Cardenas",
    "nombreCompleto": "FABIAN FRANCO ARTRES CARDENAS",
    "rut": "19096938-K",
    "usuario2": "fabianartrescardenas@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "clsilva",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Claudia Isabel Silva Munoz",
    "nombreCompleto": "CLAUDIA ISABEL SILVA MUNOZ",
    "rut": "11615742-K",
    "usuario2": "clsilva@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 10,
    "val31Aug": 0
  },
  {
    "usuario": "hdiaza",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Hans Diaz",
    "nombreCompleto": "HANS HUGO DIAZ ASTORGA",
    "rut": "16249644-1",
    "usuario2": "hdiaza@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 10,
    "val31Aug": 0
  },
  {
    "usuario": "aiturrieta",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Abigail Iturrieta",
    "nombreCompleto": "ABIGAIL GERALDINE ITURRIETA ITURRIETA",
    "rut": "16832804-4",
    "usuario2": "aiturrieta@ccu_cl",
    "coberturaSemanal": 12,
    "coberturaSem5": 12,
    "val31Aug": 0
  },
  {
    "usuario": "danunez",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Dayana Nuñez Rivera",
    "nombreCompleto": "DAYANA DE JESUS NUÑEZ QUINTERO",
    "rut": "26687386-7",
    "usuario2": "danunez@ccu_cl",
    "coberturaSemanal": 8,
    "coberturaSem5": 8,
    "val31Aug": 0
  },
  {
    "usuario": "yogonzalez",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "YORYERT CATALINA GONZALEZ CASTILLO",
    "nombreCompleto": "YORYERT CATALINA GONZALEZ CASTILLO",
    "rut": "26687386-7",
    "usuario2": "yogonzalez@ccu_cl",
    "coberturaSemanal": 12,
    "coberturaSem5": 12,
    "val31Aug": 0
  },
  {
    "usuario": "snbarra",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "STEPHANIE NICOLE BARRA PEREZ",
    "nombreCompleto": "STEPHANIE NICOLE BARRA PEREZ",
    "rut": "18414574-K",
    "usuario2": "snbarra@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 10,
    "val31Aug": 0
  },
  {
    "usuario": "melisafernandagonzalez",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Darwin Ayarte Munoz",
    "nombreCompleto": "AYARTE MUNOZ DARWIN CRISTIAN",
    "rut": "19710350-7",
    "usuario2": "darwinayartemunoz @ccu_cl",
    "coberturaSemanal": 11,
    "coberturaSem5": 11,
    "val31Aug": 0
  },
  {
    "usuario": "mpena",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "MARIA TERESA PENA LOPEZ",
    "nombreCompleto": "MARIA TERESA PENA LOPEZ",
    "rut": "9752510-2",
    "usuario2": "mpena@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "jyanez",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "CLAUDIO ANDRES  ARAOS HENRIQUEZ",
    "nombreCompleto": "CLAUDIO ANDRES ARAOS HENRIQUEZ",
    "rut": "15.021.660-5",
    "usuario2": "claudioaraoshenriquez@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "nriveros",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "NATALIA DEL CARMEN RIVEROS PASTEN",
    "nombreCompleto": "NATALIA DEL CARMEN RIVEROS PASTEN",
    "rut": "13221576-6",
    "usuario2": "nriveros@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "mareveco",
    "zona": "Norte",
    "subgerente": "BORIS ROJAS",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "AMANDA ARIELA  OLEA GALLEGUILLOS",
    "nombreCompleto": "AMANDA ARIELA OLEA GALLEGUILLOS",
    "rut": "12.209.767-6",
    "usuario2": "amandaoleagalleguillos@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "prabanal",
    "zona": "Santiago",
    "subgerente": "MIGUEL ARRUE",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Pedro Daniel Rabanal Rivera",
    "nombreCompleto": "PEDRO DANIEL RABANAL RIVERA",
    "rut": "14462652-4",
    "usuario2": "prabanal@ccu_cl",
    "coberturaSemanal": 20,
    "coberturaSem5": 20,
    "val31Aug": 3
  },
  {
    "usuario": "jpenag",
    "zona": "Santiago",
    "subgerente": "MIGUEL ARRUE",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Jorge Edmundo Pena Gamboa",
    "nombreCompleto": "JORGE EDMUNDO PEÑA GAMBOA",
    "rut": "13701181-6",
    "usuario2": "jpenag@ccu_cl",
    "coberturaSemanal": 17,
    "coberturaSem5": 17,
    "val31Aug": 2
  },
  {
    "usuario": "fguerra",
    "zona": "Santiago",
    "subgerente": "MIGUEL ARRUE",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Fernando Guerra",
    "nombreCompleto": "FERNANDO ANDRES GUERRA GAZMURI",
    "rut": "12269831-9",
    "usuario2": "fguerra@ccu_cl",
    "coberturaSemanal": 7,
    "coberturaSem5": 7,
    "val31Aug": 0
  },
  {
    "usuario": "riojeda",
    "zona": "Santiago",
    "subgerente": "MIGUEL ARRUE",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Ricardo Rafael Ojeda Briceno",
    "nombreCompleto": "OJEDA BRICENO RICARDO RAFAEL",
    "rut": "27029345-K",
    "usuario2": "riojeda@ccu_cl",
    "coberturaSemanal": 17,
    "coberturaSem5": 17,
    "val31Aug": 0
  },
  {
    "usuario": "rreyes",
    "zona": "Santiago",
    "subgerente": "MIGUEL ARRUE",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "ROBERTO REYES HIDALGO",
    "nombreCompleto": "ROBERTO CARLOS REYES HIDALGO",
    "rut": "11738153-6",
    "usuario2": "rreyes@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "sguajardo",
    "zona": "Santiago",
    "subgerente": "MIGUEL ARRUE",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "SANDRA GUAJARDO RIQUELME",
    "nombreCompleto": "SANDRA GUAJARDO RIQUELME",
    "rut": "10678777-8",
    "usuario2": "sguajardo@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "avega",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Antonio  Vega",
    "nombreCompleto": "ANTONIO VEGA SEGUEL",
    "rut": "11579590-2",
    "usuario2": "avega@ccu_cl",
    "coberturaSemanal": 18,
    "coberturaSem5": 18,
    "val31Aug": 0
  },
  {
    "usuario": "psalazar",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "PAOLA SALAZAR",
    "nombreCompleto": "PAOLA SENETT SALAZAR GERBIER",
    "rut": "8796943-6",
    "usuario2": "psalazar@ccu_cl",
    "coberturaSemanal": 13,
    "coberturaSem5": 13,
    "val31Aug": 6
  },
  {
    "usuario": "alanfernandez",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "ALAN  FERNANDEZ",
    "nombreCompleto": "ALAN BORIS FERNANDEZ FIGUEROA",
    "rut": "16052508-8",
    "usuario2": "alanfernandez@ccu_cl",
    "coberturaSemanal": 11,
    "coberturaSem5": 11,
    "val31Aug": 0
  },
  {
    "usuario": "gsalgado",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Guillermo Salgado",
    "nombreCompleto": "GUILLERMO ORLANDO SALGADO MORALES",
    "rut": "12536187-0",
    "usuario2": "gsalgado@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 10,
    "val31Aug": 0
  },
  {
    "usuario": "jmaril",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Jose Maril",
    "nombreCompleto": "JOSE EDUARDO MARIL HUENTECONA",
    "rut": "16966988-0",
    "usuario2": "jmaril@ccu_cl",
    "coberturaSemanal": 12,
    "coberturaSem5": 12,
    "val31Aug": 0
  },
  {
    "usuario": "lmaldonado",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Luis Maldonado Gatica",
    "nombreCompleto": "LUIS ANTONIO MALDONADO GATICA",
    "rut": "16434485-1",
    "usuario2": "lmaldonado@ccu_cl",
    "coberturaSemanal": 14,
    "coberturaSem5": 14,
    "val31Aug": 4
  },
  {
    "usuario": "mgauna",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Maria Gauna Correa",
    "nombreCompleto": "MARIA LUISA GAUNA CORREA",
    "rut": "15620345-9",
    "usuario2": "mgauna@ccu_cl",
    "coberturaSemanal": 11,
    "coberturaSem5": 11,
    "val31Aug": 0
  },
  {
    "usuario": "maespinoza",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Mario Espinoza",
    "nombreCompleto": "MARIO RODRIGO ESPINOZA MENDOZA",
    "rut": "13846847-K",
    "usuario2": "maespinoza@ccu_cl",
    "coberturaSemanal": 6,
    "coberturaSem5": 6,
    "val31Aug": 0
  },
  {
    "usuario": "nnadia",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Nadia Ester Nuñez Rivera",
    "nombreCompleto": "NADIA ESTER NUÑEZ RIVERA",
    "rut": "15847675-4",
    "usuario2": "nnadia@ccu_cl",
    "coberturaSemanal": 20,
    "coberturaSem5": 20,
    "val31Aug": 0
  },
  {
    "usuario": "lrivas",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Luis Rivas",
    "nombreCompleto": "LUIS FERNANDO RIVAS MACAYA",
    "rut": "13106094-7",
    "usuario2": "lrivas@ccu_cl",
    "coberturaSemanal": 18,
    "coberturaSem5": 18,
    "val31Aug": 0
  },
  {
    "usuario": "jbarria",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "JAVIER BARRIA MILIPILLAN",
    "nombreCompleto": "JAVIER ALEXIS BARRIA MILIPILLAN",
    "rut": "15300865-5",
    "usuario2": "jbarria@ccu_cl",
    "coberturaSemanal": 17,
    "coberturaSem5": 17,
    "val31Aug": 0
  },
  {
    "usuario": "laquevedo",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Leslie Cecilia Aquevedo Vega",
    "nombreCompleto": "LESLIE CECILIA AQUEVEDO VEGA",
    "rut": "15326790-1",
    "usuario2": "laquevedo@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "kvergara",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR",
    "nombreTcore": "Katia Vergara",
    "nombreCompleto": "KATTIA ALEJANDRA VERGARA FLORES",
    "rut": "12729709-6",
    "usuario2": "kvergara@ccu_cl",
    "coberturaSemanal": 8,
    "coberturaSem5": 8,
    "val31Aug": 0
  },
  {
    "usuario": "colivares",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR",
    "nombreTcore": "Cristian  Olivares",
    "nombreCompleto": "CRISTIAN RICARDO OLIVER VERGARA",
    "rut": "15828380-8",
    "usuario2": "colivares@ccu_cl",
    "coberturaSemanal": 2,
    "coberturaSem5": 2,
    "val31Aug": 0
  },
  {
    "usuario": "aleon",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Alex Armando Leon Espinoza",
    "nombreCompleto": "ALEX ARMANDO LEON ESPINOZA",
    "rut": "15177562-4",
    "usuario2": "aleon@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "planderos",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "Pedro Eladio Landeros Melillan",
    "nombreCompleto": "PEDRO ELADIO LANDEROS MELILLAN",
    "rut": "13076377-4",
    "usuario2": "planderos@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "diegogonzalez",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "FRANCISCO  DIAZ GUEICHA",
    "nombreCompleto": "Francisco Diaz Gueicha",
    "rut": "178557068",
    "usuario2": "fdiazg@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "jealvarado",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "SUPERVISOR PT",
    "nombreTcore": "JESSICA VIVIANA ALVARADO CARCAMO",
    "nombreCompleto": "JESSICA VIVIANA ALVARADO CARCAMO",
    "rut": "9531330-2",
    "usuario2": "jealvarado@ccu_cl",
    "coberturaSemanal": 10,
    "coberturaSem5": 5,
    "val31Aug": 0
  },
  {
    "usuario": "jorgesegovia",
    "zona": "Sur",
    "subgerente": "DANIEL GIMENEZ",
    "cargo": "GESTOR VENTAS",
    "nombreTcore": "Jorge Edison Segovia Vera",
    "nombreCompleto": "JORGE EDISON SEGOVIA VERA",
    "rut": "13820046-9",
    "usuario2": "jorgesegovia",
    "coberturaSemanal": 10,
    "coberturaSem5": 10,
    "val31Aug": 0
  }
]

export function getDefaultCobSem5(item: Pick<GestorMasterItem, 'cargo' | 'coberturaSemanal' | 'coberturaSem5'>): number {
  if (item.coberturaSem5 !== undefined && item.coberturaSem5 !== null && !Number.isNaN(Number(item.coberturaSem5))) {
    return Number(item.coberturaSem5)
  }
  return (item.cargo || '').trim().toUpperCase() === 'SUPERVISOR PT' ? 5 : (Number(item.coberturaSemanal) || 0)
}

export function findGestorInMaster(nameOrUser: string, catalog: GestorMasterItem[] = GESTORES_MASTER_CATALOG): GestorMasterItem | undefined {
  if (!nameOrUser) return undefined
  const clean = nameOrUser.trim().toLowerCase()
  return catalog.find(
    g => g.nombreTcore.trim().toLowerCase() === clean ||
         g.nombreCompleto.trim().toLowerCase() === clean ||
         g.usuario.trim().toLowerCase() === clean
  )
}

export const BONO_TIERS = [
  { minPct: 0.95, amount: 100000, label: 'Oro (.000)', color: 'emerald' },
  { minPct: 0.90, amount: 70000, label: 'Plata (.000)', color: 'blue' },
  { minPct: 0.85, amount: 45000, label: 'Bronce (.000)', color: 'amber' },
  { minPct: 0.00, amount: 0, label: 'Sin Bono ()', color: 'zinc' }
] as const

export function calculateBonoTeamCore(cumpMensual: number): { amount: number; label: string; color: string } {
  if (cumpMensual >= 0.95) return { amount: 100000, label: 'Oro (.000)', color: 'emerald' }
  if (cumpMensual >= 0.90) return { amount: 70000, label: 'Plata (.000)', color: 'blue' }
  if (cumpMensual >= 0.85) return { amount: 45000, label: 'Bronce (.000)', color: 'amber' }
  return { amount: 0, label: 'Sin Bono ()', color: 'zinc' }
}
