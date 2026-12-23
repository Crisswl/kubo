/* ============================================================
   Kubo · cuentas y movimientos
   ============================================================ */
'use strict';

function summaryCardHTML(label, value, sub, tone, barPct, barTone, moneyCls = '') {
  const width = clamp(Number(barPct) || 0, 0, 100);
  return '<article class="summary-card">' +
    '<div class="sc-label">' + escapeHTML(label) + '</div>' +
    '<div class="sc-value ' + (tone || '') + ' ' + moneyCls + '">' + escapeHTML(value) + '</div>' +
    '<div class="sc-sub">' + escapeHTML(sub) + '</div>' +
    '<div class="sc-bar ' + (barTone || 'accent') + '"><span style="width:' + width.toFixed(1) + '%"></span></div>' +
    '</article>';
}

function chartPctRaw(series, value) {
  const base = series.opening;
  return Math.abs(base) > 0.005 ? ((value - base) / Math.abs(base)) * 100 : 0;
}
function chartPctText(value, forceSign = false) {
  if (privacyActive()) return '***%';
  if (Math.abs(value) < 0.05) return '0%';
  return (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value).toFixed(1) + '%';
}
function buildBalanceChartSVG(series, mode, title) {
  const W = 900, H = 232, left = 64, right = 16, top = 16, bottom = 28;
  const plotW = W - left - right, plotH = H - top - bottom;
  const isPct = mode === 'percent';
  const raw = series.points.map(p => isPct ? chartPctRaw(series, p.value) : p.value);
  let min = Math.min.apply(null, raw);
  let max = Math.max.apply(null, raw);
  if (!Number.isFinite(min) || !Number.isFinite(max)) { min = 0; max = 1; }
  if (Math.abs(max - min) < 0.0005) {
    const pad0 = Math.max(Math.abs(max) * 0.06, isPct ? 1 : 100);
    min -= pad0; max += pad0;
  }
  const span = max - min;
  min -= span * 0.08; max += span * 0.08;
  const n = series.points.length;
  const xOf = i => left + (n <= 1 ? plotW / 2 : (plotW * i) / (n - 1));
  const yOf = v => top + plotH - ((v - min) / (max - min)) * plotH;
  const coords = raw.map((v, i) => [xOf(i), yOf(v)]);
  let line = '';
  for (let i = 0; i < coords.length; i++) line += (i ? ' L' : 'M') + coords[i][0].toFixed(1) + ' ' + coords[i][1].toFixed(1);
  const baseY = (top + plotH).toFixed(1);
  const area = line + ' L' + coords[coords.length - 1][0].toFixed(1) + ' ' + baseY + ' L' + coords[0][0].toFixed(1) + ' ' + baseY + ' Z';
  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + escapeHTML(title) + '">' +
    '<defs><linearGradient id="kuboChartGrad" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" style="stop-color:var(--chart-tone);stop-opacity:.34"/>' +
    '<stop offset="100%" style="stop-color:var(--chart-tone);stop-opacity:0"/>' +
    '</linearGradient></defs>';
  for (let k = 0; k <= 4; k++) {
    const y = top + (plotH * k) / 4;
    const value = max - ((max - min) * k) / 4;
    const tick = isPct ? chartPctText(value) : formatCompact(value);
    svg += '<line class="chart-grid-line" x1="' + left + '" y1="' + y.toFixed(1) + '" x2="' + (W - right) + '" y2="' + y.toFixed(1) + '"/>' +
      '<text class="chart-axis" x="' + (left - 10) + '" y="' + y.toFixed(1) + '" text-anchor="end" dominant-baseline="middle">' + escapeHTML(tick) + '</text>';
  }
  const idxs = n <= 1 ? [0] : [0, Math.floor((n - 1) / 2), n - 1];
  const anchors = ['start', 'middle', 'end'];
  idxs.forEach((idx, j) => {
    const p = series.points[idx];
    if (!p) return;
    const anchor = n <= 1 ? 'middle' : anchors[j] || 'middle';
    const x = n <= 1 ? left + plotW / 2 : xOf(idx);
    svg += '<text class="chart-axis" x="' + x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '">' + escapeHTML(shortDate(p.date)) + '</text>';
  });
  svg += '<path class="chart-area" d="' + area + '"/>' +
    '<path class="chart-line" d="' + line + '"/>';
  series.points.forEach((p, i) => {
    const val = raw[i];
    const labelTxt = isPct ? chartPctText(val) : formatMoney(p.value);
    svg += '<circle class="chart-point" cx="' + coords[i][0].toFixed(1) + '" cy="' + coords[i][1].toFixed(1) + '" r="6"><title>' + escapeHTML(shortDate(p.date) + ' · ' + labelTxt) + '</title></circle>';
  });
  const lastIdx = n - 1;
  const last = coords[lastIdx];
  const lastRaw = raw[lastIdx];
  const lastTxt = isPct
    ? (privacyActive() ? '***%' : (lastRaw > 0 ? '+' : lastRaw < 0 ? '−' : '') + Math.abs(lastRaw).toFixed(2) + '%')
    : formatMoney(series.points[lastIdx].value);
  svg += '<circle class="chart-dot" cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="4.5"><title>' + escapeHTML(series.points[lastIdx].date + ' · ' + lastTxt) + '</title></circle>';
  svg += '</svg>';
  return svg;
}

function changeBadgeHTML(series, period) {
  const info = chartPeriodInfo(period);
  if (Math.abs(series.delta) <= 0.004) {
    return '<span class="detail-change flat">Sin cambios</span><span class="detail-period">· ' + escapeHTML(info.title) + '</span>';
  }
  if (privacyActive()) {
    const pctHidden = series.pct === null ? ' (—)' : ' (***%)';
    return '<span class="detail-change flat">' + escapeHTML(formatMoney(series.delta) + pctHidden) + '</span>' +
      '<span class="detail-period">· ' + escapeHTML(info.title) + '</span>';
  }
  const up = series.delta > 0.004;
  const money = (up ? '+' : '') + formatMoney(series.delta);
  const pctTxt = series.pct === null ? ' (—)' : ' (' + (series.pct > 0 ? '+' : series.pct < 0 ? '−' : '') + Math.abs(series.pct).toFixed(2) + '%)';
  return '<span class="detail-change ' + (up ? 'up' : 'down') + '">' + (up ? '▲' : '▼') + ' ' + escapeHTML(money + pctTxt) + '</span>' +
    '<span class="detail-period">· ' + escapeHTML(info.title) + '</span>';
}

