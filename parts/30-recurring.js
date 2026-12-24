/* ============================================================
   Kubo · pagos programados y calendario
   ============================================================ */
'use strict';

function creditEventTitle(o) {
  if (o.kind === 'cut') return 'Corte de ' + o.account.name + ' · día ' + o.day + ' de cada mes';
  if (o.kind === 'pay') return 'Pago de ' + o.account.name + ' · día ' + o.day + ' de cada mes';
  return '';
}
function creditEventCardHTML(o) {
  const isPay = o.kind === 'pay';
  const acc = o.account;
  const color = isPay ? 'var(--acc-azul)' : 'var(--amber)';
  const soft = isPay ? 'var(--acc-azul-soft)' : 'var(--amber-soft)';
  return '<div class="pay-card credit-event ' + o.kind + '" data-kind="' + o.kind + '" data-account-id="' + escapeHTML(acc.id) + '">' +
    '<div class="tx-icon" style="background:' + soft + ';color:' + color + '">' + icon('card') + '</div>' +
    '<div class="tx-main"><div class="tx-title"><span>' + escapeHTML((isPay ? 'Pago de ' : 'Corte de ') + acc.name) + '</span> <span class="badge ' + (isPay ? 'cardpay' : 'cut') + '">' + (isPay ? 'Pago de tarjeta' : 'Corte') + '</span></div>' +
    '<div class="pay-meta">Tarjeta de crédito · día ' + o.day + ' de cada mes</div></div>' +
    '<button type="button" class="icon-action" data-action="edit-account" data-id="' + escapeHTML(acc.id) + '" title="Editar tarjeta" aria-label="Editar ' + escapeHTML(acc.name) + '">' + icon('edit', 'sm') + '</button>' +
    '</div>';
}
/* ---------- vincular pagos programados con el Calendario de Apple (EventKit) ---------- */
function nextRecurringDate(r, fromDate) {
  const raw = fromDate || todayDate();
  const from = new Date(raw.getFullYear(), raw.getMonth(), raw.getDate());
  const day = Math.max(1, Math.min(31, Math.round(Number(r && r.day) || 1)));
  if (r && r.frequency === 'anual') {
    const monthIdx = clamp((Number(r.month) || 1) - 1, 0, 11);
    let year = from.getFullYear();
    let d = new Date(year, monthIdx, clampDayToMonth(year, monthIdx, day));
    if (d < from) {
      year += 1;
      d = new Date(year, monthIdx, clampDayToMonth(year, monthIdx, day));
    }
    return d;
  }
  let year = from.getFullYear();
  let month = from.getMonth();
  for (let i = 0; i < 2; i++) {
    const d = new Date(year, month, clampDayToMonth(year, month, day));
    if (d >= from) return d;
    month += 1;
    if (month > 11) { month = 0; year += 1; }
  }
  return new Date(year, month, clampDayToMonth(year, month, day));
}
function recurringCalendarEvents(r, fromDate) {
  const start = nextRecurringDate(r, fromDate);
  const day = Math.max(1, Math.min(31, Math.round(Number(r && r.day) || 1)));
  const monthly = !(r && r.frequency === 'anual');
  const monthIdx = clamp((Number(r && r.month) || 1) - 1, 0, 11);
  const eachMonth = monthly && day > 28;
  const eachYear = !monthly && monthIdx === 1 && day > 28;
  if (!eachMonth && !eachYear) {
    return [{
      date: start,
      recurrence: monthly
        ? { frequency: 'monthly', dayOfMonth: day }
        : { frequency: 'yearly', month: monthIdx + 1, dayOfMonth: day }
    }];
  }
  const out = [];
  if (eachMonth) {
    for (let i = 0; i < 24; i++) {
      const m = new Date(start.getFullYear(), start.getMonth() + i, 1);
      out.push({ date: new Date(m.getFullYear(), m.getMonth(), clampDayToMonth(m.getFullYear(), m.getMonth(), day)), recurrence: null });
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const y = start.getFullYear() + i;
      out.push({ date: new Date(y, 1, clampDayToMonth(y, 1, day)), recurrence: null });
    }
  }
  return out;
}
function recurringCalendarNotes(r) {
  const day = Math.max(1, Math.min(31, Math.round(Number(r.day) || 1)));
  return [
    'Pago programado: ' + r.name,
    'Monto: ' + formatMoney(r.amount),
    'Cuenta: ' + accountName(r.accountId),
    'Categoría: ' + r.category,
    r.frequency === 'anual'
      ? 'Frecuencia: anual (mes ' + (Number(r.month) || 1) + ', día ' + day + ')'
      : 'Frecuencia: mensual (día ' + day + ')',
    'Si el día no existe en el mes, se usa el último día.',
    'Creado desde Kubo'
  ].join('\n');
}
function recurringCalendarItem(r, options) {
  const opts = options || {};
  return {
    recurringId: r.id,
    eventIds: Array.isArray(r.calendarEventIds) ? r.calendarEventIds.slice(0, 60) : [],
    title: 'Pago programado: ' + r.name,
    notes: recurringCalendarNotes(r),
    events: recurringCalendarEvents(r, opts.from || todayDate()).map(ev => ({
      date: ymd(ev.date),
      hour: 9,
      minute: 0,
      durationMinutes: 30,
      recurrence: ev.recurrence || null
    }))
  };
}
function recurringInCalendar(r) {
  return !!(r && Array.isArray(r.calendarEventIds) && r.calendarEventIds.length > 0);
}
function recurringCalendarRemoveItem(r) {
  return {
    recurringId: r.id,
    eventIds: Array.isArray(r.calendarEventIds) ? r.calendarEventIds.slice(0, 60) : []
  };
}

