/* ============================================================
   Kubo · interfaz base: avisos, modales, privacidad, bloqueo,
   cabecera y armazón de vistas.
   ============================================================ */
'use strict';

const VIEW_META = {
  accounts: { title: 'Cuentas', sub: 'Tu patrimonio, cuenta por cuenta.', icon: 'wallet' },
  movements: { title: 'Movimientos', sub: 'Cada peso, en su lugar.', icon: 'list' },
  budgets: { title: 'Presupuestos', sub: 'Límites claros para el mes.', icon: 'pie' },
  recurring: { title: 'Pagos programados', sub: 'Tus pagos fijos, sin sorpresas.', icon: 'calendar' },
  reports: { title: 'Reportes', sub: 'Entiende a dónde va tu dinero.', icon: 'chart' }
};

let toastTimer = null;
let modalState = null;

function showToast(message, type = 'ok') {
  const el = $('#toast');
  if (!el) return;
  el.textContent = String(message || '');
  el.classList.toggle('error', type === 'error');
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, type === 'error' ? 4800 : 2600);
}

function openModal(opts) {
  const root = $('#modalRoot');
  if (!root) return;
  closeQuickOptions();
  const title = opts.title || '';
  const subtitle = opts.subtitle || '';
  const body = opts.body || '';
  const submitLabel = opts.submitLabel || 'Guardar';
  const cancelLabel = opts.cancelLabel || 'Cancelar';
  const danger = !!opts.danger;
  const hideCancel = !!opts.hideCancel;
  const wide = !!opts.wide;
  const autoFocus = opts.autoFocus !== false;
  root.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"' + (wide ? ' style="width:min(620px,100%)"' : '') + '>' +
    '<div class="modal-head"><div><h2 id="modalTitle">' + escapeHTML(title) + '</h2>' +
    (subtitle ? '<p>' + escapeHTML(subtitle) + '</p>' : '') + '</div>' +
    '<button type="button" class="modal-close" data-action="close-modal" aria-label="Cerrar">' + icon('x', 'sm') + '</button></div>' +
    '<form id="modalForm" autocomplete="off" novalidate>' +
    '<div class="modal-body">' + body + '</div>' +
    '<div class="modal-actions">' +
    (hideCancel ? '' : '<button type="button" class="btn" data-action="close-modal">' + escapeHTML(cancelLabel) + '</button>') +
    '<button type="submit" class="btn ' + (danger ? 'danger' : 'primary') + '">' + escapeHTML(submitLabel) + '</button>' +
    '</div></form></div>';
  root.hidden = false;
  modalState = {
    onSubmit: typeof opts.onSubmit === 'function' ? opts.onSubmit : null,
    onCancel: typeof opts.onCancel === 'function' ? opts.onCancel : null,
    outsideClicks: Math.max(1, Math.round(Number(opts.outsideClicks) || 2)),
    outsideCount: 0
  };
  const form = $('#modalForm');
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!modalState || !modalState.onSubmit) { closeModal(); return; }
    const btn = form.querySelector('button[type="submit"]');
    if (btn && btn.disabled) return;
    if (btn) btn.disabled = true;
    try {
      const result = await modalState.onSubmit(new FormData(form), form);
      if (result === false) return;
      if (typeof result === 'string') { setFormError(form, result); return; }
      closeModal();
    } catch (err) {
      setFormError(form, 'Ocurrió un problema. Inténtalo de nuevo.');
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  root.onclick = ev => {
    if (!modalState) return;
    if (ev.target !== root) { modalState.outsideCount = 0; return; }
    if (modalState.outsideClicks <= 1) { closeModal(true); return; }
    modalState.outsideCount += 1;
    if (modalState.outsideCount >= modalState.outsideClicks) { closeModal(true); return; }
    showToast('Haz clic fuera otra vez para cerrar este diálogo');
  };
  if (autoFocus) {
    setTimeout(() => {
      const first = form.querySelector('input:not([type="hidden"]):not([type="file"]):not([readonly]), select, textarea');
      if (first) {
        try { first.focus({ preventScroll: true }); if (first.select && first.type !== 'checkbox' && first.type !== 'radio') first.select(); } catch (_) {}
      } else {
        const submit = form.querySelector('button[type="submit"]');
        if (submit) { try { submit.focus({ preventScroll: true }); } catch (_) {} }
      }
    }, 40);
  }
}