function renderAccounts(el) {
  if (ui.selectedAccount !== 'all' && !accountById(ui.selectedAccount)) ui.selectedAccount = 'all';
  if (!state.accounts.length) {
    el.innerHTML = '<div class="detail-panel detail-empty">' + emptyStateHTML('wallet', 'Aún no hay cuentas', 'Agrega tu primera cuenta para empezar a registrar movimientos. Después podrás añadir más cuando quieras.', '<button type="button" class="btn primary" data-action="new-account">' + icon('plus', 'sm') + ' Agregar cuenta</button>') + '</div>';
    return;
  }
  const selectedId = ui.selectedAccount;
  const isAll = selectedId === 'all';
  const acc = isAll ? null : accountById(selectedId);
  const info = acc ? accountTypeInfo(acc.type) : { label: 'Todas las cuentas', icon: 'wallet' };
  const colorKey = acc ? accountColorKey(acc) : 'azul';
  const styleVars = acc
    ? '--acc:var(--acc-' + colorKey + ');--acc-soft:var(--acc-' + colorKey + '-soft)'
    : '--acc:var(--accent);--acc-soft:var(--accent-soft)';
  const period = CHART_PERIODS[ui.chartPeriod] ? ui.chartPeriod : '1M';
  const pInfo = chartPeriodInfo(period);
  const series = accountBalanceSeries(selectedId, period);
  const flow = periodFlow(selectedId, period);
  const today = todayFlow(selectedId);
  const balance = isAll ? totalNetWorth() : accountBalance(selectedId);
  const mode = ui.chartMode === 'percent' ? 'percent' : 'money';
  const tab = ui.detailTab === 'movimientos' ? 'movimientos' : 'resumen';
  const titleText = isAll ? 'Todas las cuentas' : acc.name;
  const bankHost = acc ? bankUrlHost(acc) : '';
  const subText = (isAll ? state.accounts.length + (state.accounts.length === 1 ? ' cuenta' : ' cuentas') : info.label) + ' · ' + getCurrency().code + (bankHost ? ' · ' + bankHost : '');
  const chartAria = 'Evolución del saldo de ' + titleText + ' · ' + pInfo.title.toLowerCase() + ' · ' + (mode === 'percent' ? 'variación porcentual' : 'saldo') + ' · actual ' + formatMoney(balance);
  const chartCls = series.delta > 0.004 ? 'up' : series.delta < -0.004 ? 'down' : 'flat';
  let html = '<div class="detail-panel" style="' + styleVars + '">';
  html += '<section class="detail-hero">' +
    '<div class="detail-top">' +
      '<div class="detail-id"><div class="type-icon account-logo">' + accountLogoHTML(acc, 'lg', info.icon) + '</div>' +
        '<div class="detail-title"><h2>' + escapeHTML(titleText) + '</h2><p>' + escapeHTML(subText) + '</p></div>' +
      '</div>' +
      '<div class="detail-actions">' +
        (isAll ? '<button type="button" class="detail-add-btn" data-action="new-account" title="Agregar cuenta" aria-label="Agregar cuenta">' + icon('plus', 'sm') + '<span>Agregar cuenta</span></button>' : '') +
        (acc ? '<button class="icon-action" data-action="edit-account" data-id="' + escapeHTML(acc.id) + '" title="Editar cuenta" aria-label="Editar ' + escapeHTML(acc.name) + '">' + icon('edit', 'sm') + '</button>' +
               '<button class="icon-action danger" data-action="delete-account" data-id="' + escapeHTML(acc.id) + '" title="Eliminar cuenta" aria-label="Eliminar ' + escapeHTML(acc.name) + '">' + icon('trash', 'sm') + '</button>' : '') +
      '</div>' +
    '</div>' +
    '<div class="detail-balance-row"><div class="detail-balance money' + (balance < 0 ? ' negative' : '') + '">' + escapeHTML(formatMoney(balance)) + '</div>' + changeBadgeHTML(series, period) + '</div>';
  if (acc && acc.type === 'credito') {
    const limit = creditLimitOf(acc);
    const available = creditAvailable(acc);
    const used = Math.max(0, -balance);
    const usedPct = limit > 0 ? clamp((used / limit) * 100, 0, 100) : 0;
    const cutDay = creditStatementDay(acc);
    const payDay = creditPaymentDay(acc);
    html += '<div class="credit-block detail-credit">' +
      '<div class="credit-line"><span>Crédito disponible</span><strong class="money' + (available < 0 ? ' negative' : '') + '">' + escapeHTML(formatMoney(available)) + '</strong></div>' +
      '<div class="progress credit-progress' + (used >= limit ? ' over' : '') + '"><span style="width:' + usedPct.toFixed(1) + '%"></span></div>' +
      '<div class="credit-foot"><span>Límite <span class="credit-val money">' + escapeHTML(formatMoney(limit)) + '</span></span><span>Usado <span class="credit-val money">' + escapeHTML(formatMoney(used)) + '</span></span></div>';
    if (cutDay || payDay) {
      const next = creditNextDates(acc);
      html += '<div class="credit-dates">';
      if (cutDay && next.cut) html += '<span>Corte <strong>día ' + cutDay + '</strong> · próximo ' + escapeHTML(shortDate(ymd(next.cut))) + '</span>';
      if (payDay && next.pay) html += '<span>Pago <strong>día ' + payDay + '</strong> · próximo ' + escapeHTML(shortDate(ymd(next.pay))) + '</span>';
      html += '</div>';
    }
    html += '</div>';
  }
  html += '<div class="detail-chart ' + chartCls + '" data-mode="' + mode + '">' + buildBalanceChartSVG(series, mode, chartAria) + '</div></section>';

  html += '<div class="period-bar">' +
    '<div class="period-seg" role="group" aria-label="Periodo de la gráfica">' +
      Object.keys(CHART_PERIODS).map(k => '<button type="button" data-action="chart-period" data-period="' + k + '" class="' + (k === period ? 'active' : '') + '" aria-pressed="' + (k === period ? 'true' : 'false') + '">' + escapeHTML(CHART_PERIODS[k].label) + '</button>').join('') +
    '</div>' +
    '<div class="mode-seg" role="group" aria-label="Modo de la gráfica">' +
      '<button type="button" data-action="chart-mode" data-mode="money" class="' + (mode === 'money' ? 'active' : '') + '" aria-pressed="' + (mode === 'money' ? 'true' : 'false') + '">' + escapeHTML(getCurrency().symbol) + '</button>' +
      '<button type="button" data-action="chart-mode" data-mode="percent" class="' + (mode === 'percent' ? 'active' : '') + '" aria-pressed="' + (mode === 'percent' ? 'true' : 'false') + '">%</button>' +
    '</div>' +
  '</div>';

  html += '<div class="detail-tabs" role="tablist" aria-label="Detalle de la cuenta">' +
    '<button type="button" role="tab" aria-selected="' + (tab === 'resumen' ? 'true' : 'false') + '" class="' + (tab === 'resumen' ? 'active' : '') + '" data-action="detail-tab" data-tab="resumen">Resumen</button>' +
    '<button type="button" role="tab" aria-selected="' + (tab === 'movimientos' ? 'true' : 'false') + '" class="' + (tab === 'movimientos' ? 'active' : '') + '" data-action="detail-tab" data-tab="movimientos">Movimientos</button>' +
  '</div>';

  const txs = periodTransactions(selectedId, period);
  if (tab === 'resumen') {
    const totalFlow = flow.income + flow.expense;
    const incBar = totalFlow > 0 ? (flow.income / totalFlow) * 100 : 0;
    const expBar = totalFlow > 0 ? (flow.expense / totalFlow) * 100 : 0;
    const savingsRate = flow.income > 0 ? (flow.net / flow.income) * 100 : null;
    const todayText = today.count ? today.count + (today.count === 1 ? ' movimiento hoy' : ' movimientos hoy') : 'Sin movimientos hoy';
    const savingsSub = savingsRate === null ? 'Sin ingresos en el periodo' : 'Tasa de ahorro ' + (privacyActive() ? '***' : Math.round(savingsRate)) + '%';
    html += '<div class="summary-cards">' +
      summaryCardHTML('Saldo actual', formatMoney(balance), isAll ? state.accounts.length + (state.accounts.length === 1 ? ' cuenta' : ' cuentas') : info.label, balance < 0 ? 'negative' : '', 100, 'accent', 'money') +
      summaryCardHTML('Ingresos', formatMoney(flow.income), pInfo.inline, '', incBar, 'positive', 'money') +
      summaryCardHTML('Gastos', formatMoney(flow.expense), pInfo.inline, flow.expense > 0 ? 'negative' : '', expBar, 'negative', 'money') +
      summaryCardHTML('Ahorro neto', formatMoney(flow.net), savingsSub, flow.net > 0 ? 'positive' : flow.net < 0 ? 'negative' : '', Math.min(100, Math.abs(savingsRate === null ? 0 : savingsRate)), flow.net < 0 ? 'negative' : 'positive', 'money') +
      summaryCardHTML('Hoy', formatMoney(today.net), todayText, today.net > 0 ? 'positive' : today.net < 0 ? 'negative' : '', today.count ? Math.min(100, today.count * 25) : 0, today.net < 0 ? 'negative' : 'positive', 'money') +
      '</div>';
    const recent = txs.slice(0, 6);
    html += '<div class="detail-list-head"><h3>Movimientos recientes</h3><span>' + escapeHTML(pInfo.title) + ' · ' + txs.length + (txs.length === 1 ? ' movimiento' : ' movimientos') + '</span></div>';
    html += recent.length
      ? '<div class="card tx-list detail-tx-list">' + recent.map(t => txRowHTML(t)).join('') + '</div>'
      : emptyStateHTML('list', 'Sin movimientos', 'No hay movimientos en ' + titleText + ' durante ' + pInfo.title.toLowerCase() + '.');
  } else {
    html += '<div class="detail-list-head"><h3>Movimientos</h3><span>' + escapeHTML(pInfo.title) + ' · ' + txs.length + (txs.length === 1 ? ' movimiento' : ' movimientos') + '</span></div>';
    html += txs.length
      ? '<div class="card tx-list detail-tx-list">' + txs.map(t => txRowHTML(t)).join('') + '</div>'
      : emptyStateHTML('list', 'Sin movimientos', 'No hay movimientos en ' + titleText + ' durante ' + pInfo.title.toLowerCase() + '.');
  }
  html += '</div>';
  el.innerHTML = html;
}