/* ---------- puente nativo: crear, actualizar y quitar eventos con EventKit ---------- */
const calendarRequests = {};
let calendarSeq = 0;
function requestCalendarSync(action, items) {
  return new Promise((resolve, reject) => {
    if (typeof window.__KUBO_CALENDAR_SYNC__ === 'function') {
      Promise.resolve().then(() => window.__KUBO_CALENDAR_SYNC__(action, items)).then(result => {
        if (result === false) reject(new Error('No se pudo actualizar el Calendario de Apple.'));
        else if (result && result.ok === false) reject(new Error(result.error || 'No se pudo actualizar el Calendario de Apple.'));
        else resolve(result && Array.isArray(result.results) ? result.results : (Array.isArray(result) ? result : []));
      }, err => reject(new Error(err && err.message ? err.message : 'No se pudo actualizar el Calendario de Apple.')));
      return;
    }
    if (!IS_NATIVE || !NATIVE_BRIDGE) {
      reject(new Error('La vinculación con el Calendario de Apple solo está disponible en la app de macOS.'));
      return;
    }
    const id = 'calendar-' + (++calendarSeq);
    const timer = setTimeout(() => {
      if (!calendarRequests[id]) return;
      delete calendarRequests[id];
      reject(new Error('Calendario tardó demasiado en responder.'));
    }, 20000);
    calendarRequests[id] = { resolve, reject, timer };
    if (!nativePost({ type: 'calendar-sync', id, action, items })) {
      clearTimeout(timer);
      delete calendarRequests[id];
      reject(new Error('No se pudo contactar con el Calendario de Apple.'));
    }
  });
}
function onCalendarResult(id, payload) {
  const pending = calendarRequests[String(id)];
  if (!pending) return;
  clearTimeout(pending.timer);
  delete calendarRequests[String(id)];
  if (payload && payload.ok) pending.resolve(Array.isArray(payload.results) ? payload.results : []);
  else pending.reject(new Error(payload && payload.error ? payload.error : 'No se pudo actualizar el Calendario de Apple.'));
}
window.__KUBO_CALENDAR_RESULT__ = onCalendarResult;

