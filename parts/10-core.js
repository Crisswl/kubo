/* ============================================================
   Kubo · núcleo: constantes, utilidades, almacenamiento seguro,
   estado, datos de ejemplo y cálculos.
   ============================================================ */
'use strict';

const LEGAL_VERSION = '1.4';
const LEGAL_DATE = '24 de diciembre de 2026';

const STORAGE_KEY = 'kubo.v1';
const APP_VERSION = 1;
const EXPENSE_CATS = ['Comida', 'Transporte', 'Vivienda', 'Servicios', 'Salud', 'Ocio', 'Compras', 'Otros'];
const INCOME_CATS = ['Sueldo', 'Extras'];
const ACCOUNT_TYPES = {
  efectivo: { label: 'Efectivo', icon: 'cash', color: '#2f9e6e', soft: '#e6f5ee' },
  banco:    { label: 'Banco', icon: 'bank', color: '#3d7bd9', soft: '#e8f0fc' },
  credito:  { label: 'Crédito', icon: 'card', color: '#c14b5c', soft: '#fbeaed' },
  ahorro:   { label: 'Ahorro', icon: 'piggy', color: '#2a9d8f', soft: '#e5f5f2' },
  inversion:{ label: 'Inversión', icon: 'trend', color: '#9b6b2f', soft: '#f7efe1' }
};
const CATEGORY_COLORS = {
  Comida: 'var(--cat-comida)', Transporte: 'var(--cat-transporte)', Vivienda: 'var(--cat-vivienda)',
  Servicios: 'var(--cat-servicios)', Salud: 'var(--cat-salud)', Ocio: 'var(--cat-ocio)',
  Compras: 'var(--cat-compras)', Otros: 'var(--cat-otros)',
  Sueldo: 'var(--cat-sueldo)', Extras: 'var(--cat-extras)', Transferencia: 'var(--cat-transfer)'
};
const CATEGORY_SOFT = {
  Comida: 'var(--cat-comida-soft)', Transporte: 'var(--cat-transporte-soft)', Vivienda: 'var(--cat-vivienda-soft)',
  Servicios: 'var(--cat-servicios-soft)', Salud: 'var(--cat-salud-soft)', Ocio: 'var(--cat-ocio-soft)',
  Compras: 'var(--cat-compras-soft)', Otros: 'var(--cat-otro-soft)'
};
function categorySoft(cat, type) {
  if (type === 'transferencia' || cat === 'Transferencia') return 'var(--cat-transfer-soft)';
  return CATEGORY_SOFT[cat] || 'var(--cat-otro-soft)';
}
function categoriesFor(type) {
  const isIncome = type === 'ingreso' || type === 'income';
  const base = isIncome ? INCOME_CATS : EXPENSE_CATS;
  const cc = state && state.settings && state.settings.customCategories;
  const extra = cc ? (isIncome ? cc.income : cc.expense) : [];
  return base.concat(Array.isArray(extra) ? extra : []);
}
function expenseCategories() { return categoriesFor('expense'); }
function incomeCategories() { return categoriesFor('income'); }
function navPrefs() {
  const defaults = { accounts: true, movements: true, budgets: true, recurring: true, reports: true };
  const src = state && state.settings && state.settings.nav ? state.settings.nav : {};
  const out = {};
  let any = false;
  for (const k of NAV_TABS) { out[k] = src[k] !== false; if (out[k]) any = true; }
  if (!any) out.accounts = true;
  return out;
}
function prefValue(group, key, fallback) {
  const g = state && state.settings && state.settings[group];
  if (!g || typeof g !== 'object' || typeof g[key] === 'undefined') return fallback;
  return g[key];
}
function prefOn(group, key, fallback = true) {
  return prefValue(group, key, fallback) !== false;
}
const CURRENCIES = {
  MXN: { symbol: '$', locale: 'es-MX', label: 'Peso mexicano' },
  USD: { symbol: 'US$', locale: 'en-US', label: 'Dólar estadounidense' },
  EUR: { symbol: '€', locale: 'es-ES', label: 'Euro' }
};
const ACCENTS = {
  vino:    { label: 'Vino',    color: '#a63a67' },
  oceano:  { label: 'Océano',  color: '#2b6cb0' },
  bosque:  { label: 'Bosque',  color: '#2f7d5b' },
  lavanda: { label: 'Lavanda', color: '#6d4bb5' }
};
const THEMES = {
  light: { label: 'Claro', icon: 'sun' },
  dark:  { label: 'Oscuro', icon: 'moon' },
  auto:  { label: 'Automático', icon: 'monitor' }
};
const FONT_SIZES = {
  sm: { label: 'Pequeño' },
  md: { label: 'Normal' },
  lg: { label: 'Grande' },
  xl: { label: 'Más grande' }
};
const NAV_TABS = ['accounts', 'movements', 'budgets', 'recurring', 'reports'];
const ACCOUNT_COLORS = {
  vino: 'Vino', coral: 'Coral', ambar: 'Ámbar', verde: 'Verde',
  turquesa: 'Turquesa', azul: 'Azul', lavanda: 'Lavanda', grafito: 'Grafito'
};
const ACCOUNT_DEFAULT_COLORS = {
  efectivo: 'verde', banco: 'azul', credito: 'vino', ahorro: 'turquesa', inversion: 'ambar'
};
const ACCOUNT_GROUPS = [
  { key: 'credito', label: 'Tarjetas de crédito', types: ['credito'] },
  { key: 'inversion', label: 'Inversiones', types: ['inversion'] },
  { key: 'banco', label: 'Cuentas bancarias', types: ['banco', 'ahorro'] },
  { key: 'efectivo', label: 'Efectivo', types: ['efectivo'] }
];
const CHART_PERIODS = {
  '1S': { label: '1S', days: 7, title: 'Última semana', inline: 'en 1 semana' },
  '1M': { label: '1M', days: 30, title: 'Último mes', inline: 'en 1 mes' },
  '3M': { label: '3M', days: 90, title: 'Últimos 3 meses', inline: 'en 3 meses' },
  '6M': { label: '6M', days: 180, title: 'Últimos 6 meses', inline: 'en 6 meses' },
  '1A': { label: '1A', days: 365, title: 'Último año', inline: 'en 1 año' }
};
const DEFAULT_CREDIT_LIMIT = 50000;
const PROFILE_PHOTO_MAX = 480000;
const PROFILE_PHOTO_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
function validProfilePhoto(value) {
  return typeof value === 'string' && value.length > 30 && value.length <= PROFILE_PHOTO_MAX && PROFILE_PHOTO_RE.test(value);
}
function profilePhotoHTML() {
  const photo = state && state.settings ? state.settings.profilePhoto : '';
  if (validProfilePhoto(photo)) {
    return '<img src="' + escapeHTML(photo) + '" alt="Foto de perfil" draggable="false">';
  }
  return 'K';
}
function validAccountLogo(value) {
  return typeof value === 'string' && value.length > 30 && value.length <= PROFILE_PHOTO_MAX && PROFILE_PHOTO_RE.test(value);
}
function accountSupportsBrand(type) {
  return type === 'banco' || type === 'credito';
}
function normalizeBankUrl(value) {
  let raw = String(value == null ? '' : value).trim();
  if (!raw || raw.length > 200 || /\s/.test(raw)) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = 'https://' + raw;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    if (u.username || u.password) return '';
    if (!u.hostname || u.hostname.indexOf('.') === -1) return '';
    return u.href.length <= 200 ? u.href : '';
  } catch (_) {
    return '';
  }
}
function bankUrlHost(acc) {
  const raw = typeof acc === 'string' ? acc : (acc && acc.bankUrl);
  const norm = normalizeBankUrl(raw);
  if (!norm) return '';
  try {
    return new URL(norm).hostname.replace(/^www\./i, '').toLowerCase();
  } catch (_) {
    return '';
  }
}
const BANK_BRANDS = {
  bbva: { initials: 'BB', color: '#1464a5' },
  santander: { initials: 'SA', color: '#ec0000' },
  banorte: { initials: 'BN', color: '#d62828' },
  banamex: { initials: 'BM', color: '#0b4ea2' },
  citibanamex: { initials: 'BM', color: '#0b4ea2' },
  hsbc: { initials: 'HS', color: '#db0011' },
  scotiabank: { initials: 'SC', color: '#e01a2b' },
  inbursa: { initials: 'IN', color: '#0c3c78' },
  azteca: { initials: 'AZ', color: '#e30613' },
  bancoppel: { initials: 'BP', color: '#c99700' },
  nu: { initials: 'NU', color: '#820ad1' },
  nubank: { initials: 'NU', color: '#820ad1' },
  hey: { initials: 'HE', color: '#009e8f' },
  amex: { initials: 'AX', color: '#2f6fb0' },
  americanexpress: { initials: 'AX', color: '#2f6fb0' }
};
function bankBrandInfo(acc) {
  const host = bankUrlHost(acc);
  if (!host) return null;
  const parts = host.split('.').filter(Boolean);
  const skip = { www: 1, banco: 1, bancos: 1, online: 1, en: 1 };
  const label = parts.find(p => !skip[p]) || parts[0] || '';
  const key = label.replace(/[^a-z0-9]/gi, '').toLowerCase();
  if (!key) return null;
  let known = BANK_BRANDS[key];
  if (!known && key.indexOf('banco') === 0) known = BANK_BRANDS[key.slice(5)];
  if (known) return known;
  const initials = key.slice(0, 2).toUpperCase();
  let hash = 0;
  for (let i = 0; i < host.length; i++) hash = (hash * 31 + host.charCodeAt(i)) >>> 0;
  return { initials, color: 'hsl(' + (hash % 360) + ' 46% 38%)' };
}
function accountBrandInitials(acc) {
  const brand = bankBrandInfo(acc);
  return brand ? brand.initials : '';
}
function bankBrandColor(acc) {
  const brand = bankBrandInfo(acc);
  return brand ? brand.color : '#64748b';
}
function accountLogoHTML(acc, size, fallbackIcon) {
  if (acc && validAccountLogo(acc.logo)) {
    return '<img src="' + escapeHTML(acc.logo) + '" alt="" draggable="false">';
  }
  const brand = acc ? bankBrandInfo(acc) : null;
  if (brand) {
    return '<span class="acc-logo-mono" style="background:' + escapeHTML(brand.color) + '" aria-hidden="true">' + escapeHTML(brand.initials) + '</span>';
  }
  return icon(fallbackIcon || accountTypeInfo(acc && acc.type).icon, size || 'sm');
}
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const WEEKDAYS_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const NATIVE_BRIDGE = (() => {
  try { return window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.kubo ? window.webkit.messageHandlers.kubo : null; }
  catch (_) { return null; }
})();
const IS_NATIVE = !!(NATIVE_BRIDGE && window.__KUBO_NATIVE__ === true);
let storageWarningShown = false;