function selectAccount(id) {
  const next = (id === 'all' || !id) ? 'all' : id;
  if (next !== 'all' && !accountById(next)) return;
  ui.selectedAccount = next;
  ui.detailTab = 'resumen';
  ui.view = 'accounts';
  ui.search = '';
  ui.accountFilter = 'all';
  ui.selectedDay = null;
  renderAll();
  const scroller = $('#mainScroll') || $('#main');
  if (scroller) scroller.scrollTop = 0;
  document.title = 'Kubo — ' + VIEW_META.accounts.title;
}

function toggleAccountGroup(key) {
  if (!key) return;
  ui.collapsedGroups[key] = !ui.collapsedGroups[key];
  renderShell();
}

function accountDependencies(id) {
  const tx = state.transactions.some(t => t.accountId === id || t.toAccountId === id);
  const rec = state.recurrings.some(r => r.accountId === id);
  return { tx, rec, any: tx || rec };
}

async function deleteAccount(id) {
  const acc = accountById(id);
  if (!acc) return;
  const deps = accountDependencies(id);
  if (deps.any) {
    showToast('No se puede eliminar «' + acc.name + '»: tiene movimientos o pagos asociados.', 'error');
    return;
  }
  const ok = await confirmDialog({
    title: 'Eliminar cuenta',
    message: '¿Eliminar «' + acc.name + '»? Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar'
  });
  if (!ok) return;
  state.accounts = state.accounts.filter(a => a.id !== id);
  if (ui.selectedAccount === id) ui.selectedAccount = 'all';
  saveState();
  renderAll();
  showToast('Cuenta eliminada');
}

function accountColorButtons(selected) {
  return Object.keys(ACCOUNT_COLORS).map(key =>
    '<button type="button" class="acc-color-opt' + (key === selected ? ' active' : '') + '" data-acc-color="' + key + '" style="--sw:var(--acc-' + key + ')" aria-pressed="' + (key === selected ? 'true' : 'false') + '" title="' + escapeHTML(ACCOUNT_COLORS[key]) + '">' +
    '<span class="swatch"></span>' + escapeHTML(ACCOUNT_COLORS[key]) + '</button>').join('');
}

