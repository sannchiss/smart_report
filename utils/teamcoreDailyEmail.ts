export interface DailyEmailGestorRow {
  nombre: string
  zona: string
  subgerente: string
  totalReal: number
  totalCob: number
  cumplimientoMensual: number
}

export interface DailyEmailMercRow {
  nombre: string
  usuario: string
  zona: string
  nombreCompletoGestor: string
  sala?: string
  totalReal: number
  totalCob: number
  cumplimientoMensual: number
}

export interface DailyEmailTdGroup {
  zona: string
  total: number
  avgSem1Pct: number
  avgSem2Pct: number
  avgSem3Pct: number
  avgSem4Pct: number
  avgSem5Pct: number
  avgCumplimientoMensual: number
  items: Array<{
    label: string
    count?: number
    avgSem1Pct: number
    avgSem2Pct: number
    avgSem3Pct: number
    avgSem4Pct: number
    avgSem5Pct: number
    avgCumplimientoMensual: number
  }>
}

export interface DailyEmailPayload {
  reportDate: string
  periodLabel: string
  umbralGestores: number       // Ej: 0.73 (73%)
  umbralMercaderistas: number  // Ej: 0.70 (70%)
  indicaciones: string
  firma?: string
  gestoresSummary: { total: number; avgMensual: number } | null
  mercaderistasSummary: { total: number; avgMensual: number } | null
  gestoresTdGroups: DailyEmailTdGroup[]
  mercaderistasTdGroups: DailyEmailTdGroup[]
  criticosGestores: DailyEmailGestorRow[]
  criticosMercaderistas: DailyEmailMercRow[]
}

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const pctCell = (val: number, bold = false) => {
  const pct = (Number(val || 0) * 100).toFixed(1) + '%'
  let bg = '#fee2e2'
  let color = '#991b1b'
  if (val >= 0.84) {
    bg = '#dcfce7'
    color = '#166534'
  } else if (val >= 0.73) {
    bg = '#fef3c7'
    color = '#92400e'
  }
  return `<td style="padding:5px 6px;border:1px solid #d4d4d8;text-align:center;background:${bg};color:${color};font-weight:${bold ? '700' : '600'};font-size:11px;white-space:nowrap;">${pct}</td>`
}

const buildTdSection = (title: string, colLabel: string, groups: DailyEmailTdGroup[], includeCount: boolean) => {
  if (!groups || groups.length === 0) {
    return `<h3 style="margin:18px 0 6px;font-size:14px;color:#18181b;">${esc(title)}</h3>
    <p style="margin:0 0 12px;font-size:12px;color:#71717a;font-style:italic;">Pendiente de carga para esta fecha de corte.</p>`
  }

  const rowsHtml = groups
    .map((g) => {
      const zoneHeader = `<tr style="background:#f1f5f9;">
        <td style="padding:6px;border:1px solid #d4d4d8;font-weight:700;font-size:11px;color:#0f172a;">ZONA ${esc(g.zona)}</td>
        <td style="padding:6px;border:1px solid #d4d4d8;font-size:11px;font-weight:700;color:#334155;">${includeCount ? `${g.total} pers.` : 'Subtotal zona'}</td>
        ${pctCell(g.avgSem1Pct, true)}
        ${pctCell(g.avgSem2Pct, true)}
        ${pctCell(g.avgSem3Pct, true)}
        ${pctCell(g.avgSem4Pct, true)}
        ${pctCell(g.avgSem5Pct, true)}
        ${pctCell(g.avgCumplimientoMensual, true)}
      </tr>`

      const detailRows = g.items
        .map(
          (item) => `<tr>
          <td style="padding:5px 6px 5px 14px;border:1px solid #e4e4e7;font-size:11px;color:#27272a;">${esc(item.label)}</td>
          <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;color:#52525b;text-align:center;">${includeCount ? (item.count ?? 1) : '—'}</td>
          ${pctCell(item.avgSem1Pct)}
          ${pctCell(item.avgSem2Pct)}
          ${pctCell(item.avgSem3Pct)}
          ${pctCell(item.avgSem4Pct)}
          ${pctCell(item.avgSem5Pct)}
          ${pctCell(item.avgCumplimientoMensual, true)}
        </tr>`
        )
        .join('')

      return zoneHeader + detailRows
    })
    .join('')

  return `
  <h3 style="margin:18px 0 8px;font-size:14px;color:#18181b;border-bottom:2px solid #7c3aed;padding-bottom:4px;">${esc(title)}</h3>
  <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;margin-bottom:12px;">
    <thead>
      <tr style="background:#0f172a;color:#ffffff;">
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:left;font-size:11px;">${esc(colLabel)}</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">${includeCount ? 'N°' : 'Nivel'}</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">S1%</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">S2%</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">S3%</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">S4%</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">S5%</th>
        <th style="padding:7px 6px;border:1px solid #0f172a;text-align:center;font-size:11px;">Mensual%</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>`
}