async function syncRecurringsToCalendar(ids) {
  const list = (Array.isArray(ids) ? ids : [ids]).map(id => state.recurrings.find(r => r.id === id)).filter(Boolean);
  if (!list.length) return false;
  const wasLinked = list.some(r => recurringInCalendar(r));
  const items = list.map(r => recurringCalendarItem(r));
  try {
    const results = await requestCalendarSync('save', items);
    const byId = {};
    for (const res of results) if (res && typeof res.recurringId === 'string') byId[res.recurringId] = res;
    const failed = [];
    for (const r of list) {
      const res = byId[r.id];
      if (res && !res.error) {
        r.calendarEventIds = Array.isArray(res.eventIds) ? res.eventIds.filter(x => typeof x === 'string' && x).slice(0, 60) : [];
        if (!r.calendarEventIds.length) failed.push(r.name + ': Calendario no devolvió el evento');
      } else {
        r.calendarEventIds = [];
        failed.push(r.name + ': ' + (res && res.error ? res.error : 'No se pudo crear el evento'));
      }
    }
    saveState();
    renderAll();
    if (failed.length) {
      showToast('No se pudo completar la vinculación con Calendario: ' + failed.join(' · '), 'error');
      return false;
    }
    if (list.length === 1) {
      showToast('«' + list[0].name + '» ' + (wasLinked ? 'actualizado' : 'añadido') + ' en el Calendario de Apple');
    } else {
      showToast(list.length + ' pagos programados ' + (wasLinked ? 'sincronizados' : 'añadidos') + ' en el Calendario de Apple');
    }
    return true;
  } catch (err) {
    showToast(err && err.message ? err.message : 'No se pudo actualizar el Calendario de Apple.', 'error');
    return false;
  }
}
async function addRecurringToCalendar(id) {
  return syncRecurringsToCalendar([id]);
}
async function addAllRecurringsToCalendar() {
  if (!state.recurrings.length) {
    showToast('No hay pagos programados para añadir.', 'error');
    return false;
  }
  return syncRecurringsToCalendar(state.recurrings.map(r => r.id));
}
async function removeRecurringFromCalendar(id) {
  const r = state.recurrings.find(x => x.id === id);
  if (!r || !recurringInCalendar(r)) return false;
  try {
    await requestCalendarSync('remove', [recurringCalendarRemoveItem(r)]);
    r.calendarEventIds = [];
    saveState();
    renderAll();
    showToast('«' + r.name + '» quitado del Calendario de Apple');
    return true;
  } catch (err) {
    showToast(err && err.message ? err.message : 'No se pudo quitar del Calendario de Apple.', 'error');
    return false;
  }
}
async function detachAllCalendarEvents() {
  const linked = state.recurrings.filter(r => recurringInCalendar(r));
  if (!linked.length) return;
  try { await requestCalendarSync('remove', linked.map(r => recurringCalendarRemoveItem(r))); } catch (_) {}
}