function openAccountDialog(accountId = '') {
  const existing = accountId ? accountById(accountId) : null;
  const isEdit = !!existing;
  const type0 = existing ? existing.type : 'efectivo';
  const color0 = existing ? accountColorKey(existing) : (ACCOUNT_DEFAULT_COLORS[type0] || 'grafito');
  const initial0 = existing ? existing.initial : 0;
  const limit0 = existing && existing.limit ? existing.limit : '';
  const cut0 = existing ? creditStatementDay(existing) : 0;
  const pay0 = existing ? creditPaymentDay(existing) : 0;
  const creditAttr = type0 === 'credito' ? '' : ' disabled';
  const logo0 = existing && validAccountLogo(existing.logo) ? existing.logo : '';
  const logoSource0 = logo0 ? (existing.logoSource === 'site' ? 'site' : 'upload') : '';
  const bankUrl0 = existing ? (existing.bankUrl || '') : '';
  const brand0 = accountSupportsBrand(type0);
  const brandAttr = brand0 ? '' : ' disabled';
  openModal({
    title: isEdit ? 'Editar cuenta' : 'Agregar cuenta',
    subtitle: isEdit ? 'Cambia el nombre, tipo, color, saldo inicial, límite, fechas de la tarjeta o su personalización.' : 'Personaliza tu cuenta o tarjeta con nombre, color y saldo. Si es de crédito, define su límite y fechas de corte y pago.',
    submitLabel: isEdit ? 'Guardar cambios' : 'Agregar cuenta',
    body: '<div class="form-grid">' +
      '<div class="field span-2"><label for="accName">Nombre</label><input class="input" id="accName" name="name" maxlength="60" placeholder="Ej. Cuenta principal" value="' + escapeHTML(existing ? existing.name : '') + '" required></div>' +
      '<div class="field"><label for="accType">Tipo</label><select class="select" id="accType" name="type">' +
      Object.keys(ACCOUNT_TYPES).map(k => '<option value="' + k + '"' + (k === type0 ? ' selected' : '') + '>' + escapeHTML(ACCOUNT_TYPES[k].label) + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label for="accInitial" id="accInitialLabel">' + (type0 === 'credito' ? 'Deuda inicial' : 'Saldo inicial') + '</label><div class="amount-input"><span class="currency-tag">' + escapeHTML(getCurrency().symbol) + '</span><input class="input" id="accInitial" name="initial" type="number" step="0.01" value="' + escapeHTML(initial0) + '" required></div><span class="hint">Puede ser negativo.</span></div>' +
      '<div class="field span-2"><label id="accColorLabel">Color</label><div class="acc-color-grid" id="accColorGrid" role="group" aria-labelledby="accColorLabel">' + accountColorButtons(color0) + '</div><input type="hidden" id="accColor" name="color" value="' + escapeHTML(color0) + '"><span class="hint">Elige un color para distinguir la cuenta o tarjeta.</span></div>' +
      '<div class="field span-2" id="accLimitWrap"' + (type0 === 'credito' ? '' : ' hidden') + '><label for="accLimit">Límite de crédito</label><div class="amount-input"><span class="currency-tag">' + escapeHTML(getCurrency().symbol) + '</span><input class="input" id="accLimit" name="limit" type="number" min="0.01" step="0.01" placeholder="0.00" value="' + escapeHTML(limit0) + '"' + (type0 === 'credito' ? ' required' : '') + '></div><span class="hint">El crédito disponible es el límite menos la deuda. Los gastos lo reducen; los ingresos y pagos lo aumentan.</span></div>' +
      '<div class="field span-2" id="accCreditDatesWrap"' + (type0 === 'credito' ? '' : ' hidden') + '><div class="form-grid">' +
        '<div class="field"><label for="accStatementDay">Fecha de corte (opcional)</label><input class="input" id="accStatementDay" name="statementDay" type="number" min="1" max="31" step="1" placeholder="Ej. 20" value="' + escapeHTML(cut0 || '') + '"' + creditAttr + '></div>' +
        '<div class="field"><label for="accPaymentDay">Fecha de pago (opcional)</label><input class="input" id="accPaymentDay" name="paymentDay" type="number" min="1" max="31" step="1" placeholder="Ej. 5" value="' + escapeHTML(pay0 || '') + '"' + creditAttr + '></div>' +
      '</div><span class="hint">Día del mes (1–31). Se muestran cada mes en el calendario de Pagos programados; si el mes es más corto, se usa su último día.</span></div>' +
      '<div class="field span-2" id="accBrandWrap"' + (brand0 ? '' : ' hidden') + '>' +
        '<label id="accBrandLabel">Imagen o icono del banco (opcional)</label>' +
        '<div class="acc-url-row">' +
          '<input class="input" id="accBankUrl" name="bankUrl" type="url" maxlength="200" inputmode="url" placeholder="https://www.bbva.mx" value="' + escapeHTML(bankUrl0) + '"' + brandAttr + ' aria-label="URL del banco">' +
          '<button type="button" class="btn small" id="accIconFetch"' + brandAttr + '>' + icon('search', 'sm') + ' Obtener icono</button>' +
        '</div>' +
        '<span class="hint">Escribe la URL del banco y pulsa «Obtener icono» (o guarda la cuenta) para descargar el icono de esa web. Es la única función que se conecta a internet y solo lo hace con el sitio que indiques. Sin conexión o si el sitio no tiene icono, se muestra un monograma con sus iniciales.</span>' +
        '<div class="acc-brand-row">' +
          '<div class="acc-brand-preview" id="accBrandPreview" aria-hidden="true">' + accountLogoHTML({ type: type0, logo: logo0, bankUrl: bankUrl0 }, 'lg', accountTypeInfo(type0).icon) + '</div>' +
          '<div class="acc-brand-actions">' +
            '<div class="acc-brand-btns"><button type="button" class="btn small" id="accImagePick"' + brandAttr + '>' + icon('image', 'sm') + ' <span id="accImagePickLabel">' + (logo0 && logoSource0 === 'upload' ? 'Cambiar imagen' : 'Elegir imagen') + '</span></button>' +
            '<button type="button" class="btn small" id="accImageRemove"' + (logo0 ? '' : ' hidden') + brandAttr + '>Quitar</button></div>' +
            '<span class="hint">O sube una imagen propia (JPG, PNG, WebP o GIF, máx. 15 MB); se recorta en cuadrado y tiene prioridad sobre el icono del sitio.</span>' +
          '</div>' +
        '</div>' +
        '<input type="file" id="accImageInput" accept="image/png,image/jpeg,image/webp,image/gif" hidden' + brandAttr + '>' +
        '<input type="hidden" id="accImageData" name="image" value="' + escapeHTML(logo0) + '"' + brandAttr + '>' +
        '<input type="hidden" id="accImageSource" name="imageSource" value="' + escapeHTML(logoSource0) + '"' + brandAttr + '>' +
        '<span class="hint" id="accImageStatus" role="status"></span>' +
      '</div>' +
      '</div>',
    onSubmit: async fd => {
      const name = String(fd.get('name') || '').trim();
      const type = String(fd.get('type') || 'efectivo');
      const initial = toNum(fd.get('initial'));
      const colorKey = String(fd.get('color') || '');
      const color = ACCOUNT_COLORS[colorKey] ? colorKey : (ACCOUNT_DEFAULT_COLORS[type] || 'grafito');
      if (name.length < 1) return 'Escribe un nombre para la cuenta.';
      if (name.length > 60) return 'El nombre es demasiado largo.';
      if (!ACCOUNT_TYPES[type]) return 'Selecciona un tipo de cuenta válido.';
      if (!Number.isFinite(initial)) return 'Escribe un saldo inicial válido.';
      let limit = 0;
      let statementDay = 0;
      let paymentDay = 0;
      if (type === 'credito') {
        const parsedLimit = toNum(String(fd.get('limit') || '').trim());
        if (!(parsedLimit > 0) || !Number.isFinite(parsedLimit)) return 'Escribe un límite de crédito mayor que cero.';
        limit = Math.round(parsedLimit * 100) / 100;
        const rawCut = String(fd.get('statementDay') || '').trim();
        const rawPay = String(fd.get('paymentDay') || '').trim();
        if (rawCut) {
          const cut = Number(rawCut);
          if (!Number.isInteger(cut) || cut < 1 || cut > 31) return 'La fecha de corte debe ser un día entre 1 y 31.';
          statementDay = cut;
        }
        if (rawPay) {
          const pay = Number(rawPay);
          if (!Number.isInteger(pay) || pay < 1 || pay > 31) return 'La fecha de pago debe ser un día entre 1 y 31.';
          paymentDay = pay;
        }
      }
      let logo = '';
      let logoSource = '';
      let bankUrl = '';
      if (accountSupportsBrand(type)) {
        const rawLogo = String(fd.get('image') || '');
        if (validAccountLogo(rawLogo)) {
          logo = rawLogo;
          logoSource = String(fd.get('imageSource') || '') === 'site' ? 'site' : 'upload';
        }
        const rawBankUrl = String(fd.get('bankUrl') || '').trim();
        if (rawBankUrl) {
          const normalizedUrl = normalizeBankUrl(rawBankUrl);
          if (!normalizedUrl) return 'Escribe una URL de banco válida (por ejemplo, https://www.bbva.mx).';
          bankUrl = normalizedUrl;
        }
        if (bankUrl) {
          const customLogo = logoSource === 'upload' && !!logo;
          const needsSiteIcon = !customLogo && (!logo || iconFetchedUrl !== bankUrl);
          if (needsSiteIcon) {
            const got = await fetchSiteIconFor(bankUrl, false);
            if (got && imageData && validAccountLogo(imageData.value)) {
              logo = imageData.value;
              logoSource = 'site';
            } else if (logoSource === 'site' && iconFetchedUrl !== bankUrl) {
              logo = '';
              logoSource = '';
            }
          }
        }
      }
      const roundedInitial = Math.round(initial * 100) / 100;
      if (existing) {
        existing.name = name;
        existing.type = type;
        existing.initial = roundedInitial;
        existing.color = color;
        existing.limit = limit;
        existing.statementDay = statementDay;
        existing.paymentDay = paymentDay;
        existing.logo = logo;
        existing.logoSource = logoSource;
        existing.bankUrl = bankUrl;
        saveState();
        renderAll();
        showToast('Cuenta actualizada');
      } else {
        const created = { id: uid('acc'), name, type, initial: roundedInitial, color, limit, statementDay, paymentDay, logo, logoSource, bankUrl };
        state.accounts.push(created);
        ui.selectedAccount = created.id;
        ui.view = 'accounts';
        saveState();
        renderAll();
        showToast('Cuenta agregada');
      }
      return true;
    }
  });
  const typeSel = $('#accType');
  const colorInput = $('#accColor');
  const grid = $('#accColorGrid');
  const limitWrap = $('#accLimitWrap');
  const limitInput = $('#accLimit');
  const datesWrap = $('#accCreditDatesWrap');
  const statementInput = $('#accStatementDay');
  const paymentInput = $('#accPaymentDay');
  const brandWrap = $('#accBrandWrap');
  const brandPreview = $('#accBrandPreview');
  const bankUrlInput = $('#accBankUrl');
  const imageInput = $('#accImageInput');
  const imageData = $('#accImageData');
  const imageSource = $('#accImageSource');
  const imagePick = $('#accImagePick');
  const imagePickLabel = $('#accImagePickLabel');
  const imageRemove = $('#accImageRemove');
  const imageStatus = $('#accImageStatus');
  const fetchBtn = $('#accIconFetch');
  const initialLabel = $('#accInitialLabel');
  let iconFetchedUrl = logoSource0 === 'site' ? normalizeBankUrl(bankUrl0) : '';
  let iconFetchPromise = null;
  let iconFetchPromiseUrl = '';
  let iconFetchSeq = 0;
  let iconFetching = false;
  const setStatus = msg => { if (imageStatus) imageStatus.textContent = msg; };
  const refreshBrandPreview = () => {
    if (!brandPreview) return;
    const draft = { type: typeSel ? typeSel.value : type0, logo: imageData ? imageData.value : '', bankUrl: bankUrlInput ? bankUrlInput.value : '' };
    brandPreview.innerHTML = accountLogoHTML(draft, 'lg', accountTypeInfo(draft.type).icon);
  };
  const refreshImageControls = () => {
    const has = !!(imageData && validAccountLogo(imageData.value));
    const fromSite = !!imageSource && imageSource.value === 'site' && has;
    if (imagePickLabel) imagePickLabel.textContent = has ? (fromSite ? 'Cambiar por imagen propia' : 'Cambiar imagen') : 'Elegir imagen';
    if (imageRemove) imageRemove.hidden = !has;
    refreshBrandPreview();
  };
  const fetchSiteIconFor = (rawUrl, manual) => {
    const targetUrl = normalizeBankUrl(rawUrl);
    if (!targetUrl) {
      if (manual) setStatus('Escribe primero una URL de banco válida.');
      return Promise.resolve(false);
    }
    const currentLogo = imageData ? imageData.value : '';
    const currentSource = imageSource ? imageSource.value : '';
    if (!manual && currentSource === 'upload' && validAccountLogo(currentLogo)) return Promise.resolve(false);
    if (!manual && currentSource === 'site' && iconFetchedUrl === targetUrl && validAccountLogo(currentLogo)) return Promise.resolve(false);
    if (iconFetchPromise && iconFetchPromiseUrl === targetUrl) return iconFetchPromise;
    const seq = ++iconFetchSeq;
    const host = bankUrlHost(targetUrl) || targetUrl;
    iconFetching = true;
    setStatus('Buscando icono en ' + host + '…');
    if (fetchBtn) fetchBtn.disabled = true;
    const p = (async () => {
      try {
        const data = await requestSiteIcon(targetUrl);
        if (seq !== iconFetchSeq) return false;
        if (!validAccountLogo(data)) throw new Error('El sitio no devolvió un icono válido.');
        if (imageData) imageData.value = data;
        if (imageSource) imageSource.value = 'site';
        iconFetchedUrl = targetUrl;
        setStatus('Icono obtenido de ' + host + '.');
        refreshImageControls();
        return true;
      } catch (err) {
        if (seq !== iconFetchSeq) return false;
        const message = err && err.message ? err.message : 'No se pudo obtener el icono del sitio.';
        const keepsCustom = currentSource === 'upload' && validAccountLogo(currentLogo);
        setStatus(message + (keepsCustom ? ' Se conservará la imagen actual.' : ' Se usará el monograma con las iniciales.'));
        return false;
      } finally {
        if (seq === iconFetchSeq) {
          iconFetching = false;
          if (fetchBtn) fetchBtn.disabled = !(typeSel ? accountSupportsBrand(typeSel.value) : true);
        }
      }
    })();
    iconFetchPromise = p;
    iconFetchPromiseUrl = targetUrl;
    p.then(() => { if (iconFetchPromise === p) { iconFetchPromise = null; iconFetchPromiseUrl = ''; } });
    return p;
  };
  if (imagePick && imageInput) imagePick.addEventListener('click', () => imageInput.click());
  if (imageInput) imageInput.addEventListener('change', async () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) return;
    setStatus('Procesando imagen…');
    try {
      const data = await fileToAccountLogo(file);
      iconFetchSeq++;
      iconFetching = false;
      iconFetchPromise = null;
      iconFetchPromiseUrl = '';
      if (imageData) imageData.value = data;
      if (imageSource) imageSource.value = 'upload';
      iconFetchedUrl = '';
      setStatus('Imagen lista.');
      if (fetchBtn) fetchBtn.disabled = false;
      refreshImageControls();
    } catch (err) {
      setStatus(err && err.message ? err.message : 'No se pudo cargar la imagen.');
    }
    imageInput.value = '';
  });
  if (imageRemove) imageRemove.addEventListener('click', () => {
    iconFetchSeq++;
    iconFetching = false;
    iconFetchPromise = null;
    iconFetchPromiseUrl = '';
    if (imageData) imageData.value = '';
    if (imageSource) imageSource.value = '';
    iconFetchedUrl = '';
    setStatus('Imagen quitada.');
    if (fetchBtn) fetchBtn.disabled = !(typeSel ? accountSupportsBrand(typeSel.value) : true);
    refreshImageControls();
  });
  if (imageData) imageData.addEventListener('input', refreshImageControls);
  if (bankUrlInput) {
    bankUrlInput.addEventListener('input', refreshBrandPreview);
    bankUrlInput.addEventListener('change', () => {
      refreshBrandPreview();
      const norm = normalizeBankUrl(bankUrlInput.value);
      const currentLogo = imageData ? imageData.value : '';
      const currentSource = imageSource ? imageSource.value : '';
      if (currentSource === 'upload' && validAccountLogo(currentLogo)) return;
      if (!norm) {
        if (currentSource === 'site') {
          iconFetchSeq++;
          iconFetching = false;
          iconFetchPromise = null;
          iconFetchPromiseUrl = '';
          if (imageData) imageData.value = '';
          if (imageSource) imageSource.value = '';
          iconFetchedUrl = '';
          setStatus('Escribe una URL para buscar el icono del banco.');
          if (fetchBtn) fetchBtn.disabled = !(typeSel ? accountSupportsBrand(typeSel.value) : true);
          refreshImageControls();
        }
        return;
      }
      if (currentSource === 'site' && iconFetchedUrl === norm && validAccountLogo(currentLogo)) return;
      if (currentSource === 'site' && iconFetchedUrl !== norm) {
        iconFetchSeq++;
        iconFetching = false;
        iconFetchPromise = null;
        iconFetchPromiseUrl = '';
        if (imageData) imageData.value = '';
        if (imageSource) imageSource.value = '';
        iconFetchedUrl = '';
        refreshImageControls();
      }
      fetchSiteIconFor(norm, false);
    });
  }
  if (fetchBtn) fetchBtn.addEventListener('click', () => { fetchSiteIconFor(bankUrlInput ? bankUrlInput.value : '', true); });
  let colorTouched = !!(existing && existing.color);
  const selectColor = key => {
    if (!ACCOUNT_COLORS[key] || !colorInput) return;
    colorInput.value = key;
    if (!grid) return;
    $$('.acc-color-opt', grid).forEach(btn => {
      const on = btn.getAttribute('data-acc-color') === key;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
  if (grid) {
    grid.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-acc-color]');
      if (!btn) return;
      colorTouched = true;
      selectColor(btn.getAttribute('data-acc-color'));
    });
  }
  const syncType = () => {
    const type = typeSel ? typeSel.value : 'efectivo';
    const isCredit = type === 'credito';
    if (limitWrap) limitWrap.hidden = !isCredit;
    if (limitInput) {
      if (isCredit && !limitInput.value) limitInput.value = String(DEFAULT_CREDIT_LIMIT);
      limitInput.required = isCredit;
    }
    if (datesWrap) datesWrap.hidden = !isCredit;
    if (statementInput) statementInput.disabled = !isCredit;
    if (paymentInput) paymentInput.disabled = !isCredit;
    const supportsBrand = accountSupportsBrand(type);
    if (!supportsBrand && iconFetching) {
      iconFetchSeq++;
      iconFetching = false;
      iconFetchPromise = null;
      iconFetchPromiseUrl = '';
    }
    if (brandWrap) brandWrap.hidden = !supportsBrand;
    if (bankUrlInput) bankUrlInput.disabled = !supportsBrand;
    if (imageInput) imageInput.disabled = !supportsBrand;
    if (imageData) imageData.disabled = !supportsBrand;
    if (imageSource) imageSource.disabled = !supportsBrand;
    if (imagePick) imagePick.disabled = !supportsBrand;
    if (imageRemove) imageRemove.disabled = !supportsBrand;
    if (fetchBtn) fetchBtn.disabled = !supportsBrand || iconFetching;
    refreshBrandPreview();
    if (initialLabel) initialLabel.textContent = isCredit ? 'Deuda inicial' : 'Saldo inicial';
    if (!colorTouched) selectColor(ACCOUNT_DEFAULT_COLORS[type] || 'grafito');
  };
  if (typeSel) typeSel.addEventListener('change', syncType);
  syncType();
}