function closeModal(cancelled = false) {
  const root = $('#modalRoot');
  if (!root || root.hidden) return;
  const cb = modalState && modalState.onCancel;
  root.hidden = true;
  root.innerHTML = '';
  modalState = null;
  if (cancelled && typeof cb === 'function') { try { cb(); } catch (_) {} }
}

function setFormError(form, message) {
  if (!form) return;
  let box = form.querySelector('.form-error');
  if (!box) {
    box = document.createElement('p');
    box.className = 'form-error';
    const body = form.querySelector('.modal-body');
    if (body) body.appendChild(box); else form.appendChild(box);
  }
  box.textContent = message;
  box.scrollIntoView({ block: 'nearest' });
}

function confirmDialog(opts) {
  return new Promise(resolve => {
    let settled = false;
    const finish = value => { if (settled) return; settled = true; resolve(value); };
    openModal({
      title: opts.title || '¿Confirmar?',
      subtitle: opts.subtitle || '',
      body: '<p class="form-note" style="margin-top:0;font-size:12.5px;line-height:1.6">' + escapeHTML(opts.message || '') + '</p>',
      submitLabel: opts.confirmLabel || 'Confirmar',
      cancelLabel: opts.cancelLabel || 'Cancelar',
      danger: opts.danger !== false,
      onSubmit: () => { finish(true); return true; },
      onCancel: () => finish(false)
    });
  });
}

/* ---------- privacidad ---------- */
function applyPrivacy() {
  const hidden = !!(state.settings && state.settings.hideAmounts);
  if (hidden) { tempPrivacyOn = false; document.body.classList.remove('privacy-temp'); }
  document.body.classList.toggle('privacy', hidden);
  const label = hidden ? 'Mostrar montos' : 'Ocultar montos';
  $$('[data-action="toggle-privacy"]').forEach(btn => {
    btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    if (btn.getAttribute('role') === 'switch') btn.setAttribute('aria-checked', hidden ? 'true' : 'false');
    btn.title = label;
    btn.setAttribute('aria-label', label);
    const use = $('use', btn);
    if (use) use.setAttribute('href', hidden ? '#i-eye-off' : '#i-eye');
  });
  const btn = $('#privacyBtn');
  if (btn) {
    btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }
  syncQuickOptions();
}
function refreshMoneyPreview() {
  const preview = $('#currencyPreview');
  if (preview) preview.textContent = 'Ejemplo: ' + formatMoney(1234.5);
}
function togglePrivacy() {
  state.settings.hideAmounts = !state.settings.hideAmounts;
  saveState();
  applyPrivacy();
  renderAll();
  refreshMoneyPreview();
  showToast(state.settings.hideAmounts ? 'Montos ocultos con asteriscos' : 'Montos visibles');
}
function privacyTemp(on) {
  const sec = state.settings.security || defaultSecurity();
  const next = !!on && !!sec.blurOnBlur && !state.settings.hideAmounts;
  if (next === tempPrivacyOn) {
    document.body.classList.toggle('privacy-temp', next);
    return;
  }
  tempPrivacyOn = next;
  document.body.classList.toggle('privacy-temp', next);
  if (!ui.locked) renderAll();
  refreshMoneyPreview();
}