export function buildDailyReportEmailHtml(payload: DailyEmailPayload): string {
  const uG = Math.round(payload.umbralGestores * 100)
  const uM = Math.round(payload.umbralMercaderistas * 100)
  const indicacionesHtml = esc(
    payload.indicaciones ||
      'Solicitamos revisar con urgencia el estado de cumplimiento y enviar plan de acción para los casos bajo el umbral crítico.'
  ).replace(/\n/g, '<br/>')

  const gKpi = payload.gestoresSummary
    ? `<strong>${payload.gestoresSummary.total}</strong> supervisores/gestores | Cump. mensual: <strong>${(payload.gestoresSummary.avgMensual * 100).toFixed(1)}%</strong> | Críticos (&lt; ${uG}%): <strong style="color:#b91c1c;">${payload.criticosGestores.length}</strong>`
    : '<em>Pendiente de carga</em>'

  const mKpi = payload.mercaderistasSummary
    ? `<strong>${payload.mercaderistasSummary.total}</strong> mercaderistas | Cump. mensual: <strong>${(payload.mercaderistasSummary.avgMensual * 100).toFixed(1)}%</strong> | Críticos (&lt; ${uM}%): <strong style="color:#b91c1c;">${payload.criticosMercaderistas.length}</strong>`
    : '<em>Pendiente de carga</em>'

  const critGestoresHtml =
    payload.criticosGestores.length > 0
      ? `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;margin-bottom:14px;">
          <thead>
            <tr style="background:#7f1d1d;color:#ffffff;">
              <th style="padding:6px;border:1px solid #7f1d1d;text-align:left;font-size:11px;">Gestor / Supervisor</th>
              <th style="padding:6px;border:1px solid #7f1d1d;text-align:left;font-size:11px;">Zona</th>
              <th style="padding:6px;border:1px solid #7f1d1d;text-align:left;font-size:11px;">Subgerente</th>
              <th style="padding:6px;border:1px solid #7f1d1d;text-align:center;font-size:11px;">Realizadas</th>
              <th style="padding:6px;border:1px solid #7f1d1d;text-align:center;font-size:11px;">Meta</th>
              <th style="padding:6px;border:1px solid #7f1d1d;text-align:center;font-size:11px;">% Mensual</th>
            </tr>
          </thead>
          <tbody>
            ${payload.criticosGestores
              .map(
                (r) => `<tr>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;font-weight:600;">${esc(r.nombre)}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;">${esc(r.zona)}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;">${esc(r.subgerente)}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;text-align:center;">${r.totalReal}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;text-align:center;">${r.totalCob}</td>
                ${pctCell(r.cumplimientoMensual, true)}
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p style="margin:0 0 12px;font-size:12px;color:#15803d;">Sin supervisores/gestores bajo el ${uG}% en este corte.</p>`

  const critMercHtml =
    payload.criticosMercaderistas.length > 0
      ? `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;margin-bottom:14px;">
          <thead>
            <tr style="background:#9a3412;color:#ffffff;">
              <th style="padding:6px;border:1px solid #9a3412;text-align:left;font-size:11px;">Mercaderista</th>
              <th style="padding:6px;border:1px solid #9a3412;text-align:left;font-size:11px;">Usuario</th>
              <th style="padding:6px;border:1px solid #9a3412;text-align:left;font-size:11px;">Gestor a Cargo</th>
              <th style="padding:6px;border:1px solid #9a3412;text-align:left;font-size:11px;">Sala</th>
              <th style="padding:6px;border:1px solid #9a3412;text-align:center;font-size:11px;">Real. / Meta</th>
              <th style="padding:6px;border:1px solid #9a3412;text-align:center;font-size:11px;">% Mensual</th>
            </tr>
          </thead>
          <tbody>
            ${payload.criticosMercaderistas
              .map(
                (r) => `<tr>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;font-weight:600;">${esc(r.nombre)}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:10px;color:#52525b;">${esc(r.usuario)}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:10px;">${esc(r.nombreCompletoGestor)}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:10px;color:#52525b;">${esc(r.sala || '—')}</td>
                <td style="padding:5px 6px;border:1px solid #e4e4e7;font-size:11px;text-align:center;">${r.totalReal} / ${r.totalCob}</td>
                ${pctCell(r.cumplimientoMensual, true)}
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p style="margin:0 0 12px;font-size:12px;color:#15803d;">Sin mercaderistas bajo el ${uM}% en este corte.</p>`

  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#18181b;line-height:1.45;max-width:960px;">
  <h2 style="margin:0 0 6px;font-size:18px;color:#0f172a;">Seguimiento de Cumplimiento — Supervisores y Mercaderistas</h2>
  <p style="margin:0 0 12px;font-size:12px;color:#52525b;"><strong>Fecha de corte:</strong> ${esc(payload.reportDate)} &nbsp;|&nbsp; <strong>Período:</strong> ${esc(payload.periodLabel || 'Actual')}</p>

  <div style="padding:10px 14px;background:#fef2f2;border-left:4px solid #dc2626;margin-bottom:14px;font-size:12px;color:#7f1d1d;">
    <strong>Llamado de Atención:</strong><br/>
    ${indicacionesHtml}
  </div>

  <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin-bottom:14px;">
    <tr>
      <td style="width:50%;padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:12px;">
        <strong style="color:#1e3a8a;">Módulo Supervisores / Gestores</strong><br/>${gKpi}
      </td>
      <td style="width:50%;padding:8px 10px;background:#faf5ff;border:1px solid #d8b4fe;font-size:12px;">
        <strong style="color:#581c87;">Módulo Mercaderistas</strong><br/>${mKpi}
      </td>
    </tr>
  </table>

  ${buildTdSection('1. TD Supervisores / Gestores (Resumen por Zona)', 'Zona / Gestor', payload.gestoresTdGroups, false)}
  ${buildTdSection('2. TD Mercaderistas (Resumen por Zona y Gestor a Cargo)', 'Zona / Gestor a Cargo', payload.mercaderistasTdGroups, true)}

  <h3 style="margin:20px 0 8px;font-size:14px;color:#991b1b;border-bottom:2px solid #dc2626;padding-bottom:4px;">3. Llamado de Atención — Supervisores / Gestores Críticos (&lt; ${uG}%)</h3>
  ${critGestoresHtml}

  <h3 style="margin:20px 0 8px;font-size:14px;color:#9a3412;border-bottom:2px solid #ea580c;padding-bottom:4px;">4. Llamado de Atención — Mercaderistas Críticos (&lt; ${uM}%)</h3>
  ${critMercHtml}

  <p style="margin:18px 0 0;font-size:12px;color:#3f3f46;">
    Atentamente,<br/>
    <strong>${esc(payload.firma || 'Equipo Smart Reports')}</strong>
  </p>
</div>`
}