/* ---------- contactos ---------- */
function contactsListHTML() {
  if (!state.contacts.length) {
    return emptyStateHTML('users', 'Sin contactos', 'Agrega personas o comercios para indicar a quién transfieres o en qué se fue un gasto.');
  }
  return '<div class="contact-list">' + state.contacts.map(c =>
    '<div class="contact-row" data-contact-id="' + escapeHTML(c.id) + '">' +
      '<span class="contact-avatar" aria-hidden="true">' + escapeHTML(contactInitials(c.name)) + '</span>' +
      '<span class="contact-main"><strong>' + escapeHTML(c.name) + '</strong>' + (c.note ? '<small>' + escapeHTML(c.note) + '</small>' : '') + '</span>' +
      '<span class="contact-actions">' +
        '<button type="button" class="icon-action" data-action="edit-contact" data-id="' + escapeHTML(c.id) + '" title="Editar contacto" aria-label="Editar ' + escapeHTML(c.name) + '">' + icon('edit', 'sm') + '</button>' +
        '<button type="button" class="icon-action danger" data-action="delete-contact" data-id="' + escapeHTML(c.id) + '" title="Eliminar contacto" aria-label="Eliminar ' + escapeHTML(c.name) + '">' + icon('trash', 'sm') + '</button>' +
      '</span>' +
    '</div>').join('') + '</div>';
}

