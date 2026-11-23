# 📊 SmartReport Enterprise

Plataforma corporativa moderna de analítica, monitoreo operacional y generación de reportes con previsualización interactiva y descarga en **formato Excel (.xlsx) con gráficos incrustados**.

Desarrollada con **TypeScript, Vue 3, Nuxt 3/4, Vite, Tailwind CSS (estética Inspira UI / minimalista moderna), Apache ECharts y ExcelJS**.

---

## 🚀 Arquitectura y Tecnologías

- **Framework Web:** [Nuxt 3 / 4](https://nuxt.com/) (Vue 3.5, Vite 8, TypeScript estricto).
- **Estética & UI:** Diseño minimalista inspirado en **Inspira UI / shadcn**, modo oscuro y claro reactivo (`@vueuse/core`), tarjetas de cristal esmerilado (*glassmorphism*), badges de estado y micro-interacciones.
- **Visualización:** [Apache ECharts](https://echarts.apache.org/) vía `vue-echarts`, reactivo al tema activo y con motor de captura de instantáneas en alta resolución.
- **Motor de Exportación a Excel:** [ExcelJS](https://github.com/exceljs/exceljs) + [FileSaver](https://github.com/eligrey/FileSaver.js).
  - Encabezados con paleta corporativa y formato automático.
  - Bloque de KPIs integrados en celdas superiores.
  - **Incrustación del gráfico de ECharts** en imagen PNG de alta definición dentro de la hoja de cálculo.
  - Formato condicional de moneda (`$#,##0`), porcentajes (`0.0%`) y números enteros.
- **Iconografía:** [Lucide Icons](https://lucide.dev/).
- **Manejo de Estado & Tipado:** [Pinia](https://pinia.vuejs.org/) + Composables fuertemente tipados.

---

## 📑 Módulos de Reporte Implementados

1. 🕒 **Reporte de Jornadas Abiertas** (`/reports/jornadas-abiertas`):
   - Monitoreo de turnos activos en sala.
   - Detección de desfases horarios y excesos de jornada legal.
   - Gráfico interactivo de horas trabajadas vs umbral permitido.
   - Exportación completa a Excel con gráfico.

2. 🎯 **Reporte TeamCore** (`/reports/teamcore`):
   - Auditoría de ejecución en sala y cálculo de On-Shelf Availability (OSA).
   - Seguimiento de tareas completadas vs asignadas y reporte de quiebres.
   - Gráfico de doble eje (OSA % y quiebres).
   - Exportación a Excel con gráfico.

3. 🛒 **Reporte SMU** (`/reports/smu`):
   - Cobertura y quiebres multiformato en la cadena SMU (**Unimarc, Mayorista 10, Alvi**).
   - Cálculo de pérdida económica estimada por quiebre de stock en sala.
   - Gráfico de impacto financiero y unidades faltantes por sucursal.
   - Exportación a Excel con gráfico.

4. ⏳ **Reporte Locales Pendientes** (`/reports/locales-pendientes`):
   - Backlog y priorización de locales sin visita o con auditorías atrasadas.
   - Semaforización de riesgo por días sin visita (Crítica > 7 días, Alta, Media, Baja).
   - Gráfico de barras horizontal de días acumulados de atraso.
   - Exportación a Excel con gráfico.

5. 🏬 **Reporte Walmart** (`/reports/walmart`):
   - Monitoreo logístico y de nivel de servicio para **Lider Hiper, Express de Lider y SuperBodega aCuenta**.
   - Control de Fill-Rate real vs SLA objetivo (95%).
   - Análisis de faltantes de mercadería y unidades entregadas.
   - Exportación a Excel con gráfico.

---

## 💻 Puesta en Marcha y Ejecución en Servidor

### 1. Iniciar en Servidor de Producción (Recomendado para Despliegues / VPS / PM2 / Docker)
Para ejecutar la aplicación en un servidor sin dependencias del modo desarrollo y con máximo rendimiento:
```bash
npm start
```
> **Nota:** `npm start` verifica automáticamente si existe el paquete compilado en `.output`. Si no existe, ejecuta `nuxt build` de forma transparente y levanta el servidor Nitro optimizado. Para cambiar el puerto: `PORT=8080 npm start` (Linux/Mac) o `$env:PORT="8080"; npm start` (Windows).

O si prefieres el flujo manual tradicional:
```bash
npm run build
npm run start:direct
```

### 2. Iniciar en Modo Desarrollo (Local)
```bash
npm run dev
```
La aplicación se abrirá en `http://localhost:3000`.

### 3. Limpieza de Caché si ocurre algún desajuste
Si alguna vez la caché interna de Nuxt queda desincronizada:
```bash
npm run clean
# o para limpiar y reiniciar en limpio:
npm run fresh
```

---

## 📁 Estructura del Código

```text
smartReport/
├── assets/
│   └── css/
│       └── main.css                  # Estilos base Tailwind y clases Inspira UI
├── components/
│   ├── charts/
│   │   └── ReportChart.vue           # Wrapper ECharts con getChartBase64() para Excel
│   ├── layout/
│   │   ├── AppNavbar.vue             # Barra superior con estado en vivo y fecha
│   │   └── AppSidebar.vue            # Menú lateral con accesos a los 5 reportes
│   └── ui/
│       ├── DataTable.vue             # Tabla reactiva con búsqueda, estados y paginación
│       ├── KpiCard.vue               # Tarjeta KPI con micro-interacción y badge de tendencia
│       ├── ReportHeader.vue          # Cabecera estándar de reportes con botón de Excel
│       └── ThemeToggle.vue           # Selector de Modo Claro / Oscuro
├── composables/
│   ├── useExcelExport.ts             # Motor de generación y descarga de ExcelJS con gráficos
│   └── useReportData.ts              # Modelos tipados y datos de negocio para los 5 reportes
├── layouts/
│   └── default.vue                   # Layout principal de la aplicación
├── pages/
│   ├── index.vue                     # Panel de control y vista ejecutiva global
│   ├── database.vue                  # Panel de infraestructura y estado de base de datos
│   └── reports/
│       ├── jornadas-abiertas.vue     # Módulo 1: Jornadas Abiertas
│       ├── teamcore.vue              # Módulo 2: TeamCore OSA
│       ├── smu.vue                   # Módulo 3: SMU (Unimarc / M10 / Alvi)
│       ├── locales-pendientes.vue    # Módulo 4: Locales Pendientes
│       └── walmart.vue               # Módulo 5: Walmart Chile
├── plugins/
│   └── echarts.client.ts             # Plugin de registro global de Vue-ECharts
├── nuxt.config.ts                    # Configuración central de Nuxt 3/4
├── tailwind.config.js                # Paleta de diseño y tokens Inspira UI
└── package.json
```
