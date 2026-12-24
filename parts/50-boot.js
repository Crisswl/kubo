/* ============================================================
   Kubo · arranque y delegación de acciones
   ============================================================ */
'use strict';

async function forgotPin() {
  const ok = await confirmDialog({
    title: 'Olvidé mi PIN',
    message: 'Por seguridad, el PIN no se puede recuperar. Para volver a entrar hay que borrar todos los datos guardados en Kubo. Esta acción no se puede deshacer.',
    confirmLabel: 'Borrar datos y entrar',
    danger: true
  });
  if (!ok) return;
  await detachAllCalendarEvents();
  clearAllData();
  failedUnlocks = 0;
  lockCooldownUntil = 0;
  ui.locked = false;
  document.body.classList.remove('is-locked');
  const screen = $('#lockScreen');
  if (screen) screen.hidden = true;
  renderAll();
  showToast('Datos eliminados. Kubo está listo para empezar de nuevo.');
}

function onActionClick(ev) {
  const target = ev.target.closest('[data-action]');
  if (!target) return;
  const action = target.getAttribute('data-action');
  if (!action) return;
  if (legalGateShowing() && action.indexOf('legal-') !== 0) return;
  if (action === 'close-modal') { closeModal(true); return; }
  if (action === 'select-account') { selectAccount(target.getAttribute('data-id')); return; }
  if (action === 'toggle-account-group') { toggleAccountGroup(target.getAttribute('data-group')); return; }
  if (action === 'toggle-sidebar') { ui.sidebarCollapsed = !ui.sidebarCollapsed; renderShell(); return; }
  if (action === 'chart-period') {
    const period = target.getAttribute('data-period');
    if (CHART_PERIODS[period]) { ui.chartPeriod = period; renderView(); }
    return;
  }
  if (action === 'chart-mode') {
    ui.chartMode = target.getAttribute('data-mode') === 'percent' ? 'percent' : 'money';
    renderView();
    return;
  }
  if (action === 'detail-tab') {
    const tab = target.getAttribute('data-tab') === 'movimientos' ? 'movimientos' : 'resumen';
    if (ui.detailTab !== tab) { ui.detailTab = tab; renderView(); }
    return;
  }
  if (action === 'open-settings') { openSettingsDialog('main'); return; }
  if (action === 'open-settings-page') { openSettingsDialog(target.getAttribute('data-page') || 'main'); return; }
  if (action === 'set-font-size') { setFontSize(target.getAttribute('data-size')); return; }
  if (action === 'toggle-pref') { togglePref(target.getAttribute('data-group'), target.getAttribute('data-key')); return; }
  if (action === 'set-tx-group') { setTxGroup(target.getAttribute('data-value')); return; }
  if (action === 'add-category') { addCustomCategory(target.getAttribute('data-type')); return; }
  if (action === 'delete-category') { deleteCustomCategory(target.getAttribute('data-type'), target.getAttribute('data-name')); return; }
  if (action === 'toggle-quick-options') { toggleQuickOptions(); return; }
  if (action === 'close-quick-options') { closeQuickOptions(); const qb = $('#quickOptionsBtn'); if (qb) { try { qb.focus({ preventScroll: true }); } catch (_) {} } return; }
  if (action === 'toggle-privacy') { togglePrivacy(); return; }
  if (action === 'toggle-balance-privacy') { toggleBalancePrivacy(target.getAttribute('data-scope'), target.getAttribute('data-key')); return; }
  if (action === 'open-contacts') { openContactsDialog(); return; }
  if (action === 'new-contact') { openContactDialog(); return; }
  if (action === 'edit-contact') { openContactDialog(target.getAttribute('data-id') || ''); return; }
  if (action === 'delete-contact') { deleteContact(target.getAttribute('data-id') || ''); return; }
  if (action === 'new-transaction') { openTransactionDialog(); return; }
  if (action === 'new-account') { openAccountDialog(); return; }
  if (action === 'edit-account') { openAccountDialog(target.getAttribute('data-id') || ''); return; }
  if (action === 'new-budget') { openBudgetDialog(); return; }
  if (action === 'new-recurring') { openRecurringDialog(); return; }
  if (action === 'prev-month') { shiftMonth(-1); return; }
  if (action === 'next-month') { shiftMonth(1); return; }
  if (action === 'current-month') { goCurrentMonth(); return; }
  if (action === 'movement-scope') { ui.movementScope = target.getAttribute('data-scope') === 'history' ? 'history' : 'month'; renderView(); return; }
  if (action === 'delete-account') { deleteAccount(target.getAttribute('data-id')); return; }
  if (action === 'delete-tx') { deleteTransaction(target.getAttribute('data-id')); return; }
  if (action === 'edit-budget') { openBudgetDialog(target.getAttribute('data-cat')); return; }
  if (action === 'delete-budget') { deleteBudget(target.getAttribute('data-cat')); return; }
  if (action === 'select-day') {
    const date = target.getAttribute('data-date');
    ui.selectedDay = ui.selectedDay === date ? null : date;
    renderView();
    return;
  }
  if (action === 'clear-day') { ui.selectedDay = null; renderView(); return; }
  if (action === 'mark-paid') { markRecurringPaid(target.getAttribute('data-id'), target.getAttribute('data-date')); return; }
  if (action === 'add-to-calendar') { addRecurringToCalendar(target.getAttribute('data-id')); return; }
  if (action === 'remove-from-calendar') { removeRecurringFromCalendar(target.getAttribute('data-id')); return; }
  if (action === 'add-all-to-calendar') { addAllRecurringsToCalendar(); return; }
  if (action === 'edit-recurring') { openRecurringDialog(target.getAttribute('data-id') || ''); return; }
  if (action === 'delete-recurring') { deleteRecurring(target.getAttribute('data-id')); return; }
  if (action === 'report-type') { ui.reportType = target.getAttribute('data-type') === 'income' ? 'income' : 'expense'; renderView(); return; }
  if (action === 'set-currency') { setCurrency(target.getAttribute('data-currency')); return; }
  if (action === 'set-accent') { setAccent(target.getAttribute('data-accent-choice')); return; }
  if (action === 'set-theme') { setTheme(target.getAttribute('data-theme-choice')); return; }
  if (action === 'pick-photo') { pickProfilePhoto(); return; }
  if (action === 'remove-photo') { removeProfilePhoto(); return; }
  if (action === 'toggle-setting') { toggleSetting(target.getAttribute('data-key')); return; }
  if (action === 'enable-pin') { openPinDialog('set'); return; }
  if (action === 'change-pin') { openPinDialog('change'); return; }
  if (action === 'disable-pin') { openPinDialog('disable'); return; }
  if (action === 'lock-now') { lockNow(); return; }
  if (action === 'wipe-data') { wipeAllData(); return; }
  if (action === 'forgot-pin') { forgotPin(); return; }
  if (action === 'legal-tab') { renderLegalGate(target.getAttribute('data-doc') || 'terms'); return; }
  if (action === 'legal-accept') { acceptLegal(); return; }
  if (action === 'legal-decline') { declineLegal(); return; }
  if (action === 'open-legal') { openLegalDialog(target.getAttribute('data-doc') || 'terms', true); return; }
}