function openContactsDialog() {
  openModal({
    title: 'Contactos',
    subtitle: 'Personas y comercios para identificar transferencias y gastos.',
    submitLabel: 'Listo',
    hideCancel: true,
    autoFocus: false,
    wide: true,
    body: '<div class="contacts-toolbar"><span class="form-note" style="margin:0">' + state.contacts.length + (state.contacts.length === 1 ? ' contacto guardado' : ' contactos guardados') + '</span>' +
      '<button type="button" class="btn small primary" data-action="new-contact">' + icon('plus', 'sm') + ' Nuevo contacto</button></div>' +
      contactsListHTML(),
    onSubmit: () => true
  });
  setTimeout(() => {
    const b = document.querySelector('#modalRoot [data-action="new-contact"]');
    if (b) { try { b.focus({ preventScroll: true }); } catch (_) {} }
  }, 40);
}

function openContactDialog(contactId = '') {
  const existing = contactId ? contactById(contactId) : null;
  const isEdit = !!existing;
  openModal({
    title: isEdit ? 'Editar contacto' : 'Nuevo contacto',
    subtitle: isEdit ? 'Actualiza el nombre o el detalle del contacto.' : 'Agrega una persona o comercio para usarlo en transferencias y gastos.',
    submitLabel: isEdit ? 'Guardar cambios' : 'Agregar contacto',
    body: '<div class="form-grid">' +
      '<div class="field span-2"><label for="contactName">Nombre</label><input class="input" id="contactName" name="name" maxlength="60" placeholder="Ej. Juan Pérez u Oxxo" value="' + escapeHTML(existing ? existing.name : '') + '" required></div>' +
      '<div class="field span-2"><label for="contactNote">Detalle (opcional)</label><input class="input" id="contactNote" name="note" maxlength="120" placeholder="Ej. Compañero de trabajo, supermercado, banco" value="' + escapeHTML(existing ? existing.note : '') + '"></div>' +
      '</div><p class="form-note">Los contactos se guardan cifrados junto con tus finanzas y nunca salen de este equipo.</p>',
    onCancel: () => { setTimeout(openContactsDialog, 60); },
    onSubmit: fd => {
      const name = String(fd.get('name') || '').trim();
      const note = String(fd.get('note') || '').trim().slice(0, 120);
      if (name.length < 1) return 'Escribe un nombre para el contacto.';
      if (name.length > 60) return 'El nombre es demasiado largo.';
      const duplicate = state.contacts.find(c => c.id !== (existing ? existing.id : '') && normalizeText(c.name) === normalizeText(name));
      if (duplicate) return 'Ya existe un contacto con ese nombre.';
      if (existing) {
        existing.name = name;
        existing.note = note;
        saveState();
        renderAll();
        showToast('Contacto actualizado');
      } else {
        state.contacts.push({ id: uid('con'), name, note });
        saveState();
        renderAll();
        showToast('Contacto agregado');
      }
      setTimeout(openContactsDialog, 80);
      return true;
    }
  });
}