/* ---------- apariencia y perfil ---------- */
function renderProfileMarks() {
  const html = profilePhotoHTML();
  const brand = $('#brandMark');
  if (brand) {
    brand.innerHTML = html;
    brand.title = 'Ajustes y foto de perfil';
  }
  const lock = $('#lockMark');
  if (lock) lock.innerHTML = html;
}
function resolveTheme() {
  const pref = state && state.settings ? state.settings.theme : 'light';
  if (pref === 'dark' || pref === 'light') return pref;
  try {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch (_) { return 'light'; }
}
function applyPreferences() {
  const b = document.body;
  const fs = state && state.settings && FONT_SIZES[state.settings.fontSize] ? state.settings.fontSize : 'md';
  b.setAttribute('data-font-size', fs);
  b.setAttribute('data-hero-colored', prefOn('topScreens', 'colored', true) ? 'on' : 'off');
  b.setAttribute('data-top-summary', prefOn('topScreens', 'summary', true) ? 'on' : 'off');
  b.setAttribute('data-amount-colors', prefOn('amounts', 'colors', true) ? 'on' : 'off');
  b.setAttribute('data-amount-signs', prefOn('amounts', 'signs', true) ? 'on' : 'off');
  b.setAttribute('data-tx-icons', prefOn('txRows', 'icons', true) ? 'on' : 'off');
  b.setAttribute('data-tx-dates', prefOn('txRows', 'dates', true) ? 'on' : 'off');
  b.setAttribute('data-tx-totals', prefOn('txRows', 'totals', true) ? 'on' : 'off');
  b.setAttribute('data-tx-add', prefOn('txRows', 'addButton', true) ? 'on' : 'off');
  applyNavVisibility();
}
function applyNavVisibility() {
  const vis = navPrefs();
  $$('#nav .nav-btn').forEach(btn => { btn.hidden = !vis[btn.getAttribute('data-view')]; });
  if (ui.view && VIEW_META[ui.view] && !vis[ui.view]) ui.view = NAV_TABS.find(k => vis[k]) || 'accounts';
}
function applyAppearance() {
  const accent = ACCENTS[state.settings.accent] ? state.settings.accent : 'vino';
  const theme = resolveTheme();
  document.body.setAttribute('data-accent', accent);
  document.body.setAttribute('data-theme', theme);
  document.documentElement.style.colorScheme = theme;
  const meta = $('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', theme);
  if (IS_NATIVE) nativePost({ type: 'theme', theme });
  renderProfileMarks();
  applyPreferences();
}

/* ---------- bloqueo ---------- */
function securityEnabled() { return !!(state.settings.security && state.settings.security.enabled); }
function resetIdleTimer() {
  clearTimeout(idleTimer);
  const sec = state.settings.security || defaultSecurity();
  if (!securityEnabled() || ui.locked) return;
  const mins = Number(sec.autoLockMinutes) || 0;
  if (mins > 0) idleTimer = setTimeout(() => lockApp(true), mins * 60000);
}
function markActivity() {
  if (!ui.locked) resetIdleTimer();
}
function legalGateShowing() {
  const gate = $('#legalGate');
  return !!(gate && !gate.hidden);
}
function lockApp(auto = false) {
  if (!securityEnabled() || ui.locked) return;
  ui.locked = true;
  clearTimeout(idleTimer);
  closeModal(false);
  document.body.classList.add('is-locked');
  const screen = $('#lockScreen');
  if (screen) screen.hidden = false;
  const input = $('#unlockPin');
  const err = $('#unlockError');
  if (!legalGateShowing()) {
    if (input) { input.value = ''; setTimeout(() => { try { input.focus(); } catch (_) {} }, 60); }
    document.title = 'Kubo — Bloqueado';
  }
  if (err) err.textContent = '';
  if (auto) showToast('Kubo se bloqueó por inactividad');
}
function unlockApp() {
  ui.locked = false;
  document.body.classList.remove('is-locked');
  const screen = $('#lockScreen');
  if (screen) screen.hidden = true;
  const input = $('#unlockPin');
  if (input) input.value = '';
  resetIdleTimer();
  renderAll();
  document.title = 'Kubo — ' + (VIEW_META[ui.view] ? VIEW_META[ui.view].title : 'Finanzas personales');
}

/* ---------- cabecera y armazón ---------- */
function renderHead() {
  const head = $('#pageHead');
  if (!head) return;
  const meta = VIEW_META[ui.view] || VIEW_META.accounts;
  if (ui.view === 'accounts') { head.hidden = true; head.innerHTML = ''; return; }
  head.hidden = false;
  let action = '';
  if (ui.view === 'movements') action = '<button class="btn primary" data-action="new-transaction">' + icon('plus', 'sm') + ' Nuevo movimiento</button>';
  else if (ui.view === 'budgets') action = '<button class="btn primary" data-action="new-budget">' + icon('plus', 'sm') + ' Nuevo presupuesto</button>';
  else if (ui.view === 'recurring') action = '<button class="btn primary" data-action="new-recurring">' + icon('plus', 'sm') + ' Nuevo pago</button>';
  const monthNav = '<div class="month-nav" aria-label="Navegación por mes">' +
    '<button type="button" data-action="prev-month" aria-label="Mes anterior">' + icon('left', 'sm') + '</button>' +
    '<span class="month-label">' + escapeHTML(cap(monthLabel(ui.month))) + '</span>' +
    '<button type="button" data-action="next-month" aria-label="Mes siguiente">' + icon('right', 'sm') + '</button>' +
    '<button type="button" class="today-btn" data-action="current-month">Hoy</button>' +
    '</div>';
  head.innerHTML = '<div><h1>' + escapeHTML(meta.title) + '</h1><p class="sub">' + escapeHTML(meta.sub) + '</p></div>' +
    '<div class="head-actions">' + monthNav + action + '</div>';
}

function renderSideMetrics() {
  const el = $('#sideMetrics');
  if (!el) return;
  const m = sideMetrics();
  const items = [
    { label: 'Pasivos', value: m.liabilities, cls: m.liabilities < 0 ? 'negative' : '' },
    { label: 'Hoy', value: m.today, cls: m.today > 0 ? 'positive' : m.today < 0 ? 'negative' : '' },
    { label: 'Efectivo', value: m.cash, cls: '' },
    { label: 'Inversión', value: m.investments, cls: '' }
  ];
  el.innerHTML = items.map(it =>
    '<div class="side-metric"><span class="sm-label">' + escapeHTML(it.label) + '</span>' +
    '<strong class="sm-value money ' + it.cls + '">' + escapeHTML(formatMoney(it.value)) + '</strong></div>'
  ).join('');
}

function balanceEyeHTML(scope, key, label, hidden) {
  const action = hidden ? 'Mostrar saldo de ' : 'Ocultar saldo de ';
  return '<button type="button" class="side-eye js-balance-eye' + (scope === 'account' ? ' side-eye-acc' : '') + '" data-action="toggle-balance-privacy" data-scope="' + escapeHTML(scope) + '" data-key="' + escapeHTML(key) + '"' +
    ' title="' + escapeHTML(action + label) + '" aria-label="' + escapeHTML(action + label) + '" aria-pressed="' + (hidden ? 'true' : 'false') + '">' +
    icon(hidden ? 'eye-off' : 'eye', 'sm') + '</button>';
}

function sideAccountRowHTML(a) {
  const info = accountTypeInfo(a.type);
  const bal = accountBalance(a.id);
  const colorKey = accountColorKey(a);
  const active = ui.selectedAccount === a.id;
  const hidden = isBalanceHidden('account', a.id);
  const shown = hidden ? maskMoney(bal) : formatMoney(bal);
  return '<div class="side-account-wrap" style="--acc:var(--acc-' + colorKey + ');--acc-soft:var(--acc-' + colorKey + '-soft)">' +
    '<button type="button" class="side-account' + (active ? ' active' : '') + '" data-action="select-account" data-id="' + escapeHTML(a.id) + '"' + (active ? ' aria-current="true"' : '') + '>' +
    '<span class="side-acc-icon">' + accountLogoHTML(a, 'sm', info.icon) + '</span>' +
    '<span class="side-acc-main"><strong>' + escapeHTML(a.name) + '</strong><small>' + escapeHTML(info.label) + '</small></span>' +
    '<span class="side-acc-balance money' + (!hidden && bal < 0 ? ' negative' : '') + (hidden ? ' masked' : '') + '">' + escapeHTML(shown) + '</span>' +
    '</button>' +
    balanceEyeHTML('account', a.id, a.name, hidden) +
    '</div>';
}

function renderSideAccounts() {
  const el = $('#sideAccounts');
  if (!el) return;
  const net = totalNetWorth();
  const allActive = ui.selectedAccount === 'all';
  let html = '<button type="button" class="side-all' + (allActive ? ' active' : '') + '" data-action="select-account" data-id="all"' + (allActive ? ' aria-current="true"' : '') + '>' +
    '<span class="side-all-icon">' + icon('wallet', 'sm') + '</span>' +
    '<span class="side-acc-main"><strong>Todas las cuentas</strong><small>' + state.accounts.length + (state.accounts.length === 1 ? ' cuenta' : ' cuentas') + '</small></span>' +
    '<span class="side-acc-balance money">' + escapeHTML(formatMoney(net)) + '</span></button>';
  if (!state.accounts.length) {
    html += '<p class="side-empty">Aún no hay cuentas. Usa «Agregar cuenta» en el panel principal para crear la primera.</p>';
  } else {
    for (const g of accountGroups()) {
      const collapsed = !!ui.collapsedGroups[g.key];
      const groupColor = accountColorKey(g.accounts[0]);
      const hiddenGroup = isBalanceHidden('group', g.key);
      const groupShown = hiddenGroup ? maskMoney(g.total) : formatMoney(g.total);
      html += '<section class="side-group' + (collapsed ? ' collapsed' : '') + '" style="--acc:var(--acc-' + groupColor + ');--acc-soft:var(--acc-' + groupColor + '-soft)">' +
        '<div class="side-group-head">' +
        '<button type="button" class="side-group-toggle" data-action="toggle-account-group" data-group="' + escapeHTML(g.key) + '" aria-expanded="' + (collapsed ? 'false' : 'true') + '">' +
        icon('right', 'sm') + '<span>' + escapeHTML(g.label) + '</span></button>' +
        '<span class="side-group-total money' + (hiddenGroup ? ' masked' : '') + '">' + escapeHTML(groupShown) + '</span>' +
        balanceEyeHTML('group', g.key, g.label, hiddenGroup) +
        '</div>' +
        (collapsed ? '' : '<div class="side-group-list">' + g.accounts.map(sideAccountRowHTML).join('') + '</div>') +
        '</section>';
    }
  }
  el.innerHTML = html;
}

/* ---------- opciones rápidas (cabecera) ---------- */
function quickOptionsHTML() {
  const cur = getCurrency().code;
  const accent = ACCENTS[state.settings.accent] ? state.settings.accent : 'vino';
  const theme = THEMES[state.settings.theme] ? state.settings.theme : 'light';
  const hidden = !!(state.settings && state.settings.hideAmounts);
  return '<div class="quick-head"><strong id="quickOptionsTitle">Opciones rápidas</strong>' +
    '<button type="button" class="icon-action" data-action="close-quick-options" aria-label="Cerrar opciones rápidas" title="Cerrar">' + icon('x', 'sm') + '</button></div>' +
    '<div class="quick-section"><span class="quick-label">Tema</span>' +
    '<div class="quick-theme-grid" role="group" aria-label="Tema">' +
    Object.keys(THEMES).map(key => '<button type="button" class="quick-theme-opt' + (theme === key ? ' active' : '') + '" data-action="set-theme" data-theme-choice="' + key + '" aria-pressed="' + (theme === key ? 'true' : 'false') + '">' + icon(THEMES[key].icon, 'sm') + '<span>' + escapeHTML(THEMES[key].label) + '</span></button>').join('') +
    '</div></div>' +
    '<div class="quick-section"><span class="quick-label">Color de acento</span>' +
    '<div class="quick-accent-grid" role="group" aria-label="Color de acento">' +
    Object.keys(ACCENTS).map(key => '<button type="button" class="quick-accent-opt' + (accent === key ? ' active' : '') + '" data-action="set-accent" data-accent-choice="' + key + '" aria-pressed="' + (accent === key ? 'true' : 'false') + '"><span class="quick-swatch" style="background:' + ACCENTS[key].color + '"></span><span>' + escapeHTML(ACCENTS[key].label) + '</span></button>').join('') +
    '</div></div>' +
    '<div class="quick-section"><span class="quick-label">Moneda</span>' +
    '<div class="quick-currency-grid" role="group" aria-label="Moneda">' +
    Object.keys(CURRENCIES).map(code => '<button type="button" class="quick-currency-opt' + (cur === code ? ' active' : '') + '" data-action="set-currency" data-currency="' + code + '" aria-pressed="' + (cur === code ? 'true' : 'false') + '">' + escapeHTML(CURRENCIES[code].symbol) + ' ' + code + '</button>').join('') +
    '</div></div>' +
    '<div class="quick-section"><div class="quick-switch-row"><div><div class="quick-switch-title">Ocultar montos</div><div class="quick-switch-sub">Reemplaza todos los importes por asteriscos.</div></div>' +
    '<button type="button" class="switch" role="switch" aria-checked="' + (hidden ? 'true' : 'false') + '" data-action="toggle-privacy" aria-label="Ocultar montos"></button></div></div>' +
    '<div class="quick-foot"><button type="button" class="btn small" data-action="open-settings">' + icon('sliders', 'sm') + ' Ajustes completos</button>' +
    '<button type="button" class="btn small" data-action="open-contacts">' + icon('users', 'sm') + ' Contactos</button></div>';
}

function syncQuickOptions() {
  const pop = $('#quickOptions');
  if (!pop || pop.hidden) return;
  const cur = getCurrency().code;
  const accent = ACCENTS[state.settings.accent] ? state.settings.accent : 'vino';
  const theme = THEMES[state.settings.theme] ? state.settings.theme : 'light';
  const hidden = !!(state.settings && state.settings.hideAmounts);
  $$('.quick-theme-opt', pop).forEach(btn => {
    const on = btn.getAttribute('data-theme-choice') === theme;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  $$('.quick-accent-opt', pop).forEach(btn => {
    const on = btn.getAttribute('data-accent-choice') === accent;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  $$('.quick-currency-opt', pop).forEach(btn => {
    const on = btn.getAttribute('data-currency') === cur;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const sw = pop.querySelector('[data-action="toggle-privacy"]');
  if (sw) sw.setAttribute('aria-checked', hidden ? 'true' : 'false');
}

function closeQuickOptions() {
  const pop = $('#quickOptions');
  const btn = $('#quickOptionsBtn');
  if (pop) pop.hidden = true;
  if (btn) btn.setAttribute('aria-expanded', 'false');
  ui.quickOptionsOpen = false;
}

function toggleQuickOptions() {
  const pop = $('#quickOptions');
  const btn = $('#quickOptionsBtn');
  if (!pop || !btn) return;
  if (!pop.hidden) { closeQuickOptions(); return; }
  pop.innerHTML = quickOptionsHTML();
  pop.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  ui.quickOptionsOpen = true;
  const first = pop.querySelector('.quick-theme-opt') || pop.querySelector('button');
  if (first) { try { first.focus({ preventScroll: true }); } catch (_) {} }
}

function renderShell() {
  const shell = $('#appShell');
  if (shell) shell.classList.toggle('side-collapsed', !!ui.sidebarCollapsed);
  const toggle = $('#sideToggle');
  if (toggle) {
    const label = ui.sidebarCollapsed ? 'Mostrar barra lateral' : 'Ocultar barra lateral';
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('aria-expanded', ui.sidebarCollapsed ? 'false' : 'true');
  }
  const nav = $('#nav');
  if (nav) {
    applyNavVisibility();
    $$('.nav-btn', nav).forEach(btn => {
      const active = btn.getAttribute('data-view') === ui.view;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
  }
  renderProfileMarks();
  const net = totalNetWorth();
  updateMoneyElement($('#sideNetWorth'), net);
  const cur = getCurrency();
  const sideCur = $('#sideCurrency');
  if (sideCur) sideCur.textContent = cur.code + ' · ' + (IS_NATIVE ? 'cifrado local' : 'datos locales');
  renderSideMetrics();
  renderSideAccounts();
  const gs = $('#globalSearch');
  if (gs && document.activeElement !== gs) gs.value = ui.view === 'movements' ? (ui.search || '') : '';
  applyPrivacy();
}

function renderView() {
  const el = $('#viewContent');
  if (!el) return;
  try {
    if (ui.view === 'accounts') renderAccounts(el);
    else if (ui.view === 'movements') renderMovements(el);
    else if (ui.view === 'budgets') renderBudgets(el);
    else if (ui.view === 'recurring') renderRecurring(el);
    else if (ui.view === 'reports') renderReports(el);
    else renderAccounts(el);
  } catch (err) {
    el.innerHTML = '<div class="empty">' + icon('alert') + '<h3>No se pudo mostrar esta sección</h3><p>Intenta recargar la app. Tus datos siguen guardados.</p></div>';
  }
}

function renderAll() {
  renderShell();
  renderHead();
  renderView();
}

function setView(view) {
  if (!VIEW_META[view]) return;
  const vis = navPrefs();
  if (!vis[view]) view = NAV_TABS.find(k => vis[k]) || 'accounts';
  ui.view = view;
  ui.search = '';
  ui.accountFilter = 'all';
  ui.selectedDay = null;
  if (view !== 'movements') ui.movementScope = 'month';
  renderAll();
  const scroller = $('#mainScroll') || $('#main');
  if (scroller) scroller.scrollTop = 0;
  document.title = 'Kubo — ' + VIEW_META[view].title;
}

function shiftMonth(delta) {
  ui.month = addMonths(ui.month, delta);
  ui.selectedDay = null;
  renderAll();
}
function goCurrentMonth() {
  ui.month = startOfMonth(todayDate());
  ui.selectedDay = null;
  renderAll();
}

/* ---------- helpers de vista ---------- */
function emptyStateHTML(iconName, title, text, actionHtml = '') {
  return '<div class="empty">' + icon(iconName) + '<h3>' + escapeHTML(title) + '</h3><p>' + escapeHTML(text) + '</p>' + actionHtml + '</div>';
}
function typeBadge(status) {
  const labels = { pending: 'Pendiente', today: 'Vence hoy', overdue: 'Vencido', paid: 'Pagado' };
  return '<span class="badge ' + status.key + '">' + labels[status.key] + '</span>';
}
function accountOptions(selectedId, includeEmpty = false) {
  let html = includeEmpty ? '<option value="">Selecciona una cuenta</option>' : '';
  for (const a of state.accounts) {
    html += '<option value="' + escapeHTML(a.id) + '"' + (a.id === selectedId ? ' selected' : '') + '>' + escapeHTML(a.name) + ' · ' + escapeHTML(accountTypeInfo(a.type).label) + '</option>';
  }
  return html;
}
function categoryOptions(type, selected) {
  const cats = categoriesFor(type);
  return cats.map(c => '<option value="' + escapeHTML(c) + '"' + (c === selected ? ' selected' : '') + '>' + escapeHTML(c) + '</option>').join('');
}
function contactOptions(selectedId = '') {
  let html = '<option value="">Sin contacto</option>';
  for (const c of state.contacts) {
    html += '<option value="' + escapeHTML(c.id) + '"' + (c.id === selectedId ? ' selected' : '') + '>' + escapeHTML(c.name) + (c.note ? ' · ' + escapeHTML(c.note) : '') + '</option>';
  }
  return html;
}
function amountField(id, label, value = '', hint = '') {
  return '<div class="field span-2"><label for="' + id + '">' + escapeHTML(label) + '</label><div class="amount-input"><span class="currency-tag">' + escapeHTML(getCurrency().symbol) + '</span><input class="input" id="' + id + '" name="' + id + '" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00" value="' + escapeHTML(value) + '" required>' + (hint ? '<span class="hint">' + escapeHTML(hint) + '</span>' : '') + '</div></div>';
}

/* ---------- navegación por teclado ---------- */
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && !$('#modalRoot').hidden) { closeModal(true); return; }
  if (ev.key === 'Escape' && ui.quickOptionsOpen) {
    closeQuickOptions();
    const qbtn = $('#quickOptionsBtn');
    if (qbtn) { try { qbtn.focus({ preventScroll: true }); } catch (_) {} }
    return;
  }
  const meta = ev.metaKey || ev.ctrlKey;
  if (!meta) return;
  if (ev.key.toLowerCase() === 'l' && securityEnabled()) { ev.preventDefault(); lockApp(false); }
  if (ev.key.toLowerCase() === 'b') { ev.preventDefault(); togglePrivacy(); }
});