function renderRecurring(el) {
  const summary = pendingSummary();
  const occ = occurrencesForMonth(ui.month).map(o => Object.assign({ kind: 'recurring' }, o));
  const cardEvents = creditEventsForMonth(ui.month);
  const allEvents = occ.concat(cardEvents).sort((a, b) => a.date.localeCompare(b.date));
  const hasCreditDates = state.accounts.some(a => a && a.type === 'credito' && (creditStatementDay(a) || creditPaymentDay(a)));
  const byDate = {};
  for (const o of allEvents) {
    if (!byDate[o.date]) byDate[o.date] = [];
    byDate[o.date].push(o);
  }
  let html = '<div class="summary-tiles">' +
    '<div class="card tile"><div class="label">Este mes</div><div class="value money' + (summary.thisMonth > 0 ? ' pending' : '') + '">' + escapeHTML(formatMoney(summary.thisMonth)) + '</div></div>' +
    '<div class="card tile"><div class="label">Esta semana</div><div class="value money' + (summary.thisWeek > 0 ? ' pending' : '') + '">' + escapeHTML(formatMoney(summary.thisWeek)) + '</div></div>' +
    '<div class="card tile"><div class="label">Próxima semana</div><div class="value money' + (summary.nextWeek > 0 ? ' pending' : '') + '">' + escapeHTML(formatMoney(summary.nextWeek)) + '</div></div>' +
    '<div class="card tile"><div class="label">Mes siguiente</div><div class="value money' + (summary.nextMonth > 0 ? ' pending' : '') + '">' + escapeHTML(formatMoney(summary.nextMonth)) + '</div></div>' +
    '</div>';
  if (!state.recurrings.length && !hasCreditDates) {
    html += emptyStateHTML('calendar', 'Sin pagos programados', 'Agrega renta, servicios o suscripciones, o define fecha de corte y pago en tu tarjeta de crédito para verlos en el calendario y recordar sus vencimientos.', '<button class="btn primary" data-action="new-recurring">' + icon('plus', 'sm') + ' Agregar pago</button>');
    el.innerHTML = html;
    return;
  }
  const legend = 'Rojo: pendiente · Verde: pagado' + (hasCreditDates ? ' · Ámbar: corte · Azul: pago de tarjeta' : '');
  const linkedCount = state.recurrings.filter(recurringInCalendar).length;
  const allCalendarBtn = state.recurrings.length
    ? '<button type="button" class="btn small" data-action="add-all-to-calendar">' + icon('calendar', 'sm') + (linkedCount ? ' Sincronizar con Calendario' : ' Añadir todos a Calendario') + '</button>'
    : '';
  html += '<div class="calendar-card card"><div class="calendar-head"><h2>' + escapeHTML(cap(monthLabel(ui.month))) + '</h2><div class="calendar-tools"><span class="hint">' + escapeHTML(legend) + '</span>' + allCalendarBtn + '</div></div>' +
    '<div class="calendar-weekdays">' + WEEKDAYS_SHORT.map(d => '<span>' + d + '</span>').join('') + '</div><div class="calendar-grid">';
  const first = new Date(ui.month.getFullYear(), ui.month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const totalDays = daysInMonth(ui.month.getFullYear(), ui.month.getMonth());
  const cells = Math.ceil((offset + totalDays) / 7) * 7;
  const todayStr = ymd(todayDate());
  for (let i = 0; i < cells; i++) {
    const dayNum = i - offset + 1;
    if (dayNum < 1 || dayNum > totalDays) { html += '<div class="cal-day other" aria-hidden="true"></div>'; continue; }
    const d = new Date(ui.month.getFullYear(), ui.month.getMonth(), dayNum);
    const ds = ymd(d);
    const list = byDate[ds] || [];
    const recList = list.filter(o => o.kind === 'recurring');
    const cardList = list.filter(o => o.kind !== 'recurring');
    const total = recList.reduce((s, o) => s + (Number(o.r.amount) || 0), 0);
    const allPaid = recList.length > 0 && recList.every(o => o.status.key === 'paid');
    const cls = ['cal-day'];
    if (ds === todayStr) cls.push('today');
    if (ui.selectedDay === ds) cls.push('selected');
    if (list.length) cls.push('has');
    const title = list.map(o => o.kind === 'recurring' ? o.r.name + ': ' + formatMoney(o.r.amount) + ' · ' + o.status.label : creditEventTitle(o)).join('\n');
    let inner = '';
    if (recList.length) {
      inner += '<span class="damt ' + (allPaid ? 'paid' : 'pending') + '">' + escapeHTML(formatCompact(total)) + '</span>';
    } else if (cardList.length) {
      const hasPay = cardList.some(o => o.kind === 'pay');
      const hasCut = cardList.some(o => o.kind === 'cut');
      const label = hasCut && hasPay ? 'Corte · Pago' : hasCut ? 'Corte' : 'Pago';
      inner += '<span class="damt ' + (hasPay && !hasCut ? 'pay' : 'cut') + '">' + label + '</span>';
    }
    if (list.length) {
      inner += '<span class="dots">' + list.map(o => {
        if (o.kind === 'recurring') return '<i class="dot ' + (o.status.key === 'paid' ? 'paid' : '') + '"></i>';
        return '<i class="dot ' + o.kind + '"></i>';
      }).join('') + '</span>';
    }
    html += '<button type="button" class="' + cls.join(' ') + '" data-action="select-day" data-date="' + ds + '" title="' + escapeHTML(title) + '">' +
      '<span class="dnum">' + dayNum + '</span>' + inner +
      '</button>';
  }
  html += '</div></div>';
  if (ui.selectedDay) {
    html += '<div class="chip-row" style="margin-top:16px"><span class="chip">' + icon('calendar', 'sm') + ' Pagos del ' + escapeHTML(shortDate(ui.selectedDay)) + ' <button data-action="clear-day" aria-label="Quitar filtro">' + icon('x', 'sm') + '</button></span></div>';
  }
  const listOcc = ui.selectedDay ? allEvents.filter(o => o.date === ui.selectedDay) : allEvents;
  if (!listOcc.length) {
    html += emptyStateHTML('calendar', ui.selectedDay ? 'Sin pagos ese día' : 'Sin pagos este mes', ui.selectedDay ? 'Selecciona otro día o quita el filtro.' : 'No hay vencimientos programados en ' + monthLabel(ui.month) + '.');
  } else {
    const groups = {};
    for (const o of listOcc) {
      if (!groups[o.date]) groups[o.date] = [];
      groups[o.date].push(o);
    }
    html += '<div class="pay-groups" style="margin-top:18px">';
    for (const date of Object.keys(groups).sort()) {
      const d = parseYMD(date);
      const items = groups[date];
      html += '<section><div class="pay-date-head"><span class="big">' + d.getDate() + '</span><div><div class="dow">' + escapeHTML(weekdayName(d)) + '</div><div class="dow" style="margin-top:2px;color:var(--ink-3)">' + escapeHTML(MONTHS[d.getMonth()]) + '</div></div><span class="rel">' + escapeHTML(relativeDayLabel(date)) + '</span></div><div class="card">';
      for (const o of items) {
        if (o.kind !== 'recurring') {
          html += creditEventCardHTML(o);
          continue;
        }
        const r = o.r;
        const color = categoryColor(r.category);
        const soft = categorySoft(r.category, 'gasto');
        const status = o.status;
        html += '<div class="pay-card"><div class="tx-icon" style="background:' + soft + ';color:' + color + '">' + icon(categoryIcon(r.category, 'gasto')) + '</div>' +
          '<div class="tx-main"><div class="tx-title">' + escapeHTML(r.name) + ' ' + typeBadge(status) + '</div>' +
          '<div class="pay-meta">' + escapeHTML(r.category) + ' · ' + escapeHTML(accountName(r.accountId)) + ' <span class="badge freq">' + (r.frequency === 'anual' ? 'Anual' : 'Mensual') + '</span></div></div>' +
          '<div class="pay-amount money">' + escapeHTML(formatMoney(r.amount)) + '</div>' +
          (status.key === 'paid' ? '<span class="badge paid">' + icon('check', 'sm') + ' Pagado</span>' : '<button class="btn small primary" data-action="mark-paid" data-id="' + escapeHTML(r.id) + '" data-date="' + escapeHTML(o.date) + '">' + icon('check', 'sm') + ' Marcar pagado</button>') +
          '<button type="button" class="icon-action" data-action="edit-recurring" data-id="' + escapeHTML(r.id) + '" title="Editar pago programado" aria-label="Editar ' + escapeHTML(r.name) + '">' + icon('edit', 'sm') + '</button>' +
          (recurringInCalendar(r)
            ? '<button type="button" class="icon-action calendar-linked" data-action="add-to-calendar" data-id="' + escapeHTML(r.id) + '" title="Actualizar en Calendario de Apple" aria-label="Actualizar ' + escapeHTML(r.name) + ' en el Calendario de Apple">' + icon('calendar-check', 'sm') + '</button>' +
              '<button type="button" class="icon-action" data-action="remove-from-calendar" data-id="' + escapeHTML(r.id) + '" title="Quitar de Calendario de Apple" aria-label="Quitar ' + escapeHTML(r.name) + ' del Calendario de Apple">' + icon('calendar-x', 'sm') + '</button>'
            : '<button type="button" class="icon-action" data-action="add-to-calendar" data-id="' + escapeHTML(r.id) + '" title="Añadir a Calendario de Apple" aria-label="Añadir ' + escapeHTML(r.name) + ' al Calendario de Apple">' + icon('calendar', 'sm') + '</button>') +
          '<button class="icon-action danger" data-action="delete-recurring" data-id="' + escapeHTML(r.id) + '" title="Eliminar pago programado" aria-label="Eliminar ' + escapeHTML(r.name) + '">' + icon('trash', 'sm') + '</button>' +
          '</div>';
      }
      html += '</div></section>';
    }
    html += '</div>';
  }
  el.innerHTML = html;
}

function openRecurringDialog(id = '') {
  if (!state.accounts.length) {
    showToast('Primero agrega una cuenta para programar pagos.', 'error');
    openAccountDialog();
    return;
  }
  const existing = id ? state.recurrings.find(r => r.id === id) : null;
  if (id && !existing) return;
  const now = todayDate();
  const freqSel = existing ? existing.frequency : 'mensual';
  const daySel = existing ? existing.day : Math.min(now.getDate(), 28);
  const monthSel = existing ? existing.month : now.getMonth() + 1;
  const accountSel = existing ? existing.accountId : '';
  const catSel = existing && expenseCategories().includes(existing.category) ? existing.category : 'Servicios';
  openModal({
    title: existing ? 'Editar pago programado' : 'Nuevo pago programado',
    subtitle: 'Kubo usará el último día del mes cuando la fecha no exista (por ejemplo, el 31 en febrero).',
    submitLabel: existing ? 'Guardar cambios' : 'Programar pago',
    wide: true,
    body: '<div class="form-grid">' +
      '<div class="field span-2"><label for="recName">Nombre</label><input class="input" id="recName" name="name" maxlength="60" placeholder="Ej. Renta, Internet, Netflix" value="' + escapeHTML(existing ? existing.name : '') + '" required></div>' +
      amountField('recAmount', 'Monto', existing ? existing.amount : '') +
      '<div class="field"><label for="recFreq">Frecuencia</label><select class="select" id="recFreq" name="frequency"><option value="mensual"' + (freqSel === 'mensual' ? ' selected' : '') + '>Mensual</option><option value="anual"' + (freqSel === 'anual' ? ' selected' : '') + '>Anual</option></select></div>' +
      '<div class="field"><label for="recDay">Día del mes</label><input class="input" id="recDay" name="day" type="number" min="1" max="31" step="1" value="' + daySel + '" required><span class="hint">Si el mes es más corto, se usa su último día.</span></div>' +
      '<div class="field" id="recMonthWrap"' + (freqSel === 'anual' ? '' : ' hidden') + '><label for="recMonth">Mes (anual)</label><select class="select" id="recMonth" name="month">' + MONTHS.map((m, i) => '<option value="' + (i + 1) + '"' + (i + 1 === monthSel ? ' selected' : '') + '>' + escapeHTML(cap(m)) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="recAccount">Cuenta</label><select class="select" id="recAccount" name="account">' + accountOptions(accountSel, true) + '</select></div>' +
      '<div class="field"><label for="recCategory">Categoría</label><select class="select" id="recCategory" name="category">' + categoryOptions('gasto', catSel) + '</select></div>' +
      '</div>',
    onSubmit: fd => {
      const name = String(fd.get('name') || '').trim();
      const amount = toNum(fd.get('recAmount'));
      const frequency = String(fd.get('frequency') || 'mensual') === 'anual' ? 'anual' : 'mensual';
      const day = Math.round(toNum(fd.get('day')));
      const month = Math.round(toNum(fd.get('month')));
      const accountId = String(fd.get('account') || '');
      const category = String(fd.get('category') || '');
      if (!name) return 'Escribe un nombre para el pago.';
      if (!(amount > 0) || !Number.isFinite(amount)) return 'Escribe un monto mayor que cero.';
      if (!(day >= 1 && day <= 31)) return 'El día debe estar entre 1 y 31.';
      if (frequency === 'anual' && !(month >= 1 && month <= 12)) return 'Selecciona un mes válido.';
      if (!accountById(accountId)) return 'Selecciona una cuenta válida.';
      if (!expenseCategories().includes(category)) return 'Selecciona una categoría válida.';
      let r;
      if (existing) {
        r = existing;
        r.name = name;
        r.amount = Math.round(amount * 100) / 100;
        r.frequency = frequency;
        r.day = day;
        r.month = frequency === 'anual' ? month : (Number(r.month) || now.getMonth() + 1);
        r.accountId = accountId;
        r.category = category;
      } else {
        r = {
          id: uid('rec'), name, amount: Math.round(amount * 100) / 100,
          frequency, day, month: frequency === 'anual' ? month : now.getMonth() + 1,
          accountId, category, calendarEventIds: []
        };
        state.recurrings.push(r);
      }
      saveState();
      renderAll();
      if (existing && recurringInCalendar(r)) {
        syncRecurringsToCalendar([r.id]);
      } else {
        showToast(existing ? 'Pago programado actualizado' : 'Pago programado');
      }
      return true;
    }
  });
  const freq = $('#recFreq');
  if (freq) freq.addEventListener('change', () => {
    const wrap = $('#recMonthWrap');
    if (wrap) wrap.hidden = freq.value !== 'anual';
  });
}

async function markRecurringPaid(id, dateStr) {
  const r = state.recurrings.find(x => x.id === id);
  if (!r) return;
  const due = parseYMD(dateStr);
  if (!due) return;
  if (recurringPaidInMonth(r, due.getFullYear(), due.getMonth())) {
    showToast('Este pago ya está marcado como pagado.');
    renderAll();
    return;
  }
  const acc = accountById(r.accountId) || state.accounts[0];
  if (!acc) { showToast('La cuenta del pago ya no existe.', 'error'); return; }
  state.transactions.push({
    id: uid('tx'), type: 'gasto', amount: Number(r.amount) || 0, accountId: acc.id,
    toAccountId: '', category: r.category, date: dateStr, note: r.name, recurringId: r.id
  });
  saveState();
  renderAll();
  showToast('Pago registrado como gasto');
}

async function deleteRecurring(id) {
  const r = state.recurrings.find(x => x.id === id);
  if (!r) return;
  const linked = recurringInCalendar(r);
  const ok = await confirmDialog({
    title: 'Eliminar pago programado',
    message: '¿Eliminar «' + r.name + '»?' + (linked ? ' También se quitará del Calendario de Apple.' : '') + ' Los gastos ya registrados se conservarán.',
    confirmLabel: 'Eliminar'
  });
  if (!ok) return;
  let calendarWarning = '';
  if (linked) {
    try { await requestCalendarSync('remove', [recurringCalendarRemoveItem(r)]); }
    catch (err) { calendarWarning = err && err.message ? err.message : 'No se pudo quitar del Calendario de Apple.'; }
  }
  state.recurrings = state.recurrings.filter(x => x.id !== id);
  saveState();
  renderAll();
  if (calendarWarning) showToast('Pago eliminado; no se pudo quitar del Calendario de Apple: ' + calendarWarning, 'error');
  else showToast('Pago programado eliminado');
}