async function deleteContact(id) {
  const c = contactById(id);
  if (!c) return;
  const ok = await confirmDialog({
    title: 'Eliminar contacto',
    message: '¿Eliminar «' + c.name + '»? Los movimientos que lo usan se conservarán sin contacto.',
    confirmLabel: 'Eliminar'
  });
  if (!ok) { setTimeout(openContactsDialog, 60); return; }
  state.contacts = state.contacts.filter(x => x.id !== id);
  saveState();
  renderAll();
  showToast('Contacto eliminado');
  setTimeout(openContactsDialog, 60);
}

/* ---------- movimientos ---------- */
function renderMovements(el) {
  el.innerHTML = '<div class="toolbar">' +
    '<div class="search-box">' + icon('search') + '<input class="input" id="txSearch" type="search" placeholder="Buscar por nota o categoría" maxlength="80" value="' + escapeHTML(ui.search) + '" aria-label="Buscar movimientos"></div>' +
    '<select class="select filter-select" id="accountFilter" aria-label="Filtrar por cuenta"><option value="all">Todas las cuentas</option>' +
    state.accounts.map(a => '<option value="' + escapeHTML(a.id) + '"' + (ui.accountFilter === a.id ? ' selected' : '') + '>' + escapeHTML(a.name) + '</option>').join('') +
    '</select>' +
    '<div class="segmented" aria-label="Periodo"><button type="button" data-action="movement-scope" data-scope="month" class="' + (ui.movementScope === 'month' ? 'active' : '') + '">Mes</button><button type="button" data-action="movement-scope" data-scope="history" class="' + (ui.movementScope === 'history' ? 'active' : '') + '">Historial</button></div>' +
    '<span class="spacer"></span>' +
    '</div><div id="txList"></div>';
  const search = $('#txSearch');
  if (search) search.addEventListener('input', () => { ui.search = search.value; renderMovementsList(); });
  const filter = $('#accountFilter');
  if (filter) filter.addEventListener('change', () => { ui.accountFilter = filter.value; renderMovementsList(); });
  renderMovementsList();
}

