/* ============================================================
   Kubo · ajustes, seguridad con PIN y pantalla de bloqueo
   ============================================================ */
'use strict';

let failedUnlocks = 0;
let lockCooldownUntil = 0;
let unlockBusy = false;

const PROFILE_PHOTO_SIDE = 256;
const PROFILE_PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function fileToProfilePhoto(file) {
  if (!file) throw new Error('No se seleccionó ninguna imagen.');
  if (PROFILE_PHOTO_TYPES.indexOf(String(file.type || '').toLowerCase()) === -1) {
    throw new Error('Formato no compatible. Usa JPG, PNG, WebP o GIF.');
  }
  if (file.size > 15 * 1024 * 1024) throw new Error('La imagen es demasiado grande (máximo 15 MB).');
  const img = await loadImageFromFile(file);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const side = Math.min(w, h);
  if (!side) throw new Error('La imagen no es válida.');
  const out = PROFILE_PHOTO_SIDE;
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) throw new Error('No se pudo procesar la imagen.');
  ctx2d.fillStyle = '#ffffff';
  ctx2d.fillRect(0, 0, out, out);
  ctx2d.imageSmoothingEnabled = true;
  ctx2d.imageSmoothingQuality = 'high';
  ctx2d.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, out, out);
  for (const quality of [0.86, 0.74, 0.62, 0.5]) {
    const data = canvas.toDataURL('image/jpeg', quality);
    if (validProfilePhoto(data)) return data;
  }
  throw new Error('No se pudo guardar la foto. Prueba con otra imagen.');
}

async function fileToAccountLogo(file) {
  return fileToProfilePhoto(file);
}

function refreshSettingsProfile() {
  const prev = $('#avatarPreview');
  if (prev) prev.innerHTML = profilePhotoHTML();
  const has = validProfilePhoto(state.settings.profilePhoto);
  const label = $('#profilePickLabel');
  if (label) label.textContent = has ? 'Cambiar foto' : 'Elegir foto';
  const remove = $('#profileRemoveBtn');
  if (remove) remove.hidden = !has;
  refreshMoneyPreview();
}

function pickProfilePhoto() {
  const input = $('#profileInput');
  if (input) input.click();
}

function removeProfilePhoto() {
  if (!state.settings.profilePhoto) return;
  state.settings.profilePhoto = '';
  saveState();
  renderProfileMarks();
  refreshSettingsProfile();
  showToast('Foto de perfil quitada');
}