function initNavigation() {
  const nav = $('#nav');
  if (!nav) return;
  nav.addEventListener('click', ev => {
    const btn = ev.target.closest('[data-view]');
    if (!btn) return;
    setView(btn.getAttribute('data-view'));
  });
}

function openGlobalSearchJump() {
  ui.view = 'movements';
  ui.month = startOfMonth(todayDate());
  ui.movementScope = 'history';
  ui.accountFilter = 'all';
  ui.selectedDay = null;
  renderAll();
  document.title = 'Kubo — ' + VIEW_META.movements.title;
}
function initGlobalSearch() {
  const gs = $('#globalSearch');
  if (!gs) return;
  gs.addEventListener('input', () => {
    ui.search = gs.value;
    if (ui.view !== 'movements') {
      if (!gs.value.trim()) return;
      openGlobalSearchJump();
    } else {
      const t = $('#txSearch');
      if (t && t.value !== ui.search) t.value = ui.search;
      renderMovementsList();
    }
  });
  gs.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault();
    ui.search = gs.value;
    if (ui.view !== 'movements') openGlobalSearchJump();
    const t = $('#txSearch');
    if (t) {
      t.focus();
      try { t.setSelectionRange(t.value.length, t.value.length); } catch (_) {}
    }
  });
}

function boot() {
  applyAppearance();
  try {
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (mq) {
      const onSchemeChange = () => { if (state.settings.theme === 'auto') applyAppearance(); };
      if (mq.addEventListener) mq.addEventListener('change', onSchemeChange);
      else if (mq.addListener) mq.addListener(onSchemeChange);
    }
  } catch (_) {}
  initNavigation();
  initGlobalSearch();
  initSecurityUI();
  renderAll();
  applyPrivacy();
  if (securityEnabled()) lockApp(false);
  showLegalGateIfNeeded();
  document.title = legalAccepted()
    ? 'Kubo — ' + (VIEW_META[ui.view] ? VIEW_META[ui.view].title : 'Finanzas personales')
    : 'Kubo — Aviso legal';
  // API mínima para el menú nativo y para ocultar/mostrar la app.
  window.kubo = {
    lock: () => lockApp(false),
    save: () => saveState(),
    snapshot: () => { try { return JSON.stringify(state); } catch (_) { return 'null'; } },
    togglePrivacy,
    onAppHide: () => {
      if (state.settings.security.lockOnHide) lockApp(false);
      else privacyTemp(true);
    },
    onAppBlur: () => privacyTemp(true),
    onAppShow: () => { privacyTemp(false); markActivity(); }
  };
}

document.addEventListener('click', onActionClick);
document.addEventListener('click', ev => {
  if (!ui.quickOptionsOpen) return;
  const t = ev.target;
  if (t && t.closest && (t.closest('#quickOptions') || t.closest('#quickOptionsBtn'))) return;
  closeQuickOptions();
});
boot();
