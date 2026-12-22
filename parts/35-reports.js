/* ============================================================
   Kubo · reportes: dona por categoría y flujo de efectivo
   ============================================================ */
'use strict';

function renderReports(el) {
  const isIncome = ui.reportType === 'income';
  const month = ui.month;
  const source = isIncome ? incomeByCategory(month) : spentByCategory(month);
  const cats = categoriesFor(isIncome ? 'ingreso' : 'expense').map(c => ({ category: c, value: source[c] || 0 })).filter(x => x.value > 0).sort((a, b) => b.value - a.value);
  const total = cats.reduce((s, x) => s + x.value, 0);
  const label = isIncome ? 'Ingresos' : 'Gastos';
  let html = '<div class="report-toolbar"><div><div class="section-title" style="margin-bottom:0"><h2>' + (isIncome ? 'Ingresos por categoría' : 'Gastos por categoría') + '</h2></div><p class="sub" style="margin:4px 0 0;font-size:12px;color:var(--muted)">' + escapeHTML(cap(monthLabel(month))) + '</p></div>' +
    '<div class="segmented" aria-label="Tipo de reporte"><button type="button" data-action="report-type" data-type="expense" class="' + (!isIncome ? 'active' : '') + '">Gastos</button><button type="button" data-action="report-type" data-type="income" class="' + (isIncome ? 'active' : '') + '">Ingresos</button></div></div>';
  if (!cats.length) {
    html += emptyStateHTML('pie', 'Sin ' + label.toLowerCase() + ' este mes', 'Cuando registres ' + (isIncome ? 'ingresos' : 'gastos') + ' en ' + monthLabel(month) + ' verás aquí su distribución por categoría.');
  } else {
    const C = 2 * Math.PI * 74;
    let offset = 0;
    let segments = '';
    for (const item of cats) {
      const frac = item.value / total;
      const rawLen = frac * C;
      const gap = cats.length > 1 ? Math.min(4, rawLen * 0.16) : 0;
      const dash = Math.max(0.6, rawLen - gap);
      const color = categoryColor(item.category);
      segments += '<circle class="donut-seg" cx="100" cy="100" r="74" fill="none" style="stroke:' + color + '" stroke-width="30" stroke-dasharray="' + dash.toFixed(2) + ' ' + Math.max(0, C - dash).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 100 100)"><title>' + escapeHTML(item.category) + ': ' + escapeHTML(formatMoney(item.value)) + ' (' + (frac * 100).toFixed(1) + '%)</title></circle>';
      offset += rawLen;
    }
    let legend = '';
    for (const item of cats) {
      const pct = total > 0 ? (item.value / total) * 100 : 0;
      const color = categoryColor(item.category);
      const count = transactionsInMonth(month).filter(t => t.type === (isIncome ? 'ingreso' : 'gasto') && t.category === item.category).length;
      legend += '<div class="legend-row"><span class="legend-dot" style="background:' + color + '"></span>' +
        '<span class="legend-name">' + escapeHTML(item.category) + '<small>' + count + (count === 1 ? ' movimiento' : ' movimientos') + '</small></span>' +
        '<span class="legend-amount money">' + escapeHTML(formatMoney(item.value)) + '</span>' +
        '<span class="legend-pct">' + pct.toFixed(pct >= 10 ? 0 : 1) + '%</span>' +
        '<span class="legend-bar"><span style="width:' + Math.max(2, pct).toFixed(1) + '%;background:' + color + '"></span></span></div>';
    }
    html += '<div class="card card-pad"><div class="donut-layout">' +
      '<div class="donut-wrap"><svg viewBox="0 0 200 200" role="img" aria-label="' + escapeHTML(label) + ' por categoría: ' + escapeHTML(formatMoney(total)) + '">' +
      '<circle class="donut-track" cx="100" cy="100" r="74" fill="none" stroke-width="30"/>' + segments +
      '<text x="100" y="96" text-anchor="middle" class="donut-center-total">' + escapeHTML(formatCompact(total)) + '</text>' +
      '<text x="100" y="115" text-anchor="middle" class="donut-center-label">' + escapeHTML(label) + '</text>' +
      '<text x="100" y="130" text-anchor="middle" class="donut-center-label" style="text-transform:none;letter-spacing:0">' + escapeHTML(monthLabel(month)) + '</text>' +
      '</svg></div><div class="legend">' + legend + '</div></div></div>';
  }

  const months = [];
  for (let i = -5; i <= 0; i++) {
    const md = addMonths(month, i);
    months.push({ d: md, totals: monthTotals(md) });
  }
  const maxValue = Math.max(1, ...months.map(m => Math.max(m.totals.income, m.totals.expense)));
  const niceMax = (v => {
    const exp = Math.floor(Math.log10(v));
    const base = Math.pow(10, exp);
    const n = v / base;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * base;
  })(maxValue * 1.06);
  const W = 760, H = 280, left = 58, right = 12, top = 16, bottom = 36;
  const plotW = W - left - right, plotH = H - top - bottom;
  const groupW = plotW / 6;
  const barW = Math.min(20, groupW * 0.24);
  const yOf = v => top + plotH - (Math.max(0, v) / niceMax) * plotH;
  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Flujo de efectivo de los últimos 6 meses">';
  for (let k = 0; k <= 4; k++) {
    const y = top + (plotH * k) / 4;
    const value = niceMax * (4 - k) / 4;
    svg += '<line x1="' + left + '" y1="' + y.toFixed(1) + '" x2="' + (W - right) + '" y2="' + y.toFixed(1) + '" style="stroke:' + (k === 4 ? 'var(--chart-axis)' : 'var(--chart-grid)') + '" stroke-width="1"/>' +
      '<text x="' + (left - 8) + '" y="' + y.toFixed(1) + '" text-anchor="end" dominant-baseline="middle" class="cf-axis">' + escapeHTML(formatCompact(value)) + '</text>';
  }
  months.forEach((m, i) => {
    const cx = left + groupW * (i + 0.5);
    const inc = m.totals.income, exp = m.totals.expense;
    const yi = yOf(inc), ye = yOf(exp);
    const hi = Math.max(inc > 0 ? 2 : 0, top + plotH - yi);
    const he = Math.max(exp > 0 ? 2 : 0, top + plotH - ye);
    if (inc > 0) svg += '<rect x="' + (cx - barW - 2).toFixed(1) + '" y="' + (top + plotH - hi).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hi.toFixed(1) + '" rx="4" style="fill:var(--chart-income)"><title>' + escapeHTML(cap(monthLabel(m.d))) + ' · Ingresos: ' + escapeHTML(formatMoney(inc)) + '</title></rect>';
    if (exp > 0) svg += '<rect x="' + (cx + 2).toFixed(1) + '" y="' + (top + plotH - he).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + he.toFixed(1) + '" rx="4" style="fill:var(--chart-expense)"><title>' + escapeHTML(cap(monthLabel(m.d))) + ' · Gastos: ' + escapeHTML(formatMoney(exp)) + '</title></rect>';
    svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" class="cf-month' + (i === 5 ? ' current' : '') + '">' + escapeHTML(monthShort(m.d)) + '</text>';
  });
  svg += '</svg>';
  const anyFlow = months.some(m => m.totals.income > 0 || m.totals.expense > 0);
  html += '<div class="card cashflow-card"><div class="section-title"><div><h2>Flujo de efectivo</h2><p>Últimos 6 meses hasta ' + escapeHTML(monthLabel(month)) + '</p></div><div class="cf-legend"><span><i style="background:var(--chart-income)"></i>Ingresos</span><span><i style="background:var(--chart-expense)"></i>Gastos</span></div></div>';
  html += anyFlow ? svg : emptyStateHTML('chart', 'Sin flujo en este periodo', 'Registra ingresos y gastos para comparar los últimos seis meses.');
  html += '</div>';
  el.innerHTML = html;
}
