/* ============================================================
   Kubo · presupuestos mensuales
   ============================================================ */
'use strict';

function renderBudgets(el) {
  const summary = budgetSummary(ui.month);
  const spent = summary.spent;
  let html = '<div class="summary-grid">' +
    '<div class="card metric"><div class="label">Presupuesto total</div><div class="value money">' + escapeHTML(formatMoney(summary.total)) + '</div><div class="sub">' + state.budgets.length + ' categorías con tope</div></div>' +
    '<div class="card metric"><div class="label">Gastado</div><div class="value money">' + escapeHTML(formatMoney(summary.used)) + '</div><div class="sub">En categorías con presupuesto</div></div>' +
    '<div class="card metric"><div class="label">Disponible</div><div class="value money ' + (summary.available < 0 ? 'negative' : 'positive') + '">' + escapeHTML(formatMoney(summary.available)) + '</div><div class="sub">' + escapeHTML(cap(monthLabel(ui.month))) + '</div></div>' +
    '</div>';
  if (!state.budgets.length) {
    html += emptyStateHTML('pie', 'Sin presupuestos', 'Define un tope mensual por categoría y compara tus gastos con tu plan.', '<button class="btn primary" data-action="new-budget">' + icon('plus', 'sm') + ' Crear presupuesto</button>');
    el.innerHTML = html;
    return;
  }
  html += '<div class="budget-grid">';
  const sorted = [...state.budgets].sort((a, b) => expenseCategories().indexOf(a.category) - expenseCategories().indexOf(b.category));
  for (const b of sorted) {
    const s = spent[b.category] || 0;
    const pct = b.limit > 0 ? (s / b.limit) * 100 : (s > 0 ? 100 : 0);
    const over = s > b.limit;
    const color = categoryColor(b.category);
    const soft = categorySoft(b.category, 'gasto');
    html += '<article class="card budget-card' + (over ? ' over' : '') + '">' +
      '<div class="budget-head"><div class="tx-icon" style="background:' + soft + ';color:' + color + '">' + icon(categoryIcon(b.category, 'gasto')) + '</div>' +
      '<h3>' + escapeHTML(b.category) + '</h3><span class="pct">' + Math.round(pct) + '%</span>' +
      '<div class="budget-actions"><button class="icon-action" data-action="edit-budget" data-cat="' + escapeHTML(b.category) + '" title="Editar presupuesto" aria-label="Editar presupuesto de ' + escapeHTML(b.category) + '">' + icon('edit', 'sm') + '</button>' +
      '<button class="icon-action danger" data-action="delete-budget" data-cat="' + escapeHTML(b.category) + '" title="Eliminar presupuesto" aria-label="Eliminar presupuesto de ' + escapeHTML(b.category) + '">' + icon('trash', 'sm') + '</button></div></div>' +
      '<div class="budget-amounts"><span class="spent money">' + escapeHTML(formatMoney(s)) + '</span><span class="limit">de ' + escapeHTML(formatMoney(b.limit)) + '</span></div>' +
      '<div class="progress' + (over ? ' over' : '') + '"><span style="width:' + Math.min(100, Math.max(0, pct)) + '%"></span></div>' +
      '<div class="budget-msg' + (over ? ' over' : '') + '"><span>' + (over ? 'Excedido por ' + escapeHTML(formatMoney(s - b.limit)) : 'Quedan ' + escapeHTML(formatMoney(b.limit - s))) + '</span><span>' + (over ? 'Revisa tus gastos' : Math.round(100 - pct) + '% libre') + '</span></div>' +
      '</article>';
  }
  html += '</div>';
  el.innerHTML = html;
}

function openBudgetDialog(category = '') {
  const existing = state.budgets.find(b => b.category === category);
  const currentLimit = existing ? existing.limit : '';
  const options = expenseCategories().map(c => '<option value="' + escapeHTML(c) + '"' + (c === category ? ' selected' : '') + '>' + escapeHTML(c) + (state.budgets.some(b => b.category === c) ? ' · ya tiene tope' : '') + '</option>').join('');
  openModal({
    title: existing ? 'Editar presupuesto' : 'Nuevo presupuesto',
    subtitle: 'El tope se aplica a todos los meses y se compara con tus gastos del mes activo.',
    submitLabel: existing ? 'Guardar cambios' : 'Crear presupuesto',
    body: '<div class="form-grid">' +
      '<div class="field"><label for="budgetCat">Categoría</label><select class="select" id="budgetCat" name="category">' + options + '</select></div>' +
      '<div class="field"><label for="budgetLimit">Tope mensual</label><div class="amount-input"><span class="currency-tag">' + escapeHTML(getCurrency().symbol) + '</span><input class="input" id="budgetLimit" name="limit" type="number" min="0.01" step="0.01" placeholder="0.00" value="' + escapeHTML(currentLimit) + '" required></div></div>' +
      '</div><p class="form-note">Puedes crear un tope por cada categoría de gasto. Si ya existe, se actualizará.</p>',
    onSubmit: fd => {
      const cat = String(fd.get('category') || '');
      const limit = toNum(fd.get('limit'));
      if (!expenseCategories().includes(cat)) return 'Selecciona una categoría válida.';
      if (!(limit > 0) || !Number.isFinite(limit)) return 'Escribe un tope mayor que cero.';
      const prev = state.budgets.find(b => b.category === cat);
      if (prev) prev.limit = Math.round(limit * 100) / 100;
      else state.budgets.push({ category: cat, limit: Math.round(limit * 100) / 100 });
      saveState();
      renderAll();
      showToast(prev ? 'Presupuesto actualizado' : 'Presupuesto creado');
      return true;
    }
  });
  const sel = $('#budgetCat');
  if (sel) {
    sel.addEventListener('change', () => {
      const b = state.budgets.find(x => x.category === sel.value);
      const input = $('#budgetLimit');
      if (input) input.value = b ? String(b.limit) : '';
    });
  }
}

async function deleteBudget(category) {
  const b = state.budgets.find(x => x.category === category);
  if (!b) return;
  const ok = await confirmDialog({
    title: 'Eliminar presupuesto',
    message: '¿Eliminar el tope de ' + category + ' de ' + formatMoney(b.limit) + '?',
    confirmLabel: 'Eliminar'
  });
  if (!ok) return;
  state.budgets = state.budgets.filter(x => x.category !== category);
  saveState();
  renderAll();
  showToast('Presupuesto eliminado');
}