/* ---------- utilidades básicas ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const pad2 = n => String(n).padStart(2, '0');
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const isNum = n => typeof n === 'number' && Number.isFinite(n);
const toNum = v => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };

function uid(prefix = 'id') {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return prefix + '-' + window.crypto.randomUUID();
  } catch (_) {}
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

function todayDate() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseYMD(s) {
  if (typeof s !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return d;
}
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function monthKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
function monthKeyOf(dateStr) { return typeof dateStr === 'string' ? dateStr.slice(0, 7) : ''; }
function monthLabel(d) { return MONTHS[d.getMonth()] + ' de ' + d.getFullYear(); }
function monthShort(d) { return MONTHS_SHORT[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2); }
function weekdayName(d) { return WEEKDAYS[(d.getDay() + 6) % 7]; }
function weekdayShort(d) { return WEEKDAYS_SHORT[(d.getDay() + 6) % 7]; }
function startOfWeekMonday(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}
function addDays(d, n) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
function clampDayToMonth(y, m, day) { return Math.min(Math.max(1, day), daysInMonth(y, m)); }

function normalizeText(s) {
  try {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  } catch (_) {
    return String(s == null ? '' : s).toLowerCase().trim();
  }
}

function escapeHTML(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
function icon(name, cls = '') {
  return '<svg class="icon ' + cls + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
}
function categoryColor(cat) { return CATEGORY_COLORS[cat] || 'var(--cat-otro)'; }
function categoryIcon(cat, type) {
  if (type === 'transferencia') return 'arrow-right';
  if (type === 'ingreso') return 'trend';
  const map = { Comida: 'cash', Transporte: 'arrow-right', Vivienda: 'bank', Servicios: 'alert', Salud: 'shield', Ocio: 'pie', Compras: 'card', Otros: 'list' };
  return map[cat] || 'list';
}
function accountTypeInfo(type) { return ACCOUNT_TYPES[type] || ACCOUNT_TYPES.efectivo; }
function accountById(id) { return state.accounts.find(a => a.id === id) || null; }
function accountName(id) { const a = accountById(id); return a ? a.name : 'Cuenta eliminada'; }
function contactById(id) { return state.contacts.find(c => c.id === id) || null; }
function contactInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}
function accountColorKey(acc) {
  if (acc && ACCOUNT_COLORS[acc.color]) return acc.color;
  return (acc && ACCOUNT_DEFAULT_COLORS[acc.type]) || 'grafito';
}
function accountColorLabel(acc) { return ACCOUNT_COLORS[accountColorKey(acc)] || 'Grafito'; }
function creditLimitOf(acc) { return acc && acc.type === 'credito' ? Math.max(0, Number(acc.limit) || 0) : 0; }
function creditAvailable(acc) { return acc ? accountBalance(acc.id) + creditLimitOf(acc) : 0; }
function creditDayOf(acc, field) {
  if (!acc || acc.type !== 'credito') return 0;
  const n = Number(acc[field]);
  if (!Number.isFinite(n)) return 0;
  const day = Math.round(n);
  return day >= 1 && day <= 31 ? day : 0;
}
function creditStatementDay(acc) { return creditDayOf(acc, 'statementDay'); }
function creditPaymentDay(acc) { return creditDayOf(acc, 'paymentDay'); }
function creditDayDate(year, month, day) {
  const n = Number(day);
  if (!Number.isFinite(n)) return null;
  const d = Math.round(n);
  if (d < 1 || d > 31) return null;
  return new Date(year, month, clampDayToMonth(year, month, d));
}
function creditEventsForMonth(monthDate) {
  const y = monthDate.getFullYear(), m = monthDate.getMonth();
  const out = [];
  for (const acc of state.accounts) {
    if (!acc || acc.type !== 'credito') continue;
    const cutDay = creditStatementDay(acc);
    const payDay = creditPaymentDay(acc);
    if (cutDay) {
      const d = creditDayDate(y, m, cutDay);
      out.push({ kind: 'cut', account: acc, date: ymd(d), dateObj: d, day: cutDay });
    }
    if (payDay) {
      const d = creditDayDate(y, m, payDay);
      out.push({ kind: 'pay', account: acc, date: ymd(d), dateObj: d, day: payDay });
    }
  }
  out.sort((a, b) => a.date.localeCompare(b.date) || a.account.name.localeCompare(b.account.name, 'es') || a.kind.localeCompare(b.kind));
  return out;
}
function creditNextDates(acc, fromDate) {
  const base = fromDate || todayDate();
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const nextFor = day => {
    if (!(day >= 1 && day <= 31)) return null;
    let d = creditDayDate(base.getFullYear(), base.getMonth(), day);
    if (d && d < start) d = creditDayDate(base.getFullYear(), base.getMonth() + 1, day);
    return d;
  };
  return { cut: nextFor(creditStatementDay(acc)), pay: nextFor(creditPaymentDay(acc)) };
}

/* ---------- formato de moneda ---------- */
let tempPrivacyOn = false;
let moneyFormatterCache = {};
function getCurrency() {
  const code = state && state.settings && CURRENCIES[state.settings.currency] ? state.settings.currency : 'MXN';
  return { code, ...CURRENCIES[code] };
}
function numberFormatter(locale, decimals = true) {
  const key = locale + '|' + (decimals ? '2' : '0');
  if (moneyFormatterCache[key]) return moneyFormatterCache[key];
  let f = null;
  try {
    f = new Intl.NumberFormat(locale, decimals
      ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      : { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  } catch (_) {
    f = { format: n => {
      const fixed = decimals ? Math.abs(n).toFixed(2) : String(Math.round(Math.abs(n)));
      const parts = fixed.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return parts.join('.');
    }};
  }
  moneyFormatterCache[key] = f;
  return f;
}
const MONEY_MASK = '******';
const COMPACT_MASK = '***';
function privacyActive() {
  return !!(state && state.settings && state.settings.hideAmounts) || tempPrivacyOn;
}
function formatMoney(n) {
  const value = Number(n);
  if (!Number.isFinite(value)) return '—';
  const c = getCurrency();
  if (privacyActive()) return c.symbol + MONEY_MASK;
  const abs = Math.abs(value);
  const decimals = prefOn('amounts', 'decimals', true);
  let body;
  try { body = numberFormatter(c.locale, decimals).format(abs); }
  catch (_) { body = decimals ? abs.toFixed(2) : String(Math.round(abs)); }
  return (value < 0 ? '−' : '') + c.symbol + body;
}
function maskMoney(n) {
  const value = Number(n);
  if (!Number.isFinite(value)) return '—';
  return getCurrency().symbol + MONEY_MASK;
}
function isBalanceHidden(scope, key) {
  const hb = state && state.settings && state.settings.hiddenBalances;
  if (!hb || !key) return false;
  const list = scope === 'group' ? hb.groups : hb.accounts;
  return Array.isArray(list) && list.indexOf(key) !== -1;
}
function toggleBalancePrivacy(scope, key) {
  if (!key || (scope !== 'account' && scope !== 'group')) return;
  if (scope === 'account' && !accountById(key)) return;
  const hb = state.settings.hiddenBalances || (state.settings.hiddenBalances = { accounts: [], groups: [] });
  if (!Array.isArray(hb.accounts)) hb.accounts = [];
  if (!Array.isArray(hb.groups)) hb.groups = [];
  let nowHidden;
  if (scope === 'group') {
    const group = accountGroups().find(g => g.key === key);
    const ids = group ? group.accounts.map(a => a.id) : [];
    const idx = hb.groups.indexOf(key);
    if (idx === -1) {
      hb.groups.push(key);
      ids.forEach(id => { if (hb.accounts.indexOf(id) === -1) hb.accounts.push(id); });
      nowHidden = true;
    } else {
      hb.groups.splice(idx, 1);
      hb.accounts = hb.accounts.filter(id => ids.indexOf(id) === -1);
      nowHidden = false;
    }
  } else {
    const idx = hb.accounts.indexOf(key);
    if (idx === -1) { hb.accounts.push(key); nowHidden = true; }
    else { hb.accounts.splice(idx, 1); nowHidden = false; }
  }
  saveState();
  renderSideAccounts();
  applyPrivacy();
  showToast(scope === 'group' ? (nowHidden ? 'Saldos del grupo ocultos' : 'Saldos del grupo visibles') : (nowHidden ? 'Saldo oculto' : 'Saldo visible'));
}
function formatCompact(n) {
  const v = Number(n) || 0;
  const c = getCurrency();
  if (privacyActive()) return c.symbol + COMPACT_MASK;
  const abs = Math.abs(v);
  let s;
  if (abs >= 1000000) s = (abs / 1000000).toFixed(abs >= 10000000 ? 0 : 1) + 'M';
  else if (abs >= 1000) s = (abs / 1000).toFixed(abs >= 10000 ? 0 : 1) + 'k';
  else s = String(Math.round(abs));
  return (v < 0 ? '−' : '') + c.symbol + s;
}
function moneyHTML(n, extraClass = '') {
  return '<span class="money ' + extraClass + '">' + escapeHTML(formatMoney(n)) + '</span>';
}
function updateMoneyElement(el, n) {
  if (!el) return;
  el.textContent = formatMoney(n);
}

/* ---------- fechas relativas ---------- */
function relativeDayLabel(dateStr) {
  const d = parseYMD(dateStr);
  if (!d) return '';
  const diff = daysBetween(todayDate(), d);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff > 1) return 'En ' + diff + ' días';
  if (diff === -1) return 'Ayer';
  return 'Hace ' + Math.abs(diff) + ' días';
}
function monthGroupLabel(key) {
  const now = todayDate();
  const currentKey = monthKey(now);
  const prevKey = monthKey(addMonths(now, -1));
  if (key === currentKey) return 'Este mes';
  if (key === prevKey) return 'Mes pasado';
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  return cap(MONTHS[m - 1]) + ' de ' + y;
}
function shortDate(dateStr) {
  const d = parseYMD(dateStr);
  if (!d) return '';
  return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
}

/* ---------- almacenamiento ---------- */
function nativePost(message) {
  if (!NATIVE_BRIDGE) return false;
  try { NATIVE_BRIDGE.postMessage(message); return true; }
  catch (err) { return false; }
}

/* Descarga opcional del icono del sitio web indicado (solo macOS nativo y HTTPS). */
const siteIconRequests = {};
let siteIconSeq = 0;
function requestSiteIcon(url) {
  return new Promise((resolve, reject) => {
    let normalized = '';
    try { normalized = normalizeBankUrl(url); } catch (_) { normalized = ''; }
    if (!normalized) { reject(new Error('Escribe una URL de banco válida.')); return; }
    let protocolOk = false;
    try { protocolOk = new URL(normalized).protocol === 'https:'; } catch (_) { protocolOk = false; }
    if (!protocolOk) { reject(new Error('Solo se puede obtener el icono de direcciones HTTPS.')); return; }
    if (typeof window.__KUBO_FETCH_SITE_ICON__ === 'function') {
      Promise.resolve().then(() => window.__KUBO_FETCH_SITE_ICON__(normalized)).then(data => {
        if (validAccountLogo(data)) resolve(data);
        else reject(new Error('El sitio no devolvió un icono válido.'));
      }, err => reject(new Error(err && err.message ? err.message : 'No se pudo obtener el icono del sitio.')));
      return;
    }
    if (!IS_NATIVE || !NATIVE_BRIDGE) { reject(new Error('Obtener el icono del sitio solo está disponible en la app de macOS.')); return; }
    const id = 'site-icon-' + (++siteIconSeq);
    const timer = setTimeout(() => {
      if (!siteIconRequests[id]) return;
      delete siteIconRequests[id];
      reject(new Error('El sitio tardó demasiado en responder.'));
    }, 20000);
    siteIconRequests[id] = { resolve, reject, timer };
    if (!nativePost({ type: 'fetch-site-icon', id, url: normalized })) {
      clearTimeout(timer);
      delete siteIconRequests[id];
      reject(new Error('No se pudo iniciar la descarga del icono.'));
    }
  });
}
function onSiteIconResponse(id, data, error) {
  const pending = siteIconRequests[String(id)];
  if (!pending) return;
  clearTimeout(pending.timer);
  delete siteIconRequests[String(id)];
  if (typeof data === 'string' && validAccountLogo(data)) pending.resolve(data);
  else pending.reject(new Error(typeof error === 'string' && error ? error : 'No se encontró un icono en el sitio.'));
}
window.__KUBO_SITE_ICON__ = onSiteIconResponse;
function defaultSecurity() {
  return {
    enabled: false, salt: '', verifier: '', algo: 'pbkdf2', iterations: 210000,
    autoLockMinutes: 5, lockOnHide: true, blurOnBlur: true
  };
}
function defaultLegal() {
  return { accepted: false, version: '', acceptedAt: '' };
}
function defaultSettings() {
  return {
    currency: 'MXN', hideAmounts: false, accent: 'vino', theme: 'light', profilePhoto: '',
    fontSize: 'md',
    nav: { accounts: true, movements: true, budgets: true, recurring: true, reports: true },
    topScreens: { colored: true, summary: true },
    amounts: { decimals: true, colors: true, signs: true },
    txRows: { icons: true, dates: true, group: 'month', totals: true, addButton: true },
    txFields: { contact: true, autocomplete: true, uppercase: false },
    customCategories: { expense: [], income: [] },
    hiddenBalances: { accounts: [], groups: [] }, security: defaultSecurity(), legal: defaultLegal()
  };
}
function emptyState() {
  return { version: APP_VERSION, accounts: [], transactions: [], budgets: [], recurrings: [], contacts: [], settings: defaultSettings() };
}
function sanitizeState(input) {
  const base = emptyState();
  if (!input || typeof input !== 'object') return base;
  const out = base;
  out.version = APP_VERSION;
  const s = input.settings && typeof input.settings === 'object' ? input.settings : {};
  const ccIn = s.customCategories && typeof s.customCategories === 'object' ? s.customCategories : {};
  const cleanCustomCats = (list, baseList) => {
    if (!Array.isArray(list)) return [];
    const used = new Set(baseList);
    const result = [];
    for (const raw of list) {
      if (typeof raw !== 'string') continue;
      const name = raw.trim().slice(0, 30);
      if (!name || used.has(name)) continue;
      used.add(name);
      result.push(name);
      if (result.length >= 30) break;
    }
    return result;
  };
  out.settings.customCategories = {
    expense: cleanCustomCats(ccIn.expense, EXPENSE_CATS),
    income: cleanCustomCats(ccIn.income, INCOME_CATS)
  };
  const allowedExpenseCats = EXPENSE_CATS.concat(out.settings.customCategories.expense);
  out.accounts = Array.isArray(input.accounts) ? input.accounts.filter(a => a && typeof a === 'object').map(a => {
    const type = ACCOUNT_TYPES[a.type] ? a.type : 'efectivo';
    const rawLimit = Number(a.limit);
    const limit = type === 'credito'
      ? (Number.isFinite(rawLimit) && rawLimit > 0 ? Math.round(rawLimit * 100) / 100 : DEFAULT_CREDIT_LIMIT)
      : 0;
    const supportsBrand = accountSupportsBrand(type);
    return {
      id: typeof a.id === 'string' ? a.id : uid('acc'),
      name: typeof a.name === 'string' && a.name.trim() ? a.name.trim().slice(0, 60) : 'Cuenta',
      type,
      initial: Number.isFinite(Number(a.initial)) ? Number(a.initial) : 0,
      color: ACCOUNT_COLORS[a.color] ? a.color : '',
      limit,
      statementDay: type === 'credito' ? creditDayOf({ type, statementDay: a.statementDay }, 'statementDay') : 0,
      paymentDay: type === 'credito' ? creditDayOf({ type, paymentDay: a.paymentDay }, 'paymentDay') : 0,
      logo: supportsBrand && validAccountLogo(a.logo) ? a.logo : '',
      logoSource: supportsBrand && validAccountLogo(a.logo) ? (a.logoSource === 'site' ? 'site' : 'upload') : '',
      bankUrl: supportsBrand ? normalizeBankUrl(a.bankUrl) : ''
    };
  }) : [];
  out.transactions = Array.isArray(input.transactions) ? input.transactions.filter(t => t && typeof t === 'object').map(t => ({
    id: typeof t.id === 'string' ? t.id : uid('tx'),
    type: t.type === 'ingreso' || t.type === 'transferencia' ? t.type : 'gasto',
    amount: Math.max(0, Number.isFinite(Number(t.amount)) ? Number(t.amount) : 0),
    accountId: typeof t.accountId === 'string' ? t.accountId : '',
    toAccountId: typeof t.toAccountId === 'string' ? t.toAccountId : '',
    category: typeof t.category === 'string' ? t.category.slice(0, 40) : '',
    contactId: typeof t.contactId === 'string' ? t.contactId.slice(0, 80) : '',
    date: parseYMD(t.date) ? t.date : ymd(todayDate()),
    note: typeof t.note === 'string' ? t.note.slice(0, 200) : '',
    recurringId: typeof t.recurringId === 'string' ? t.recurringId : ''
  })) : [];
  out.contacts = Array.isArray(input.contacts) ? input.contacts.filter(c => c && typeof c === 'object').map(c => ({
    id: typeof c.id === 'string' && c.id ? c.id : uid('con'),
    name: typeof c.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 60) : 'Contacto',
    note: typeof c.note === 'string' ? c.note.trim().slice(0, 120) : ''
  })) : [];
  const contactSeen = new Set();
  out.contacts = out.contacts.filter(c => { if (contactSeen.has(c.id)) return false; contactSeen.add(c.id); return true; });
  out.budgets = Array.isArray(input.budgets) ? input.budgets.filter(b => b && allowedExpenseCats.includes(b.category)).map(b => ({
    category: b.category,
    limit: Math.max(0, Number.isFinite(Number(b.limit)) ? Number(b.limit) : 0)
  })) : [];
  const seen = new Set();
  out.budgets = out.budgets.filter(b => { if (seen.has(b.category)) return false; seen.add(b.category); return true; });
  out.recurrings = Array.isArray(input.recurrings) ? input.recurrings.filter(r => r && typeof r === 'object').map(r => ({
    id: typeof r.id === 'string' ? r.id : uid('rec'),
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 60) : 'Pago',
    amount: Math.max(0, Number.isFinite(Number(r.amount)) ? Number(r.amount) : 0),
    frequency: r.frequency === 'anual' ? 'anual' : 'mensual',
    day: clamp(Number.isFinite(Number(r.day)) ? Math.round(Number(r.day)) : 1, 1, 31),
    month: clamp(Number.isFinite(Number(r.month)) ? Math.round(Number(r.month)) : 1, 1, 12),
    accountId: typeof r.accountId === 'string' ? r.accountId : '',
    category: allowedExpenseCats.includes(r.category) ? r.category : 'Otros',
    calendarEventIds: Array.isArray(r.calendarEventIds)
      ? [...new Set(r.calendarEventIds.filter(x => typeof x === 'string' && x.length > 0 && x.length <= 300))].slice(0, 60)
      : []
  })) : [];
  out.settings.currency = CURRENCIES[s.currency] ? s.currency : 'MXN';
  out.settings.hideAmounts = !!s.hideAmounts;
  out.settings.accent = ACCENTS[s.accent] ? s.accent : 'vino';
  out.settings.theme = THEMES[s.theme] ? s.theme : 'light';
  out.settings.fontSize = FONT_SIZES[s.fontSize] ? s.fontSize : 'md';
  out.settings.profilePhoto = validProfilePhoto(s.profilePhoto) ? s.profilePhoto : '';
  const navIn = s.nav && typeof s.nav === 'object' ? s.nav : {};
  out.settings.nav = {};
  let anyNav = false;
  for (const k of NAV_TABS) { out.settings.nav[k] = navIn[k] !== false; if (out.settings.nav[k]) anyNav = true; }
  if (!anyNav) out.settings.nav.accounts = true;
  const topIn = s.topScreens && typeof s.topScreens === 'object' ? s.topScreens : {};
  out.settings.topScreens = { colored: topIn.colored !== false, summary: topIn.summary !== false };
  const amIn = s.amounts && typeof s.amounts === 'object' ? s.amounts : {};
  out.settings.amounts = { decimals: amIn.decimals !== false, colors: amIn.colors !== false, signs: amIn.signs !== false };
  const trIn = s.txRows && typeof s.txRows === 'object' ? s.txRows : {};
  out.settings.txRows = {
    icons: trIn.icons !== false, dates: trIn.dates !== false,
    group: trIn.group === 'day' ? 'day' : 'month',
    totals: trIn.totals !== false, addButton: trIn.addButton !== false
  };
  const tfIn = s.txFields && typeof s.txFields === 'object' ? s.txFields : {};
  out.settings.txFields = { contact: tfIn.contact !== false, autocomplete: tfIn.autocomplete !== false, uppercase: tfIn.uppercase === true };
  const hb = s.hiddenBalances && typeof s.hiddenBalances === 'object' ? s.hiddenBalances : {};
  out.settings.hiddenBalances = {
    accounts: Array.isArray(hb.accounts) ? hb.accounts.filter(x => typeof x === 'string' && x).slice(0, 500) : [],
    groups: Array.isArray(hb.groups) ? hb.groups.filter(x => typeof x === 'string' && x).slice(0, 20) : []
  };
  const sec = s.security && typeof s.security === 'object' ? s.security : {};
  out.settings.security = {
    enabled: !!sec.enabled,
    salt: typeof sec.salt === 'string' ? sec.salt : '',
    verifier: typeof sec.verifier === 'string' ? sec.verifier : '',
    algo: sec.algo === 'loop' ? 'loop' : 'pbkdf2',
    iterations: Number.isFinite(Number(sec.iterations)) ? clamp(Math.round(Number(sec.iterations)), 10000, 500000) : 210000,
    autoLockMinutes: Number.isFinite(Number(sec.autoLockMinutes)) ? clamp(Math.round(Number(sec.autoLockMinutes)), 0, 120) : 5,
    lockOnHide: sec.lockOnHide !== false,
    blurOnBlur: sec.blurOnBlur !== false
  };
  if (out.settings.security.enabled && (!out.settings.security.salt || !out.settings.security.verifier)) {
    out.settings.security.enabled = false;
  }
  const lg = s.legal && typeof s.legal === 'object' ? s.legal : {};
  const lgVersion = typeof lg.version === 'string' ? lg.version.slice(0, 20) : '';
  out.settings.legal = {
    accepted: !!(lg.accepted === true && lgVersion === LEGAL_VERSION),
    version: lgVersion,
    acceptedAt: typeof lg.acceptedAt === 'string' ? lg.acceptedAt.slice(0, 40) : ''
  };
  return out;
}
function loadInitialState() {
  let raw = null;
  if (IS_NATIVE) {
    try {
      const seed = window.__KUBO_NATIVE_DATA__;
      if (seed != null) raw = typeof seed === 'string' ? seed : JSON.stringify(seed);
    } catch (_) {}
  } else {
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) {}
  }
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return sanitizeState(parsed);
    } catch (_) {}
  }
  return seedDemoState();
}
function saveState() {
  try {
    const json = JSON.stringify(state);
    if (IS_NATIVE) {
      if (!nativePost({ type: 'save', payload: json })) throw new Error('puente nativo no disponible');
    } else {
      try { localStorage.setItem(STORAGE_KEY, json); }
      catch (err) { throw new Error('localStorage no disponible'); }
    }
    return true;
  } catch (err) {
    if (!storageWarningShown) {
      storageWarningShown = true;
      showToast('No se pudieron guardar los datos en este equipo. La sesión sigue activa.', 'error');
    }
    return false;
  }
}
function clearAllData() {
  const keptLegal = state && state.settings && state.settings.legal ? Object.assign({}, state.settings.legal) : null;
  try {
    if (IS_NATIVE) nativePost({ type: 'clear' });
    else localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  state = emptyState();
  if (keptLegal && keptLegal.accepted === true && keptLegal.version === LEGAL_VERSION) state.settings.legal = keptLegal;
  saveState();
}

/* ---------- criptografía para el PIN ---------- */
const SHA_K = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);
function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
function sha256Bytes(data) {
  const len = data.length;
  const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  padded.set(data);
  padded[len] = 0x80;
  const dv = new DataView(padded.buffer);
  const bits = len * 8;
  dv.setUint32(padded.length - 8, Math.floor(bits / 4294967296), false);
  dv.setUint32(padded.length - 4, bits >>> 0, false);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let i = 0; i < padded.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA_K[j] + w[j]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, i) => odv.setUint32(i * 4, v, false));
  return out;
}
function concatBytes() {
  let total = 0;
  for (let i = 0; i < arguments.length; i++) total += arguments[i].length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < arguments.length; i++) { out.set(arguments[i], offset); offset += arguments[i].length; }
  return out;
}
function utf8Bytes(str) {
  try { return new TextEncoder().encode(str); }
  catch (_) {
    const s = unescape(encodeURIComponent(str));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
}
function bytesToB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
function b64ToBytes(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
function randomBytes(n) {
  const out = new Uint8Array(n);
  try {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') { window.crypto.getRandomValues(out); return out; }
  } catch (_) {}
  for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
}
function loopPinHash(pin, salt, iterations) {
  let h = sha256Bytes(concatBytes(salt, utf8Bytes(pin)));
  for (let i = 0; i < iterations; i++) {
    const counter = new Uint8Array([i & 255, (i >>> 8) & 255, (i >>> 16) & 255, (i >>> 24) & 255]);
    h = sha256Bytes(concatBytes(h, salt, counter));
  }
  return h;
}
async function derivePinHash(pin, salt, iterations, algo) {
  if (algo === 'pbkdf2' && window.crypto && window.crypto.subtle) {
    try {
      const key = await window.crypto.subtle.importKey('raw', utf8Bytes(pin), 'PBKDF2', false, ['deriveBits']);
      const bits = await window.crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
      return new Uint8Array(bits);
    } catch (_) {}
  }
  return loopPinHash(pin, salt, algo === 'pbkdf2' ? Math.min(iterations, 60000) : iterations);
}
function constantTimeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function pinPolicy(pin) { return /^\d{4,8}$/.test(String(pin || '')); }

async function createPinRecord(pin) {
  const salt = randomBytes(16);
  const canSubtle = !!(window.crypto && window.crypto.subtle);
  const algo = canSubtle ? 'pbkdf2' : 'loop';
  const iterations = canSubtle ? 210000 : 60000;
  const hash = await derivePinHash(pin, salt, iterations, algo);
  return { salt: bytesToB64(salt), verifier: bytesToB64(hash), algo, iterations };
}
async function verifyPinRecord(pin, sec) {
  if (!sec || !sec.salt || !sec.verifier) return false;
  try {
    const salt = b64ToBytes(sec.salt);
    const hash = await derivePinHash(pin, salt, sec.iterations, sec.algo);
    return constantTimeEqual(bytesToB64(hash), sec.verifier);
  } catch (_) { return false; }
}

/* ---------- estado y datos de ejemplo ---------- */
let state = loadInitialState();
let ui = {
  view: 'accounts',
  month: startOfMonth(todayDate()),
  movementScope: 'month',
  search: '',
  accountFilter: 'all',
  reportType: 'expense',
  selectedDay: null,
  locked: false,
  selectedAccount: 'all',
  collapsedGroups: {},
  detailTab: 'resumen',
  chartPeriod: '1M',
  chartMode: 'money',
  sidebarCollapsed: false,
  quickOptionsOpen: false
};
let idleTimer = null;

function makeAccount(id, name, type, initial, extra) {
  return Object.assign({ id, name, type, initial, color: '', limit: type === 'credito' ? DEFAULT_CREDIT_LIMIT : 0, statementDay: 0, paymentDay: 0, logo: '', logoSource: '', bankUrl: '' }, extra || {});
}
function makeTx(id, type, amount, accountId, category, date, note, extra) {
  return Object.assign({ id, type, amount, accountId, toAccountId: '', category, date, note, recurringId: '' }, extra || {});
}
function seedDemoState() {
  const now = todayDate();
  const accounts = [
    makeAccount('acc-cash', 'Efectivo', 'efectivo', 2500, { color: 'verde' }),
    makeAccount('acc-bank', 'Cuenta principal', 'banco', 38500, { color: 'azul' }),
    makeAccount('acc-credit', 'Tarjeta Oro', 'credito', -6800, { color: 'vino', limit: 50000, statementDay: 20, paymentDay: 5 }),
    makeAccount('acc-savings', 'Ahorro', 'ahorro', 120000, { color: 'turquesa' })
  ];
  const contacts = [
    { id: 'con-juan', name: 'Juan Pérez', note: 'Compañero de trabajo' },
    { id: 'con-maria', name: 'María López', note: 'Familia' },
    { id: 'con-soriana', name: 'Soriana', note: 'Supermercado' },
    { id: 'con-oxxo', name: 'Oxxo', note: 'Tienda de conveniencia' }
  ];
  const budgets = [
    { category: 'Comida', limit: 7000 }, { category: 'Transporte', limit: 2500 },
    { category: 'Vivienda', limit: 9000 }, { category: 'Servicios', limit: 3000 },
    { category: 'Salud', limit: 1500 }, { category: 'Ocio', limit: 2500 },
    { category: 'Compras', limit: 2000 }, { category: 'Otros', limit: 1000 }
  ];
  const recurrings = [
    { id: 'rec-rent', name: 'Renta', amount: 9000, frequency: 'mensual', day: 1, month: now.getMonth() + 1, accountId: 'acc-bank', category: 'Vivienda' },
    { id: 'rec-internet', name: 'Internet', amount: 699, frequency: 'mensual', day: 5, month: now.getMonth() + 1, accountId: 'acc-bank', category: 'Servicios' },
    { id: 'rec-netflix', name: 'Netflix', amount: 249, frequency: 'mensual', day: 15, month: now.getMonth() + 1, accountId: 'acc-credit', category: 'Ocio' },
    { id: 'rec-gym', name: 'Gimnasio', amount: 850, frequency: 'mensual', day: 10, month: now.getMonth() + 1, accountId: 'acc-bank', category: 'Salud' },
    { id: 'rec-insurance', name: 'Seguro anual', amount: 6500, frequency: 'anual', day: 28, month: now.getMonth() + 1, accountId: 'acc-bank', category: 'Servicios' }
  ];
  const txs = [];
  let seq = 0;
  const add = (type, amount, accountId, category, date, note, extra) => {
    txs.push(makeTx('seed-' + (++seq), type, amount, accountId, category, date, note, extra));
  };
  const safeDate = (y, m, day) => {
    const dd = clampDayToMonth(y, m, day);
    return y + '-' + pad2(m + 1) + '-' + pad2(dd);
  };
  const isPastOrToday = (dateStr) => { const d = parseYMD(dateStr); return d && d <= now; };

  for (let back = 4; back >= 0; back--) {
    const md = addMonths(now, -back);
    const y = md.getFullYear(), m = md.getMonth();
    const isCurrent = back === 0;
    const push = (type, amount, accountId, category, day, note, extra) => {
      const date = safeDate(y, m, day);
      if (isCurrent && !isPastOrToday(date)) return;
      add(type, amount, accountId, category, date, note, extra);
    };
    push('ingreso', 25000, 'acc-bank', 'Sueldo', 1, 'Sueldo mensual');
    push('ingreso', 3200, 'acc-bank', 'Extras', 18, 'Proyecto freelance');
    push('gasto', 9000, 'acc-bank', 'Vivienda', 1, 'Renta', { recurringId: 'rec-rent' });
    push('gasto', 699, 'acc-bank', 'Servicios', 5, 'Internet', { recurringId: 'rec-internet' });
    push('gasto', 850, 'acc-bank', 'Salud', 10, 'Gimnasio', { recurringId: 'rec-gym' });
    if (!isCurrent) {
      push('gasto', 249, 'acc-credit', 'Ocio', 15, 'Netflix', { recurringId: 'rec-netflix' });
      if (m + 1 === recurrings[4].month) push('gasto', 6500, 'acc-bank', 'Servicios', 28, 'Seguro anual', { recurringId: 'rec-insurance' });
    }
    const groceries = [[3, 1250, 'acc-cash'], [8, 980, 'acc-bank'], [14, 1430, 'acc-credit'], [21, 1100, 'acc-cash'], [27, 870, 'acc-bank']];
    groceries.forEach((g, i) => push('gasto', g[1] + back * 17, g[2], 'Comida', g[0], i === 0 ? 'Súper semanal' : 'Despensa', { contactId: 'con-soriana' }));
    [[4, 450, 'acc-cash'], [11, 600, 'acc-bank'], [19, 380, 'acc-cash'], [25, 520, 'acc-bank']].forEach((t, i) => push('gasto', t[1], t[2], 'Transporte', t[0], i % 2 ? 'Gasolina' : 'Transporte'));
    push('gasto', 1250, 'acc-bank', 'Servicios', 7, 'Luz');
    push('gasto', 480, 'acc-bank', 'Servicios', 12, 'Agua');
    push('gasto', 600, 'acc-credit', 'Ocio', 9, 'Cine y cena', { contactId: 'con-juan' });
    push('gasto', 450, 'acc-credit', 'Ocio', 22, 'Salida');
    push('gasto', 1200, 'acc-credit', 'Compras', 6, 'Ropa');
    push('gasto', 890, 'acc-credit', 'Compras', 20, 'Accesorios');
    push('gasto', 350, 'acc-cash', 'Salud', 16, 'Farmacia');
    push('gasto', 300, 'acc-cash', 'Otros', 23, 'Varios');
    push('transferencia', 5000, 'acc-bank', 'Transferencia', 2, 'Ahorro mensual', { toAccountId: 'acc-savings' });
    push('transferencia', 3500, 'acc-bank', 'Transferencia', 3, 'Pago tarjeta', { toAccountId: 'acc-credit' });
    push('transferencia', 2000, 'acc-bank', 'Transferencia', 4, 'Retiro efectivo', { toAccountId: 'acc-cash' });
  }
  return sanitizeState({
    version: APP_VERSION,
    accounts, transactions: txs, budgets, recurrings, contacts,
    settings: { currency: 'MXN', hideAmounts: false, security: defaultSecurity() }
  });
}

/* ---------- cálculos ---------- */
function accountBalance(id) {
  const acc = accountById(id);
  if (!acc) return 0;
  let total = Number(acc.initial) || 0;
  for (const t of state.transactions) {
    const amt = Number(t.amount) || 0;
    if (t.type === 'ingreso' && t.accountId === id) total += amt;
    else if (t.type === 'gasto' && t.accountId === id) total -= amt;
    else if (t.type === 'transferencia') {
      if (t.accountId === id) total -= amt;
      if (t.toAccountId === id) total += amt;
    }
  }
  return total;
}
function totalNetWorth() {
  return state.accounts.reduce((sum, a) => sum + accountBalance(a.id), 0);
}
function chartPeriodInfo(period) {
  return CHART_PERIODS[period] || CHART_PERIODS['1M'];
}
function periodStartDate(period) {
  return addDays(todayDate(), -(chartPeriodInfo(period).days - 1));
}
function periodStartStr(period) {
  return ymd(periodStartDate(period));
}
function accountGroups() {
  const groups = [];
  for (const g of ACCOUNT_GROUPS) {
    const accounts = state.accounts.filter(a => g.types.indexOf(a.type) !== -1);
    if (!accounts.length) continue;
    const total = accounts.reduce((sum, a) => sum + accountBalance(a.id), 0);
    groups.push({ key: g.key, label: g.label, accounts, total });
  }
  return groups;
}
function balanceOnDate(accountId, dateStr) {
  const all = accountId === 'all';
  const target = all ? null : accountById(accountId);
  if (!all && !target) return 0;
  const includeAll = dateStr >= ymd(todayDate());
  let total = 0;
  if (all) {
    for (const a of state.accounts) total += Number(a.initial) || 0;
  } else {
    total = Number(target.initial) || 0;
  }
  for (const t of state.transactions) {
    if (!t || typeof t.date !== 'string') continue;
    if (!includeAll && t.date > dateStr) continue;
    const amt = Number(t.amount) || 0;
    if (t.type === 'ingreso') {
      if (all ? !!accountById(t.accountId) : t.accountId === accountId) total += amt;
    } else if (t.type === 'gasto') {
      if (all ? !!accountById(t.accountId) : t.accountId === accountId) total -= amt;
    } else if (t.type === 'transferencia') {
      if (all) continue;
      if (t.accountId === accountId) total -= amt;
      if (t.toAccountId === accountId) total += amt;
    }
  }
  return total;
}
function accountBalanceSeries(accountId, period) {
  const info = chartPeriodInfo(period);
  const today = todayDate();
  const start = addDays(today, -(info.days - 1));
  const prev = addDays(start, -1);
  const points = [];
  for (let i = 0; i < info.days; i++) {
    const ds = ymd(addDays(start, i));
    points.push({ date: ds, value: balanceOnDate(accountId, ds) });
  }
  const opening = balanceOnDate(accountId, ymd(prev));
  const closing = points.length ? points[points.length - 1].value : opening;
  const delta = closing - opening;
  let pct = 0;
  if (Math.abs(opening) > 0.005) pct = (delta / Math.abs(opening)) * 100;
  else pct = Math.abs(delta) > 0.005 ? null : 0;
  return { start: ymd(start), end: ymd(today), opening, closing, delta, pct, points, days: info.days, period: info.label };
}
function periodTransactions(accountId, period) {
  const start = periodStartStr(period);
  const end = ymd(todayDate());
  return state.transactions.filter(t => {
    if (!t || typeof t.date !== 'string' || t.date < start || t.date > end) return false;
    if (accountId === 'all') return true;
    return t.accountId === accountId || t.toAccountId === accountId;
  }).sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
}
function periodFlow(accountId, period) {
  let income = 0, expense = 0, count = 0;
  for (const t of periodTransactions(accountId, period)) {
    const amt = Number(t.amount) || 0;
    if (t.type === 'ingreso') income += amt;
    else if (t.type === 'gasto') expense += amt;
    count++;
  }
  return { income, expense, net: income - expense, count };
}
function todayFlow(accountId) {
  const today = ymd(todayDate());
  let income = 0, expense = 0, count = 0;
  for (const t of state.transactions) {
    if (!t || t.date !== today) continue;
    if (accountId !== 'all' && t.accountId !== accountId && t.toAccountId !== accountId) continue;
    const amt = Number(t.amount) || 0;
    if (t.type === 'ingreso') income += amt;
    else if (t.type === 'gasto') expense += amt;
    count++;
  }
  return { income, expense, net: income - expense, count };
}
function sideMetrics() {
  let liabilities = 0, cash = 0, investments = 0;
  for (const a of state.accounts) {
    const b = accountBalance(a.id);
    if (b < 0) liabilities += b;
    if (a.type === 'inversion') investments += b;
    else if (a.type === 'efectivo' || a.type === 'banco' || a.type === 'ahorro') cash += b;
  }
  const today = todayFlow('all');
  return { liabilities, today: today.net, cash, investments };
}
function transactionsInMonth(monthDate) {
  const key = monthKey(monthDate);
  return state.transactions.filter(t => monthKeyOf(t.date) === key);
}
function monthTotals(monthDate) {
  let income = 0, expense = 0;
  for (const t of transactionsInMonth(monthDate)) {
    if (t.type === 'ingreso') income += Number(t.amount) || 0;
    else if (t.type === 'gasto') expense += Number(t.amount) || 0;
  }
  return { income, expense };
}
function spentByCategory(monthDate) {
  const map = {};
  categoriesFor('expense').forEach(c => { map[c] = 0; });
  for (const t of transactionsInMonth(monthDate)) {
    if (t.type === 'gasto') map[t.category] = (map[t.category] || 0) + (Number(t.amount) || 0);
  }
  return map;
}
function incomeByCategory(monthDate) {
  const map = {};
  categoriesFor('ingreso').forEach(c => { map[c] = 0; });
  for (const t of transactionsInMonth(monthDate)) {
    if (t.type === 'ingreso') map[t.category] = (map[t.category] || 0) + (Number(t.amount) || 0);
  }
  return map;
}
function budgetSummary(monthDate) {
  const spent = spentByCategory(monthDate);
  let total = 0, used = 0;
  for (const b of state.budgets) {
    total += b.limit;
    used += spent[b.category] || 0;
  }
  return { total, used, available: total - used, spent };
}

/* ---------- ocurrencias de pagos programados ---------- */
function recurringOccurrence(r, year, month) {
  if (!r || !Number.isFinite(year) || !Number.isFinite(month)) return null;
  if (r.frequency === 'anual' && (Number(r.month) || 1) !== month + 1) return null;
  const day = clampDayToMonth(year, month, Number(r.day) || 1);
  return new Date(year, month, day);
}
function occurrenceDateStr(r, year, month) {
  const d = recurringOccurrence(r, year, month);
  return d ? ymd(d) : null;
}
function recurringPaidInMonth(r, year, month) {
  const key = year + '-' + pad2(month + 1);
  const due = recurringOccurrence(r, year, month);
  if (!due) return false;
  const dueStr = ymd(due);
  for (const t of state.transactions) {
    if (t.type !== 'gasto' || monthKeyOf(t.date) !== key) continue;
    if (t.recurringId === r.id) return true;
    if (normalizeText(t.note) === normalizeText(r.name) && Math.abs((Number(t.amount) || 0) - (Number(r.amount) || 0)) < 0.005) return true;
  }
  return false;
}
function recurringStatus(r, dateStr) {
  const due = parseYMD(dateStr);
  if (!due) return { key: 'pending', label: 'Pendiente' };
  const paid = recurringPaidInMonth(r, due.getFullYear(), due.getMonth());
  if (paid) return { key: 'paid', label: 'Pagado' };
  const diff = daysBetween(todayDate(), due);
  if (diff < 0) return { key: 'overdue', label: 'Vencido' };
  if (diff === 0) return { key: 'today', label: 'Vence hoy' };
  return { key: 'pending', label: 'Pendiente' };
}
function occurrencesForMonth(monthDate) {
  const y = monthDate.getFullYear(), m = monthDate.getMonth();
  const out = [];
  for (const r of state.recurrings) {
    const d = recurringOccurrence(r, y, m);
    if (!d) continue;
    out.push({ r, date: ymd(d), dateObj: d, status: recurringStatus(r, ymd(d)) });
  }
  out.sort((a, b) => a.date.localeCompare(b.date) || a.r.name.localeCompare(b.r.name, 'es'));
  return out;
}
function pendingSummary() {
  const today = todayDate();
  const current = startOfMonth(today);
  const next = addMonths(today, 1);
  const weekStart = startOfWeekMonday(today);
  const weekEnd = addDays(weekStart, 6);
  const nextWeekStart = addDays(weekStart, 7);
  const nextWeekEnd = addDays(weekStart, 13);
  const all = [];
  for (const md of [current, next]) {
    for (const occ of occurrencesForMonth(md)) {
      if (occ.status.key === 'paid') continue;
      all.push(occ);
    }
  }
  const inRange = (d, a, b) => d >= a && d <= b;
  const sum = list => list.reduce((s, o) => s + (Number(o.r.amount) || 0), 0);
  const currentMonth = all.filter(o => o.dateObj.getFullYear() === today.getFullYear() && o.dateObj.getMonth() === today.getMonth());
  const thisWeek = all.filter(o => inRange(o.dateObj, today, weekEnd));
  const nextWeek = all.filter(o => inRange(o.dateObj, nextWeekStart, nextWeekEnd));
  const nextMonth = all.filter(o => o.dateObj.getFullYear() === next.getFullYear() && o.dateObj.getMonth() === next.getMonth());
  return {
    thisMonth: sum(currentMonth), thisWeek: sum(thisWeek),
    nextWeek: sum(nextWeek), nextMonth: sum(nextMonth)
  };
}

/* ---------- errores al nativo (sin datos del usuario) ---------- */
try {
  window.addEventListener('error', ev => {
    if (!IS_NATIVE) return;
    try { nativePost({ type: 'log', message: String(ev.message || 'Error JS').slice(0, 400) }); } catch (_) {}
  });
  window.addEventListener('unhandledrejection', () => {
    if (!IS_NATIVE) return;
    try { nativePost({ type: 'log', message: 'Promesa rechazada' }); } catch (_) {}
  });
} catch (_) {}