function setAccent(key) {
  if (!ACCENTS[key]) return;
  state.settings.accent = key;
  saveState();
  applyAppearance();
  $$('.accent-opt').forEach(btn => {
    const active = btn.getAttribute('data-accent-choice') === key;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  syncQuickOptions();
  showToast('Color de acento: ' + ACCENTS[key].label);
}

function setTheme(key) {
  if (!THEMES[key]) return;
  state.settings.theme = key;
  saveState();
  applyAppearance();
  $$('.theme-opt').forEach(btn => {
    const active = btn.getAttribute('data-theme-choice') === key;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  syncQuickOptions();
  showToast('Tema: ' + THEMES[key].label);
}

const SETTINGS_PAGES = {
  main: { title: 'Ajustes', sub: 'Perfil, apariencia, privacidad y seguridad de Kubo.' },
  nav: { title: 'Barra de navegación', sub: 'Elige qué pestañas aparecen en la barra inferior.' },
  top: { title: 'Parte superior de las pantallas', sub: 'Controla la cabecera de cuenta y las tarjetas de resumen.' },
  amounts: { title: 'Cantidades', sub: 'Formato, color y signos de los importes.' },
  txrows: { title: 'Filas de transacción', sub: 'Qué información muestran los movimientos.' },
  txfields: { title: 'Campos de transacción', sub: 'Opciones al registrar un movimiento.' },
  categories: { title: 'Categorías', sub: 'Añade o elimina categorías de gastos e ingresos.' }
};
const NAV_TAB_INFO = [
  ['accounts', 'Cuentas', 'wallet', '#0ea5e9'],
  ['movements', 'Movimientos', 'list', '#f97316'],
  ['budgets', 'Presupuestos', 'pie', '#10b981'],
  ['recurring', 'Pagos programados', 'calendar', '#ef4444'],
  ['reports', 'Informes', 'chart', '#8b5cf6']
];

function srowNavHTML(opts) {
  return '<button type="button" class="srow" ' + opts.attrs + '>' +
    '<span class="srow-icon" style="--si:' + opts.color + '">' + icon(opts.icon, 'sm') + '</span>' +
    '<span class="srow-main"><span class="srow-title">' + escapeHTML(opts.title) + '</span>' +
    (opts.desc ? '<span class="srow-desc">' + escapeHTML(opts.desc) + '</span>' : '') + '</span>' +
    '<svg class="srow-chevron icon sm" aria-hidden="true"><use href="#i-right"/></svg></button>';
}

function srowSwitchHTML(title, desc, iconName, color, checked, attrs) {
  return '<div class="srow"><span class="srow-icon" style="--si:' + color + '">' + icon(iconName, 'sm') + '</span>' +
    '<span class="srow-main"><span class="srow-title">' + escapeHTML(title) + '</span>' +
    (desc ? '<span class="srow-desc">' + escapeHTML(desc) + '</span>' : '') + '</span>' +
    '<button type="button" class="switch" role="switch" aria-checked="' + (checked ? 'true' : 'false') + '" aria-label="' + escapeHTML(title) + '" ' + attrs + '></button></div>';
}

function settingsBackHTML() {
  return '<button type="button" class="settings-back" data-action="open-settings-page" data-page="main">' + icon('left', 'sm') + ' Ajustes</button>';
}

function settingsPageHeadHTML(key) {
  const meta = SETTINGS_PAGES[key] || SETTINGS_PAGES.main;
  return '<div class="settings-page-head"><h3>' + escapeHTML(meta.title) + '</h3><p>' + escapeHTML(meta.sub) + '</p></div>';
}

function categoryRowHTML(type, name, custom) {
  const txType = type === 'income' ? 'ingreso' : 'gasto';
  return '<div class="category-row" style="--cat-color:' + categoryColor(name) + ';--cat-soft:' + categorySoft(name, txType) + '">' +
    '<span class="category-dot">' + icon(categoryIcon(name, txType), 'sm') + '</span>' +
    '<span class="category-name">' + escapeHTML(name) + '</span>' +
    (custom
      ? '<span class="category-badge">Personalizada</span><button type="button" class="icon-action danger" data-action="delete-category" data-type="' + type + '" data-name="' + escapeHTML(name) + '" title="Eliminar categoría" aria-label="Eliminar categoría ' + escapeHTML(name) + '">' + icon('trash', 'sm') + '</button>'
      : '<span class="category-badge">Base</span>') +
    '</div>';
}

function settingsCategoriesBlockHTML(type, title, baseList, customList) {
  const isIncome = type === 'income';
  const inputId = isIncome ? 'newCategoryIncome' : 'newCategoryExpense';
  const placeholder = 'Nueva categoría de ' + (isIncome ? 'ingreso' : 'gasto');
  const rows = baseList.map(c => categoryRowHTML(type, c, false)).concat(customList.map(c => categoryRowHTML(type, c, true))).join('');
  return '<div class="settings-group-label">' + escapeHTML(title) + '</div>' +
    '<div class="category-add"><input class="input" id="' + inputId + '" type="text" maxlength="30" placeholder="' + placeholder + '" aria-label="' + placeholder + '">' +
    '<button type="button" class="btn small primary" data-action="add-category" data-type="' + type + '">' + icon('plus', 'sm') + ' Agregar</button></div>' +
    '<div class="category-list">' + rows + '</div>';
}

function settingsSubpageHTML(key) {
  const head = settingsBackHTML() + settingsPageHeadHTML(key);
  if (key === 'nav') {
    const vis = navPrefs();
    return head + '<div class="settings-card">' + NAV_TAB_INFO.map(([tab, label, ic, color]) =>
      srowSwitchHTML(label, 'Mostrar la pestaña ' + label + ' en la barra inferior.', ic, color, vis[tab], 'data-action="toggle-pref" data-group="nav" data-key="' + tab + '"')
    ).join('') + '</div>' +
      '<p class="settings-inline-note">Debe quedar al menos una pestaña visible. Si ocultas la pestaña en la que estás, Kubo te llevará a la primera disponible.</p>';
  }
  if (key === 'top') {
    return head + '<div class="settings-card">' +
      srowSwitchHTML('Cabecera de cuenta a color', 'Usa el color de la cuenta en el panel superior de la cuenta seleccionada.', 'image', '#0ea5e9', prefOn('topScreens', 'colored', true), 'data-action="toggle-pref" data-group="topScreens" data-key="colored"') +
      srowSwitchHTML('Tarjetas de resumen', 'Muestra las tarjetas de resumen encima del detalle de la cuenta.', 'pie', '#10b981', prefOn('topScreens', 'summary', true), 'data-action="toggle-pref" data-group="topScreens" data-key="summary"') +
      '</div>';
  }
  if (key === 'amounts') {
    return head + '<div class="settings-card">' +
      srowSwitchHTML('Mostrar decimales', 'Muestra dos decimales en todos los importes.', 'cash', '#10b981', prefOn('amounts', 'decimals', true), 'data-action="toggle-pref" data-group="amounts" data-key="decimals"') +
      srowSwitchHTML('Colores en los importes', 'Colorea gastos, ingresos y variaciones.', 'pie', '#ec4899', prefOn('amounts', 'colors', true), 'data-action="toggle-pref" data-group="amounts" data-key="colors"') +
      srowSwitchHTML('Signos + y −', 'Añade el signo delante de gastos e ingresos en las listas.', 'plus', '#6366f1', prefOn('amounts', 'signs', true), 'data-action="toggle-pref" data-group="amounts" data-key="signs"') +
      '</div>' +
      '<p class="settings-inline-note" id="amountsPreview">Ejemplo: ' + escapeHTML(formatMoney(1234.5)) + '</p>';
  }
  if (key === 'txrows') {
    const group = prefValue('txRows', 'group', 'month') === 'day' ? 'day' : 'month';
    return head + '<div class="settings-card">' +
      '<div class="srow"><span class="srow-icon" style="--si:#f97316">' + icon('calendar', 'sm') + '</span>' +
      '<span class="srow-main"><span class="srow-title">Agrupar movimientos</span><span class="srow-desc">Por mes o por día.</span></span>' +
      '<span class="srow-control"><div class="font-seg" role="group" aria-label="Agrupar movimientos">' +
      '<button type="button" class="seg-opt' + (group === 'month' ? ' active' : '') + '" data-action="set-tx-group" data-value="month" aria-pressed="' + (group === 'month' ? 'true' : 'false') + '">Mes</button>' +
      '<button type="button" class="seg-opt' + (group === 'day' ? ' active' : '') + '" data-action="set-tx-group" data-value="day" aria-pressed="' + (group === 'day' ? 'true' : 'false') + '">Día</button>' +
      '</div></span></div>' +
      srowSwitchHTML('Iconos de categoría', 'Muestra el icono de color junto a cada movimiento.', 'pie', '#ec4899', prefOn('txRows', 'icons', true), 'data-action="toggle-pref" data-group="txRows" data-key="icons"') +
      srowSwitchHTML('Fechas abreviadas', 'Muestra la fecha de cada movimiento a la derecha.', 'calendar', '#0ea5e9', prefOn('txRows', 'dates', true), 'data-action="toggle-pref" data-group="txRows" data-key="dates"') +
      srowSwitchHTML('Totales por grupo', 'Muestra gastos e ingresos totales de cada grupo.', 'chart', '#10b981', prefOn('txRows', 'totals', true), 'data-action="toggle-pref" data-group="txRows" data-key="totals"') +
      srowSwitchHTML('Botón Nuevo movimiento', 'Muestra el botón principal para añadir movimientos.', 'plus', '#6366f1', prefOn('txRows', 'addButton', true), 'data-action="toggle-pref" data-group="txRows" data-key="addButton"') +
      '</div>';
  }
  if (key === 'txfields') {
    return head + '<div class="settings-card">' +
      srowSwitchHTML('Campo de contacto', 'Permite elegir contacto o comercio en gastos y transferencias.', 'users', '#3b82f6', prefOn('txFields', 'contact', true), 'data-action="toggle-pref" data-group="txFields" data-key="contact"') +
      srowSwitchHTML('Autocompletar nota', 'Sugiere la última nota usada al elegir una categoría.', 'edit', '#14b8a6', prefOn('txFields', 'autocomplete', true), 'data-action="toggle-pref" data-group="txFields" data-key="autocomplete"') +
      srowSwitchHTML('Notas en mayúsculas', 'Guarda las notas de los movimientos en mayúsculas.', 'sliders', '#f59e0b', prefOn('txFields', 'uppercase', false), 'data-action="toggle-pref" data-group="txFields" data-key="uppercase"') +
      '</div>';
  }
  if (key === 'categories') {
    const cc = state.settings.customCategories || { expense: [], income: [] };
    return head +
      settingsCategoriesBlockHTML('expense', 'Gastos', EXPENSE_CATS, Array.isArray(cc.expense) ? cc.expense : []) +
      settingsCategoriesBlockHTML('income', 'Ingresos', INCOME_CATS, Array.isArray(cc.income) ? cc.income : []) +
      '<p class="settings-inline-note">Las categorías personalizadas se guardan en tu dispositivo. Al eliminar una, sus movimientos pasan a «Otros» (o «Extras» en ingresos).</p>';
  }
  return '';
}

function settingsMainHTML() {
  const sec = state.settings.security || defaultSecurity();
  const cur = state.settings.currency;
  const accent = ACCENTS[state.settings.accent] ? state.settings.accent : 'vino';
  const theme = THEMES[state.settings.theme] ? state.settings.theme : 'light';
  const font = FONT_SIZES[state.settings.fontSize] ? state.settings.fontSize : 'md';
  const hasPhoto = validProfilePhoto(state.settings.profilePhoto);
  const autoOptions = [[1, '1 minuto'], [5, '5 minutos'], [15, '15 minutos'], [30, '30 minutos'], [60, '1 hora'], [0, 'Nunca']]
    .map(([v, l]) => '<option value="' + v + '"' + (Number(sec.autoLockMinutes) === v ? ' selected' : '') + '>' + l + '</option>').join('');
  const visibleTabs = NAV_TABS.filter(k => navPrefs()[k]).length;
  const themeSeg = '<div class="theme-seg" role="group" aria-label="Tema">' + Object.keys(THEMES).map(key =>
    '<button type="button" class="theme-opt' + (theme === key ? ' active' : '') + '" data-action="set-theme" data-theme-choice="' + key + '" aria-pressed="' + (theme === key ? 'true' : 'false') + '" title="' + escapeHTML(THEMES[key].label) + '" aria-label="' + escapeHTML(THEMES[key].label) + '">' + icon(THEMES[key].icon, 'sm') + '</button>'
  ).join('') + '</div>';
  const fontSeg = '<div class="font-seg" role="group" aria-label="Tamaño de fuente">' + Object.keys(FONT_SIZES).map(key =>
    '<button type="button" class="font-opt' + (font === key ? ' active' : '') + '" data-action="set-font-size" data-size="' + key + '" aria-pressed="' + (font === key ? 'true' : 'false') + '" title="' + escapeHTML(FONT_SIZES[key].label) + '" aria-label="' + escapeHTML(FONT_SIZES[key].label) + '">Aa</button>'
  ).join('') + '</div>';
  const accentBtns = Object.keys(ACCENTS).map(key =>
    '<button type="button" class="accent-opt' + (accent === key ? ' active' : '') + '" data-action="set-accent" data-accent-choice="' + key + '" aria-pressed="' + (accent === key ? 'true' : 'false') + '"><span class="accent-swatch" style="background:' + ACCENTS[key].color + '"></span>' + escapeHTML(ACCENTS[key].label) + '</button>'
  ).join('');
  const currencyBtns = Object.keys(CURRENCIES).map(code =>
    '<button type="button" class="currency-opt' + (cur === code ? ' active' : '') + '" data-action="set-currency" data-currency="' + code + '" aria-pressed="' + (cur === code ? 'true' : 'false') + '"><strong>' + code + '</strong><span>' + escapeHTML(CURRENCIES[code].label) + '</span></button>'
  ).join('');
  return '<div class="settings-group-label">Apariencia</div>' +
    '<div class="settings-card">' +
      '<div class="srow"><span class="srow-icon" style="--si:#f59e0b">' + icon('sun', 'sm') + '</span><span class="srow-main"><span class="srow-title">Tema</span><span class="srow-desc">' + escapeHTML(THEMES[theme].label) + '</span></span><span class="srow-control">' + themeSeg + '</span></div>' +
      '<div class="srow"><span class="srow-icon" style="--si:#6366f1">' + icon('sliders', 'sm') + '</span><span class="srow-main"><span class="srow-title">Tamaño de fuente</span><span class="srow-desc">' + escapeHTML(FONT_SIZES[font].label) + '</span></span><span class="srow-control">' + fontSeg + '</span></div>' +
      '<div class="srow srow-col"><div class="srow-head"><span class="srow-icon" style="--si:#ec4899">' + icon('image', 'sm') + '</span><span class="srow-main"><span class="srow-title">Color de acento</span><span class="srow-desc">' + escapeHTML(ACCENTS[accent].label) + '</span></span></div><div class="accent-grid" role="group" aria-label="Color de acento">' + accentBtns + '</div></div>' +
    '</div>' +
    '<div class="settings-card">' +
      srowNavHTML({ attrs: 'data-action="open-settings-page" data-page="nav"', icon: 'monitor', color: '#0ea5e9', title: 'Barra de navegación', desc: visibleTabs + ' de ' + NAV_TABS.length + ' pestañas visibles · elige las secciones que muestra' }) +
      srowNavHTML({ attrs: 'data-action="open-settings-page" data-page="top"', icon: 'panel', color: '#8b5cf6', title: 'Parte superior de las pantallas', desc: 'Fondo de color y resumen.' }) +
      srowNavHTML({ attrs: 'data-action="open-settings-page" data-page="amounts"', icon: 'cash', color: '#10b981', title: 'Cantidades', desc: 'Colores, signos + y − y decimales.' }) +
      srowNavHTML({ attrs: 'data-action="open-settings-page" data-page="txrows"', icon: 'list', color: '#f97316', title: 'Filas de transacción', desc: 'Iconos, fechas, agrupación, totales y botón +.' }) +
      srowNavHTML({ attrs: 'data-action="open-settings-page" data-page="txfields"', icon: 'edit', color: '#14b8a6', title: 'Campos de transacción', desc: 'Contacto, autocompletado y mayúsculas.' }) +
    '</div>' +
    '<div class="settings-group-label">Datos</div>' +
    '<div class="settings-card">' +
      srowNavHTML({ attrs: 'data-action="open-settings-page" data-page="categories"', icon: 'pie', color: '#ef4444', title: 'Categorías', desc: expenseCategories().length + ' de gasto · ' + incomeCategories().length + ' de ingreso' }) +
      srowNavHTML({ attrs: 'data-action="open-contacts"', icon: 'users', color: '#3b82f6', title: 'Contactos y beneficiarios', desc: state.contacts.length + (state.contacts.length === 1 ? ' contacto guardado' : ' contactos guardados') }) +
      '<div class="srow srow-col"><div class="srow-head"><span class="srow-icon" style="--si:#22c55e">' + icon('cash', 'sm') + '</span><span class="srow-main"><span class="srow-title">Monedas</span><span class="srow-desc">Elige cómo se muestran los montos. No se hace conversión de divisas.</span></span></div>' +
      '<div class="currency-grid">' + currencyBtns + '</div>' +
      '<p class="form-note" id="currencyPreview" style="margin:0">Ejemplo: ' + escapeHTML(formatMoney(1234.5)) + '</p></div>' +
    '</div>' +
    '<div class="settings-card">' +
      '<div class="srow"><span class="srow-icon" style="--si:#64748b">' + icon('lock', 'sm') + '</span><span class="srow-main"><span class="srow-title">Almacenamiento</span><span class="srow-desc">' + (IS_NATIVE ? 'Cifrado AES-256-GCM · clave local 0600 · carpeta 0700' : 'localStorage del navegador') + '</span></span><span class="badge freq">Solo local</span></div>' +
      '<div class="srow"><span class="srow-icon" style="--si:#ef4444">' + icon('trash', 'sm') + '</span><span class="srow-main"><span class="srow-title">Eliminar todos los datos</span><span class="srow-desc">Borra cuentas, movimientos, presupuestos, pagos y contactos, y quita del Calendario de Apple los pagos vinculados. No se puede deshacer.</span></span><button type="button" class="btn small danger" data-action="wipe-data">' + icon('trash', 'sm') + ' Borrar</button></div>' +
    '</div>' +
    '<div class="settings-section settings-tail-first"><h3>' + icon('image', 'sm') + ' Perfil</h3><p>Elige una foto para reemplazar la «K» en la barra lateral y en la pantalla de bloqueo.</p>' +
    '<div class="profile-row"><div class="avatar-preview" id="avatarPreview">' + profilePhotoHTML() + '</div>' +
    '<div class="profile-actions"><button type="button" class="btn small primary" data-action="pick-photo">' + icon('image', 'sm') + ' <span id="profilePickLabel">' + (hasPhoto ? 'Cambiar foto' : 'Elegir foto') + '</span></button>' +
    '<button type="button" class="btn small" id="profileRemoveBtn" data-action="remove-photo"' + (hasPhoto ? '' : ' hidden') + '>' + icon('trash', 'sm') + ' Quitar</button>' +
    '<span class="form-note" style="margin:0">JPG, PNG, WebP o GIF · se recorta en cuadrado</span></div></div>' +
    '<input type="file" id="profileInput" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>' +
    '<div class="settings-section"><h3>' + icon('eye', 'sm') + ' Privacidad</h3><p>Controla lo que se ve en pantalla cuando alguien más está cerca. El ojo de un grupo oculta su total y todas sus cuentas; el ojo de cada cuenta oculta solo ese saldo; el ojo superior oculta todos los montos.</p>' +
    '<div class="setting-row"><div><div class="st">Ocultar montos</div><div class="sd">Reemplaza todos los importes por asteriscos (******), siempre positivos y del mismo color.</div></div><button type="button" class="switch" role="switch" aria-checked="' + (state.settings.hideAmounts ? 'true' : 'false') + '" data-action="toggle-setting" data-key="hideAmounts" aria-label="Ocultar montos"></button></div>' +
    '<div class="setting-row"><div><div class="st">Ocultar al salir de Kubo</div><div class="sd">Muestra asteriscos temporalmente cuando la ventana pierde el foco.</div></div><button type="button" class="switch" role="switch" aria-checked="' + (sec.blurOnBlur ? 'true' : 'false') + '" data-action="toggle-setting" data-key="blurOnBlur" aria-label="Ocultar al salir"></button></div>' +
    '<div class="setting-row"><div><div class="st">Bloquear al ocultar la app</div><div class="sd">Pide el PIN al minimizar u ocultar Kubo.</div></div><button type="button" class="switch" role="switch" aria-checked="' + (sec.lockOnHide ? 'true' : 'false') + '" data-action="toggle-setting" data-key="lockOnHide" aria-label="Bloquear al ocultar"></button></div>' +
    '</div>' +
    '<div class="settings-section"><h3>' + icon('shield', 'sm') + ' Seguridad</h3><p>El PIN protege el acceso a la app. Los datos se guardan cifrados y nunca salen de este equipo.</p>' +
    (sec.enabled ?
      '<div class="setting-row"><div><div class="st">Bloqueo con PIN</div><div class="sd">Activo · ' + (Number(sec.autoLockMinutes) > 0 ? 'bloqueo automático tras ' + escapeHTML(String(sec.autoLockMinutes)) + ' min' : 'sin bloqueo automático') + '</div></div><span class="badge paid">' + icon('check', 'sm') + ' Activo</span></div>' +
      '<div class="form-grid" style="margin-top:12px"><div class="field"><label for="autoLockSelect">Bloqueo automático</label><select class="select" id="autoLockSelect">' + autoOptions + '</select></div><div class="field" style="justify-content:flex-end"><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn small" data-action="change-pin">Cambiar PIN</button><button type="button" class="btn small" data-action="disable-pin">Desactivar</button><button type="button" class="btn small primary" data-action="lock-now">' + icon('lock', 'sm') + ' Bloquear ahora</button></div></div></div>'
      : '<button type="button" class="btn primary" data-action="enable-pin">' + icon('lock', 'sm') + ' Activar bloqueo con PIN</button>') +
    '<div class="security-note">' + icon('shield') + '<div>' + (IS_NATIVE ? 'Los datos se cifran con AES-256-GCM y una clave local con permisos 0600 (solo tu usuario). El PIN se guarda como hash con sal, nunca en texto plano. Kubo no usa el Llavero; solo pide permiso de Calendario si decides vincular un pago programado.' : 'En el navegador, el PIN es una barrera de acceso. Para cifrado en reposo, usa la app de macOS.') + '</div></div></div>' +
    '<div class="settings-section"><h3>' + icon('shield', 'sm') + ' Legal</h3>' +
    '<p>Documentos vigentes (versión ' + escapeHTML(LEGAL_VERSION) + ' · ' + escapeHTML(LEGAL_DATE) + ').' + (legalAccepted() ? ' Aceptados' + (legalAcceptedAtText() ? ' el ' + escapeHTML(legalAcceptedAtText()) : '') + '.' : '') + '</p>' +
    '<div class="legal-links">' +
    '<button type="button" class="btn small" data-action="open-legal" data-doc="terms">Términos y condiciones</button>' +
    '<button type="button" class="btn small" data-action="open-legal" data-doc="privacy">Aviso de privacidad</button>' +
    '<button type="button" class="btn small" data-action="open-legal" data-doc="eula">EULA</button>' +
    '</div></div>' +
    '<div class="settings-section"><h3>' + icon('info', 'sm') + ' Acerca de Kubo</h3><p style="margin-bottom:0">Versión 1.0 · Funciona de forma local · Sin telemetría ni servicios externos.<br>Hecho para macOS. Tus finanzas se quedan en tu Mac.</p></div>';
}

function openSettingsDialog(page) {
  const key = page && SETTINGS_PAGES[page] ? page : 'main';
  ui.settingsPage = key;
  const meta = SETTINGS_PAGES[key];
  const body = key === 'main' ? settingsMainHTML() : settingsSubpageHTML(key);
  openModal({
    title: 'Ajustes',
    subtitle: meta.sub,
    submitLabel: 'Listo',
    wide: true,
    autoFocus: false,
    body,
    onSubmit: () => true
  });
  const fileInput = $('#profileInput');
  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      try {
        const data = await fileToProfilePhoto(file);
        state.settings.profilePhoto = data;
        saveState();
        renderProfileMarks();
        refreshSettingsProfile();
        showToast('Foto de perfil actualizada');
      } catch (err) {
        showToast((err && err.message) || 'No se pudo usar la imagen', 'error');
      }
    });
  }
  const auto = $('#autoLockSelect');
  if (auto) {
    auto.addEventListener('change', () => {
      state.settings.security.autoLockMinutes = Number(auto.value) || 0;
      saveState();
      resetIdleTimer();
      showToast(Number(auto.value) > 0 ? 'Bloqueo automático activado' : 'Bloqueo automático desactivado');
    });
  }
}

function setFontSize(key) {
  if (!FONT_SIZES[key]) return;
  state.settings.fontSize = key;
  saveState();
  applyAppearance();
  renderAll();
  openSettingsDialog(ui.settingsPage || 'main');
  showToast('Tamaño de fuente: ' + FONT_SIZES[key].label);
}

function togglePref(group, key) {
  const allowed = {
    nav: NAV_TABS,
    topScreens: ['colored', 'summary'],
    amounts: ['decimals', 'colors', 'signs'],
    txRows: ['icons', 'dates', 'totals', 'addButton'],
    txFields: ['contact', 'autocomplete', 'uppercase']
  };
  if (!allowed[group] || allowed[group].indexOf(key) === -1) return;
  const current = group === 'nav' ? navPrefs()[key] : prefOn(group, key, true);
  if (group === 'nav' && current && NAV_TABS.filter(k => navPrefs()[k]).length <= 1) {
    showToast('Debe quedar al menos una pestaña visible', 'error');
    return;
  }
  if (!state.settings[group] || typeof state.settings[group] !== 'object') state.settings[group] = {};
  state.settings[group][key] = !current;
  saveState();
  applyPreferences();
  renderAll();
  openSettingsDialog(ui.settingsPage || 'main');
}

function setTxGroup(value) {
  const v = value === 'day' ? 'day' : 'month';
  if (!state.settings.txRows || typeof state.settings.txRows !== 'object') state.settings.txRows = {};
  state.settings.txRows.group = v;
  saveState();
  renderAll();
  openSettingsDialog('txrows');
  showToast(v === 'day' ? 'Movimientos agrupados por día' : 'Movimientos agrupados por mes');
}

function addCustomCategory(type) {
  const isIncome = type === 'income';
  const input = $('#' + (isIncome ? 'newCategoryIncome' : 'newCategoryExpense'));
  const raw = input ? input.value.trim().replace(/\s+/g, ' ').slice(0, 30) : '';
  if (!raw) {
    showToast('Escribe un nombre para la categoría.', 'error');
    if (input) input.focus();
    return;
  }
  const all = categoriesFor(isIncome ? 'ingreso' : 'expense');
  if (all.some(c => c.toLocaleLowerCase('es-MX') === raw.toLocaleLowerCase('es-MX'))) {
    showToast('Esa categoría ya existe.', 'error');
    if (input) input.focus();
    return;
  }
  const bucket = isIncome ? 'income' : 'expense';
  if (!state.settings.customCategories || typeof state.settings.customCategories !== 'object') state.settings.customCategories = { expense: [], income: [] };
  if (!Array.isArray(state.settings.customCategories[bucket])) state.settings.customCategories[bucket] = [];
  if (state.settings.customCategories[bucket].length >= 30) {
    showToast('Límite de 30 categorías personalizadas alcanzado.', 'error');
    return;
  }
  state.settings.customCategories[bucket].push(raw);
  saveState();
  renderAll();
  openSettingsDialog('categories');
  showToast('Categoría «' + raw + '» agregada');
}

function deleteCustomCategory(type, name) {
  const isIncome = type === 'income';
  const bucket = isIncome ? 'income' : 'expense';
  const list = state.settings.customCategories && Array.isArray(state.settings.customCategories[bucket]) ? state.settings.customCategories[bucket] : [];
  if (!name || list.indexOf(name) === -1) return;
  state.settings.customCategories[bucket] = list.filter(c => c !== name);
  const fallback = isIncome ? 'Extras' : 'Otros';
  let touched = 0;
  for (const t of state.transactions) {
    if (isIncome && t.type === 'ingreso' && t.category === name) { t.category = fallback; touched++; }
    else if (!isIncome && t.type === 'gasto' && t.category === name) { t.category = fallback; touched++; }
  }
  if (isIncome) {
    for (const r of state.recurrings) if (r.category === name) r.category = fallback;
  } else {
    state.recurrings.forEach(r => { if (r.category === name) r.category = fallback; });
    state.budgets = state.budgets.filter(b => b.category !== name);
  }
  saveState();
  renderAll();
  openSettingsDialog('categories');
  showToast('Categoría eliminada' + (touched ? ' · ' + touched + (touched === 1 ? ' movimiento movido a ' : ' movimientos movidos a ') + fallback : ''));
}

function setCurrency(code) {
  if (!CURRENCIES[code]) return;
  state.settings.currency = code;
  saveState();
  renderShell();
  renderHead();
  renderView();
  $$('.currency-opt').forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-currency') === code));
  const preview = $('#currencyPreview');
  if (preview) preview.textContent = 'Ejemplo: ' + formatMoney(1234.5);
  syncQuickOptions();
  showToast('Moneda: ' + code);
}

function toggleSetting(key) {
  if (key === 'hideAmounts') {
    state.settings.hideAmounts = !state.settings.hideAmounts;
    saveState();
    applyPrivacy();
    renderAll();
    refreshMoneyPreview();
    showToast(state.settings.hideAmounts ? 'Montos ocultos con asteriscos' : 'Montos visibles');
  } else if (key === 'blurOnBlur') {
    state.settings.security.blurOnBlur = !state.settings.security.blurOnBlur;
    saveState();
    if (!state.settings.security.blurOnBlur) privacyTemp(false);
  } else if (key === 'lockOnHide') {
    state.settings.security.lockOnHide = !state.settings.security.lockOnHide;
    saveState();
  } else {
    return;
  }
  const value = key === 'hideAmounts' ? state.settings.hideAmounts : state.settings.security[key];
  const btn = $('.switch[data-key="' + key + '"]');
  if (btn) btn.setAttribute('aria-checked', value ? 'true' : 'false');
}

function openPinDialog(mode) {
  const sec = state.settings.security || defaultSecurity();
  const isSet = mode === 'set';
  const isChange = mode === 'change';
  const isDisable = mode === 'disable';
  const title = isSet ? 'Activar bloqueo con PIN' : isChange ? 'Cambiar PIN' : 'Desactivar bloqueo';
  const subtitle = isDisable ? 'Introduce tu PIN actual para quitar el bloqueo.' : 'Usa entre 4 y 8 dígitos. El PIN se guarda como hash con sal.';
  const currentField = (!isSet ? '<div class="field span-2"><label for="pinCurrent">PIN actual</label><input class="input" id="pinCurrent" name="current" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" required></div>' : '');
  const newFields = !isDisable ? '<div class="field"><label for="pinNew">Nuevo PIN</label><input class="input" id="pinNew" name="newPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password" required></div>' +
    '<div class="field"><label for="pinConfirm">Confirmar PIN</label><input class="input" id="pinConfirm" name="confirmPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="new-password" required></div>' : '';
  openModal({
    title, subtitle, submitLabel: isSet ? 'Activar PIN' : isChange ? 'Guardar PIN' : 'Desactivar', danger: isDisable,
    body: '<div class="form-grid">' + currentField + newFields + '</div><p class="form-note">' + (isDisable ? 'El bloqueo automático y el PIN se eliminarán. Tus datos no se borran.' : 'Si olvidas el PIN, la única forma de entrar será borrar los datos de Kubo.') + '</p>',
    onSubmit: async fd => {
      const current = String(fd.get('current') || '');
      if (!isSet) {
        if (!pinPolicy(current)) return 'Introduce tu PIN actual.';
        const ok = await verifyPinRecord(current, sec);
        if (!ok) return 'El PIN actual no es correcto.';
      }
      if (isDisable) {
        state.settings.security.enabled = false;
        state.settings.security.salt = '';
        state.settings.security.verifier = '';
        saveState();
        clearTimeout(idleTimer);
        showToast('Bloqueo con PIN desactivado');
        setTimeout(openSettingsDialog, 160);
        return true;
      }
      const newPin = String(fd.get('newPin') || '');
      const confirmPin = String(fd.get('confirmPin') || '');
      if (!pinPolicy(newPin)) return 'El PIN debe tener entre 4 y 8 dígitos.';
      if (newPin !== confirmPin) return 'Los PIN no coinciden.';
      const record = await createPinRecord(newPin);
      state.settings.security = Object.assign({}, state.settings.security, record, { enabled: true });
      if (!Number(state.settings.security.autoLockMinutes)) state.settings.security.autoLockMinutes = 5;
      saveState();
      resetIdleTimer();
      showToast(isSet ? 'Bloqueo con PIN activado' : 'PIN actualizado');
      setTimeout(openSettingsDialog, 160);
      return true;
    }
  });
}

async function wipeAllData() {
  const ok = await confirmDialog({
    title: 'Eliminar todos los datos',
    message: 'Se borrarán todas las cuentas, movimientos, presupuestos, pagos programados y contactos. Esta acción no se puede deshacer.',
    confirmLabel: 'Eliminar todo',
    danger: true
  });
  if (!ok) return;
  await detachAllCalendarEvents();
  clearAllData();
  ui.locked = false;
  document.body.classList.remove('is-locked');
  const screen = $('#lockScreen');
  if (screen) screen.hidden = true;
  renderAll();
  showToast('Todos los datos fueron eliminados');
}

function lockNow() {
  closeModal();
  lockApp(false);
}

function initSecurityUI() {
  const form = $('#unlockForm');
  if (form) {
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (unlockBusy) return;
      const now = Date.now();
      const err = $('#unlockError');
      const input = $('#unlockPin');
      const btn = form.querySelector('button[type="submit"]');
      if (now < lockCooldownUntil) {
        if (err) err.textContent = 'Demasiados intentos. Espera unos segundos.';
        return;
      }
      const pin = input ? input.value : '';
      if (!pinPolicy(pin)) {
        if (err) err.textContent = 'Introduce un PIN de 4 a 8 dígitos.';
        if (input) { input.value = ''; input.focus(); }
        return;
      }
      unlockBusy = true;
      if (btn) btn.disabled = true;
      if (err) err.textContent = 'Verificando…';
      const ok = await verifyPinRecord(pin, state.settings.security);
      unlockBusy = false;
      if (btn) btn.disabled = false;
      if (ok) {
        failedUnlocks = 0;
        lockCooldownUntil = 0;
        if (err) err.textContent = '';
        unlockApp();
        return;
      }
      failedUnlocks++;
      if (input) input.value = '';
      if (err) err.textContent = failedUnlocks >= 5 ? 'Demasiados intentos. Espera 30 segundos.' : 'PIN incorrecto. Inténtalo de nuevo.';
      const card = $('.lock-card');
      if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
      if (failedUnlocks >= 5) {
        lockCooldownUntil = Date.now() + 30000;
        if (input) input.disabled = true;
        if (btn) btn.disabled = true;
        setTimeout(() => {
          if (input) { input.disabled = false; input.focus(); }
          if (btn) btn.disabled = false;
          lockCooldownUntil = 0;
          failedUnlocks = 0;
          if (err) err.textContent = '';
        }, 30000);
      } else if (input) {
        input.focus();
      }
    });
  }
  document.addEventListener('pointerdown', markActivity, { passive: true });
  document.addEventListener('keydown', markActivity);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.settings.security.lockOnHide) lockApp(false);
      else privacyTemp(true);
    } else {
      privacyTemp(false);
      markActivity();
    }
  });
  window.addEventListener('blur', () => privacyTemp(true));
  window.addEventListener('focus', () => { privacyTemp(false); markActivity(); });
  window.addEventListener('pagehide', () => { try { saveState(); } catch (_) {} });
  if (securityEnabled()) lockApp(false);
}