function filteredTransactions() {
  const q = normalizeText(ui.search);
  const scopeKey = monthKey(ui.month);
  return state.transactions.filter(t => {
    if (ui.movementScope === 'month' && monthKeyOf(t.date) !== scopeKey) return false;
    if (ui.accountFilter !== 'all' && t.accountId !== ui.accountFilter && t.toAccountId !== ui.accountFilter) return false;
    if (q) {
      const contact = t.contactId ? contactById(t.contactId) : null;
      const hay = normalizeText((t.note || '') + ' ' + (t.category || '') + ' ' + (contact ? contact.name : ''));
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
}

function renderMovementsList() {
  const list = $('#txList');
  if (!list) return;
  const txs = filteredTransactions();
  if (!txs.length) {
    list.innerHTML = emptyStateHTML('list', ui.search || ui.accountFilter !== 'all' ? 'Sin resultados' : 'Sin movimientos', ui.search || ui.accountFilter !== 'all' ? 'Prueba con otra búsqueda o cambia el filtro.' : (ui.movementScope === 'month' ? 'No hay movimientos en este mes.' : 'Aún no has registrado movimientos.'), ui.search || ui.accountFilter !== 'all' ? '' : '<button class="btn primary" data-action="new-transaction">' + icon('plus', 'sm') + ' Nuevo movimiento</button>');
    return;
  }
  const byDay = prefValue('txRows', 'group', 'month') === 'day';
  const groups = {};
  for (const t of txs) {
    const key = byDay ? t.date : monthKeyOf(t.date);
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  }
  const keys = Object.keys(groups).sort((a, b) => b.localeCompare(a));
  let html = '<div class="tx-groups">';
  for (const key of keys) {
    const items = groups[key];
    let expense = 0, income = 0;
    for (const t of items) {
      if (t.type === 'gasto') expense += Number(t.amount) || 0;
      else if (t.type === 'ingreso') income += Number(t.amount) || 0;
    }
    const label = byDay ? dayGroupLabel(key) : monthGroupLabel(key);
    html += '<section class="tx-group"><div class="tx-group-head"><h3>' + escapeHTML(label) + '</h3><div class="totals"><span class="exp">Gastos ' + escapeHTML(formatMoney(expense)) + '</span><span class="inc">Ingresos ' + escapeHTML(formatMoney(income)) + '</span></div></div><div class="card tx-list">';
    for (const t of items) html += txRowHTML(t);
    html += '</div></section>';
  }
  html += '</div>';
  list.innerHTML = html;
}

function dayGroupLabel(dateStr) {
  const d = parseYMD(dateStr);
  if (!d) return dateStr;
  const sameYear = d.getFullYear() === todayDate().getFullYear();
  return cap(weekdayName(d)) + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] + (sameYear ? '' : ' de ' + d.getFullYear());
}

function txRowHTML(t) {
  const isTransfer = t.type === 'transferencia';
  const cat = isTransfer ? 'Transferencia' : (t.category || 'Otros');
  const color = isTransfer ? 'var(--cat-transfer)' : categoryColor(cat);
  const soft = isTransfer ? 'var(--cat-transfer-soft)' : categorySoft(cat, t.type);
  const title = (t.note || '').trim() || (isTransfer ? 'Transferencia' : cat);
  const contact = t.contactId ? contactById(t.contactId) : null;
  const contactMeta = contact ? ' · ' + contact.name : '';
  const meta = isTransfer ? 'Transferencia · ' + accountName(t.accountId) + ' → ' + accountName(t.toAccountId) + contactMeta : cat + ' · ' + accountName(t.accountId) + contactMeta;
  const sign = !privacyActive() && prefOn('amounts', 'signs', true) ? (t.type === 'gasto' ? '−' : t.type === 'ingreso' ? '+' : '') : '';
  return '<div class="tx-row" data-tx-id="' + escapeHTML(t.id) + '">' +
    '<div class="tx-icon" style="background:' + soft + ';color:' + color + '">' + icon(categoryIcon(cat, t.type)) + '</div>' +
    '<div class="tx-main"><div class="tx-title">' + escapeHTML(title) + '</div><div class="tx-meta">' + escapeHTML(meta) + '</div></div>' +
    '<div class="tx-date">' + escapeHTML(shortDate(t.date)) + '</div>' +
    '<div class="tx-amount money ' + (t.type === 'gasto' ? 'expense' : t.type === 'ingreso' ? 'income' : 'transfer') + '">' + sign + escapeHTML(formatMoney(t.amount)) + '</div>' +
    '<div class="tx-actions"><button class="icon-action danger" data-action="delete-tx" data-id="' + escapeHTML(t.id) + '" title="Eliminar movimiento" aria-label="Eliminar movimiento">' + icon('trash', 'sm') + '</button></div>' +
    '</div>';
}

async function deleteTransaction(id) {
  const t = state.transactions.find(x => x.id === id);
  if (!t) return;
  const ok = await confirmDialog({
    title: 'Eliminar movimiento',
    message: '¿Eliminar «' + ((t.note || '').trim() || t.category || 'Transferencia') + '» por ' + formatMoney(t.amount) + '? Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar'
  });
  if (!ok) return;
  state.transactions = state.transactions.filter(x => x.id !== id);
  saveState();
  renderAll();
  showToast('Movimiento eliminado');
}

function openTransactionDialog() {
  if (!state.accounts.length) {
    showToast('Primero agrega una cuenta.', 'error');
    openAccountDialog();
    return;
  }
  const today = ymd(todayDate());
  const contactEnabled = prefOn('txFields', 'contact', true);
  openModal({
    title: 'Nuevo movimiento',
    subtitle: 'Registra un gasto, un ingreso o una transferencia entre cuentas.',
    submitLabel: 'Guardar movimiento',
    wide: true,
    body: '<div class="field" style="margin-bottom:15px"><label>Tipo</label><div class="segmented" id="txTypeSeg" style="width:100%">' +
      '<button type="button" data-txtype="gasto" class="active" style="flex:1">Gasto</button>' +
      '<button type="button" data-txtype="ingreso" style="flex:1">Ingreso</button>' +
      '<button type="button" data-txtype="transferencia" style="flex:1">Transferencia</button>' +
      '</div><input type="hidden" name="type" id="txType" value="gasto"></div>' +
      '<div class="form-grid">' +
      amountField('txAmount', 'Monto') +
      '<div class="field"><label for="txAccount">Cuenta</label><select class="select" id="txAccount" name="account" required>' + accountOptions('', true) + '</select></div>' +
      '<div class="field" id="txToWrap" hidden><label for="txTo">Cuenta destino</label><select class="select" id="txTo" name="toAccount">' + accountOptions('', true) + '</select></div>' +
      '<div class="field" id="txCatWrap"><label for="txCategory">Categoría</label><select class="select" id="txCategory" name="category">' + categoryOptions('gasto', 'Comida') + '</select></div>' +
      '<div class="field"><label for="txDate">Fecha</label><input class="input" id="txDate" name="date" type="date" value="' + today + '" required></div>' +
      '<div class="field" id="txContactWrap"' + (contactEnabled ? '' : ' hidden') + '><label for="txContact" id="txContactLabel">¿En qué se fue? (contacto o comercio)</label><select class="select" id="txContact" name="contactId">' + contactOptions('') + '</select>' +
      '<button type="button" class="link-btn" data-action="open-contacts">' + icon('users', 'sm') + ' Gestionar contactos</button></div>' +
      '<div class="field span-2"><label for="txNote">Nota</label><input class="input" id="txNote" name="note" maxlength="200" placeholder="Opcional: una nota para recordar este movimiento"></div>' +
      '</div>',
    onSubmit: fd => {
      const type = String(fd.get('type') || 'gasto');
      const amount = toNum(fd.get('txAmount'));
      const accountId = String(fd.get('account') || '');
      const toAccountId = String(fd.get('toAccount') || '');
      const category = String(fd.get('category') || '');
      const date = String(fd.get('date') || '');
      let note = String(fd.get('note') || '').trim().slice(0, 200);
      if (prefOn('txFields', 'uppercase', false)) note = note.toLocaleUpperCase('es-MX');
      const rawContactId = String(fd.get('contactId') || '');
      const contactId = contactEnabled && (type === 'gasto' || type === 'transferencia') && contactById(rawContactId) ? rawContactId : '';
      if (!(amount > 0) || !Number.isFinite(amount)) return 'Escribe un monto mayor que cero.';
      if (!accountById(accountId)) return 'Selecciona una cuenta válida.';
      if (type === 'transferencia') {
        if (!accountById(toAccountId)) return 'Selecciona la cuenta destino.';
        if (toAccountId === accountId) return 'La cuenta destino debe ser distinta a la de origen.';
      } else if (!category) return 'Selecciona una categoría.';
      if (!parseYMD(date)) return 'Selecciona una fecha válida.';
      const tx = {
        id: uid('tx'), type, amount: Math.round(amount * 100) / 100, accountId,
        toAccountId: type === 'transferencia' ? toAccountId : '',
        category: type === 'transferencia' ? 'Transferencia' : category,
        contactId,
        date, note, recurringId: ''
      };
      state.transactions.push(tx);
      saveState();
      renderAll();
      showToast(type === 'transferencia' ? 'Transferencia registrada' : type === 'ingreso' ? 'Ingreso registrado' : 'Gasto registrado');
      return true;
    }
  });
  const seg = $('#txTypeSeg');
  if (seg) {
    seg.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-txtype]');
      if (!btn) return;
      const type = btn.getAttribute('data-txtype');
      $('#txType').value = type;
      $$('button', seg).forEach(b => b.classList.toggle('active', b === btn));
      const catWrap = $('#txCatWrap');
      const toWrap = $('#txToWrap');
      const contactWrap = $('#txContactWrap');
      const contactSelect = $('#txContact');
      const contactLabel = $('#txContactLabel');
      const cat = $('#txCategory');
      if (type === 'transferencia') {
        if (catWrap) catWrap.hidden = true;
        if (toWrap) toWrap.hidden = false;
        if (contactWrap) contactWrap.hidden = !contactEnabled;
        if (contactLabel) contactLabel.textContent = '¿A quién transfieres? (contacto)';
      } else {
        if (catWrap) catWrap.hidden = false;
        if (toWrap) toWrap.hidden = true;
        if (contactWrap) contactWrap.hidden = type === 'ingreso' || !contactEnabled;
        if (contactLabel) contactLabel.textContent = '¿En qué se fue? (contacto o comercio)';
        if (type === 'ingreso' && contactSelect) contactSelect.value = '';
        if (cat) cat.innerHTML = categoryOptions(type, type === 'ingreso' ? 'Sueldo' : 'Comida');
      }
    });
  }
  const catSel = $('#txCategory');
  if (catSel) {
    catSel.addEventListener('change', () => {
      if (!prefOn('txFields', 'autocomplete', true)) return;
      const typeEl = $('#txType');
      const noteInput = $('#txNote');
      if (!typeEl || typeEl.value !== 'gasto' || !noteInput || noteInput.value.trim()) return;
      const catVal = catSel.value;
      for (let i = state.transactions.length - 1; i >= 0; i--) {
        const t = state.transactions[i];
        if (t.type === 'gasto' && t.category === catVal && (t.note || '').trim()) {
          noteInput.value = t.note.trim();
          break;
        }
      }
    });
  }
}
