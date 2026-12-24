// Pruebas funcionales de Kubo (se ejecutan dentro del WKWebView con el arnés KUBO_TEST_JS).
const out = [];
const ok = (name, cond, extra = '') => out.push({ name, pass: !!cond, extra: cond ? '' : String(extra) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const closeEnough = (a, b, eps = 0.011) => Math.abs(a - b) < eps;
const submitForm = async (wait = 140) => {
  const form = document.querySelector('#modalForm');
  if (!form) return false;
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await sleep(wait);
  return true;
};
const setVal = (sel, value) => {
  const el = document.querySelector(sel);
  if (!el) return false;
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
};
const makeTestPng = (color = '#1464a5') => {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 8, 8);
  return c.toDataURL('image/png');
};

try {
  // ---------- aceptación legal en el primer arranque ----------
  ok('aviso legal aparece y bloquea el primer arranque', legalGateShowing() && !legalAccepted() && document.body.classList.contains('legal-locked') && document.querySelector('#appShell').hasAttribute('inert'), JSON.stringify(state.settings.legal));
  ok('aceptación pendiente se guarda como no aceptada', sanitizeState({ settings: { legal: { accepted: true, version: '0.0', acceptedAt: '2026-01-01' } } }).settings.legal.accepted === false);
  ok('aceptación vigente se conserva al sanitizar', sanitizeState({ settings: { legal: { accepted: true, version: LEGAL_VERSION, acceptedAt: '2026-12-20T00:00:00.000Z' } } }).settings.legal.accepted === true);
  ok('el aviso legal ofrece 3 documentos', document.querySelectorAll('#legalGateTabs .legal-tab').length === 3 && document.querySelector('#legalGateContent').textContent.includes('1. Aceptación'), document.querySelectorAll('#legalGateTabs .legal-tab').length + ' :: ' + document.querySelector('#legalGateContent').textContent.slice(0, 60));
  document.querySelector('#legalGate [data-action="legal-tab"][data-doc="privacy"]').click();
  await sleep(20);
  ok('pestaña de aviso de privacidad muestra su contenido', document.querySelector('#legalGateContent').textContent.includes('Responsable y alcance') && document.querySelector('#legal-tab-privacy').getAttribute('aria-selected') === 'true');
  document.querySelector('#legalGate [data-action="legal-tab"][data-doc="eula"]').click();
  await sleep(20);
  ok('pestaña de EULA muestra la licencia MIT', document.querySelector('#legalGateContent').textContent.includes('Licencia otorgada') && /licencia personal/i.test(document.querySelector('#legalGateContent').textContent) && /licencia MIT/i.test(document.querySelector('#legalGateContent').textContent));
  document.querySelector('#legalGate [data-action="legal-tab"][data-doc="terms"]').click();
  await sleep(20);
  document.querySelector('#legalAcceptBtn').click();
  await sleep(40);
  const savedLegal = sanitizeState(JSON.parse(window.kubo.snapshot())).settings.legal;
  ok('aceptar cierra el aviso y desbloquea la interfaz', !legalGateShowing() && legalAccepted() && !document.body.classList.contains('legal-locked') && !document.querySelector('#appShell').hasAttribute('inert') && !document.querySelector('#lockScreen').hasAttribute('inert'));
  ok('aceptación guarda versión y fecha', state.settings.legal.version === LEGAL_VERSION && !!state.settings.legal.acceptedAt && legalAcceptedAtText().length > 0 && savedLegal.accepted === true, JSON.stringify(state.settings.legal));
  ok('el aviso legal no reaparece tras aceptar', (() => { showLegalGateIfNeeded(); return !legalGateShowing(); })());

  // ---------- semilla e invariantes ----------
  ok('4 cuentas de ejemplo', state.accounts.length === 4, state.accounts.length);
  ok('8 presupuestos de ejemplo', state.budgets.length === 8, state.budgets.length);
  ok('5 pagos programados de ejemplo', state.recurrings.length === 5, state.recurrings.length);
  const keys = [...new Set(state.transactions.map(t => monthKeyOf(t.date)))].sort();
  ok('5 meses de movimientos', keys.length === 5, keys.join(','));
  const today = ymd(todayDate());
  ok('sin movimientos con fecha futura', state.transactions.every(t => t.date <= today), state.transactions.filter(t => t.date > today).map(t => t.date).join(','));

  const init = state.accounts.reduce((s, a) => s + Number(a.initial || 0), 0);
  const inc = state.transactions.filter(t => t.type === 'ingreso').reduce((s, t) => s + t.amount, 0);
  const exp = state.transactions.filter(t => t.type === 'gasto').reduce((s, t) => s + t.amount, 0);
  ok('patrimonio = inicial + ingresos - gastos', closeEnough(totalNetWorth(), init + inc - exp), `${totalNetWorth()} vs ${init + inc - exp}`);

  for (const a of state.accounts) {
    let b = a.initial;
    for (const t of state.transactions) {
      if (t.type === 'ingreso' && t.accountId === a.id) b += t.amount;
      else if (t.type === 'gasto' && t.accountId === a.id) b -= t.amount;
      else if (t.type === 'transferencia') {
        if (t.accountId === a.id) b -= t.amount;
        if (t.toAccountId === a.id) b += t.amount;
      }
    }
    ok('saldo correcto de ' + a.name, closeEnough(b, accountBalance(a.id)), `${b} vs ${accountBalance(a.id)}`);
  }
  const cur = monthTotals(startOfMonth(todayDate()));
  const spentCur = spentByCategory(startOfMonth(todayDate()));
  ok('gastos por categoría suman el total del mes', closeEnough(Object.values(spentCur).reduce((s, v) => s + v, 0), cur.expense), `${Object.values(spentCur).reduce((s, v) => s + v, 0)} vs ${cur.expense}`);
  const sums = budgetSummary(startOfMonth(todayDate()));
  ok('resumen de presupuesto coherente', closeEnough(sums.total, 28500) && closeEnough(sums.available, sums.total - sums.used), JSON.stringify(sums));

  // ---------- ocurrencias y fechas límite ----------
  const rM = { frequency: 'mensual', day: 31, month: 1 };
  ok('día 31 en feb 2027 -> 28', ymd(recurringOccurrence(rM, 2027, 1)) === '2027-02-28', ymd(recurringOccurrence(rM, 2027, 1)));
  ok('día 31 en feb 2028 -> 29', ymd(recurringOccurrence(rM, 2028, 1)) === '2028-02-29', ymd(recurringOccurrence(rM, 2028, 1)));
  ok('día 31 en abril -> 30', ymd(recurringOccurrence(rM, 2027, 3)) === '2027-04-30', ymd(recurringOccurrence(rM, 2027, 3)));
  const rA = { frequency: 'anual', day: 31, month: 2 };
  ok('anual solo aparece en su mes', !!recurringOccurrence(rA, 2027, 1) && recurringOccurrence(rA, 2027, 2) === null);
  ok('anual con día 31 en feb -> 28', ymd(recurringOccurrence(rA, 2027, 1)) === '2027-02-28');
  ok('fecha de corte/pago se ajusta al último día del mes', ymd(creditDayDate(2027, 1, 31)) === '2027-02-28' && ymd(creditDayDate(2028, 1, 31)) === '2028-02-29' && creditDayDate(2027, 3, 31).getDate() === 30);
  ok('fecha de corte/pago inválida no genera fecha', creditDayDate(2027, 0, 0) === null && creditDayDate(2027, 0, 32) === null && creditDayDate(2027, 0, 'x') === null);
  ok('próxima fecha de tarjeta se calcula desde hoy', (() => {
    const accD = { type: 'credito', statementDay: 31, paymentDay: 1 };
    const from = new Date(2027, 1, 15);
    const nextD = creditNextDates(accD, from);
    return ymd(nextD.cut) === '2027-02-28' && ymd(nextD.pay) === '2027-03-01';
  })());

  ui.month = startOfMonth(todayDate());
  const occ = occurrencesForMonth(ui.month);
  ok('ocurrencias del mes actual', occ.length >= 4, occ.length);
  const netflixOcc = occ.find(o => o.r.id === 'rec-netflix');
  ok('Netflix existe en el mes', !!netflixOcc);
  const yNow = ui.month.getFullYear(), mNow = ui.month.getMonth();
  // pago detectado por nombre y monto (sin recurringId)
  const savedCount = state.transactions.length;
  state.transactions.push({ id: 'test-match', type: 'gasto', amount: 249, accountId: 'acc-cash', toAccountId: '', category: 'Ocio', date: occurrenceDateStr(netflixOcc.r, yNow, mNow), note: '  NETFLIX ', recurringId: '' });
  ok('pagado por nombre y monto', recurringPaidInMonth(netflixOcc.r, yNow, mNow));
  state.transactions.pop();
  ok('el pago manual no altera el estado', state.transactions.length === savedCount);

  // marcar pagado (seguro anual)
  const ins = state.recurrings.find(r => r.id === 'rec-insurance');
  const insDate = occurrenceDateStr(ins, yNow, mNow);
  const insBefore = state.transactions.length;
  const bankBefore = accountBalance('acc-bank');
  await markRecurringPaid('rec-insurance', insDate);
  ok('seguro anual queda pagado', recurringPaidInMonth(ins, yNow, mNow));
  ok('se registra un gasto en la fecha de vencimiento', state.transactions.some(t => t.recurringId === 'rec-insurance' && t.date === insDate && closeEnough(t.amount, 6500)));
  ok('el gasto baja el saldo del banco', closeEnough(accountBalance('acc-bank'), bankBefore - 6500), `${accountBalance('acc-bank')} vs ${bankBefore - 6500}`);
  ok('marcar pagado una vez crea un solo gasto', state.transactions.length === insBefore + 1);
  await markRecurringPaid('rec-insurance', insDate);
  ok('marcar pagado de nuevo no duplica', state.transactions.length === insBefore + 1);

  // ---------- cuentas: alta, escape y borrado ----------
  openAccountDialog();
  ok('diálogo de cuenta abierto', !document.querySelector('#modalRoot').hidden && !!document.querySelector('#accName'));
  setVal('#accName', '<b>Cuenta XSS</b>');
  setVal('#accType', 'inversion');
  setVal('#accInitial', '-1500.5');
  await submitForm();
  const newAcc = state.accounts.find(a => a.name === '<b>Cuenta XSS</b>');
  ok('cuenta agregada con saldo negativo', !!newAcc && newAcc.type === 'inversion' && closeEnough(newAcc.initial, -1500.5), JSON.stringify(newAcc));
  ok('modal de cuenta se cerró', document.querySelector('#modalRoot').hidden);
  setView('accounts');
  ok('nombre con HTML se muestra como texto', !document.querySelector('#viewContent b') && document.querySelector('#viewContent').textContent.includes('<b>Cuenta XSS</b>'));

  if (newAcc) {
    const pDel = deleteAccount(newAcc.id);
    await sleep(40);
    await submitForm();
    await pDel;
    ok('cuenta vacía eliminada', !state.accounts.some(a => a.id === newAcc.id));
  }
  await deleteAccount('acc-bank');
  ok('cuenta con movimientos no se elimina', !!accountById('acc-bank'));

  // ---------- personalización de cuentas: color, edición y crédito ----------
  const seedCredit = accountById('acc-credit');
  ok('tarjeta de crédito de ejemplo tiene límite', !!seedCredit && seedCredit.limit === 50000 && closeEnough(creditLimitOf(seedCredit), 50000) && closeEnough(creditAvailable(seedCredit), accountBalance('acc-credit') + 50000), seedCredit ? JSON.stringify(seedCredit) + ' disp=' + creditAvailable(seedCredit) : 'sin tarjeta');
  setView('accounts');
  ok('cuentas de ejemplo usan colores distintos', state.accounts.length >= 2 && !!state.accounts[0].color && state.accounts[0].color !== state.accounts[1].color, state.accounts.map(a => a.color).join(','));
  const seededOld = sanitizeState({ accounts: [{ id: 'a', name: 'Vieja', type: 'credito', initial: -100, limit: -5, color: '<script>' }] }).accounts[0];
  ok('migración: crédito sin límite recibe límite por defecto y color inválido se limpia', seededOld.limit === DEFAULT_CREDIT_LIMIT && seededOld.color === '' && seededOld.statementDay === 0 && seededOld.paymentDay === 0, JSON.stringify(seededOld));
  const seededDays = sanitizeState({ accounts: [
    { id: 'c1', name: 'Tarjeta', type: 'credito', limit: 1000, statementDay: 20, paymentDay: 5 },
    { id: 'c2', name: 'Mala', type: 'credito', limit: 1000, statementDay: 32, paymentDay: 'x' },
    { id: 'c3', name: 'Banco', type: 'banco', statementDay: 10, paymentDay: 15 }
  ] }).accounts;
  ok('sanitizar conserva fechas válidas de crédito y descarta inválidas o de otros tipos', seededDays[0].statementDay === 20 && seededDays[0].paymentDay === 5 && seededDays[1].statementDay === 0 && seededDays[1].paymentDay === 0 && seededDays[2].statementDay === 0 && seededDays[2].paymentDay === 0, JSON.stringify(seededDays));
  ok('tarjeta de crédito de ejemplo tiene fechas de corte y pago', seedCredit.statementDay === 20 && seedCredit.paymentDay === 5 && creditStatementDay(seedCredit) === 20 && creditPaymentDay(seedCredit) === 5, JSON.stringify(seedCredit));

  openAccountDialog();
  ok('diálogo de cuenta muestra selector de color y límite oculto para no crédito', document.querySelectorAll('#accColorGrid .acc-color-opt').length === Object.keys(ACCOUNT_COLORS).length && document.querySelector('#accLimitWrap').hidden && document.querySelector('#accColor').value === 'verde');
  ok('fechas de corte y pago ocultas y deshabilitadas para no crédito', document.querySelector('#accCreditDatesWrap').hidden && document.querySelector('#accStatementDay').disabled && document.querySelector('#accPaymentDay').disabled);
  ok('imagen y URL del banco ocultas y deshabilitadas para efectivo', document.querySelector('#accBrandWrap').hidden && document.querySelector('#accBankUrl').disabled && document.querySelector('#accImagePick').disabled);
  setVal('#accName', 'Tarjeta Viajes');
  setVal('#accType', 'credito');
  ok('al elegir crédito aparece el límite y el color cambia a vino', !document.querySelector('#accLimitWrap').hidden && document.querySelector('#accColor').value === 'vino' && document.querySelector('#accLimit').value === '50000' && document.querySelector('#accInitialLabel').textContent === 'Deuda inicial');
  ok('al elegir crédito aparecen fechas de corte y pago habilitadas', !document.querySelector('#accCreditDatesWrap').hidden && !document.querySelector('#accStatementDay').disabled && !document.querySelector('#accPaymentDay').disabled);
  ok('al elegir crédito aparece la sección de imagen y URL del banco', !document.querySelector('#accBrandWrap').hidden && !document.querySelector('#accBankUrl').disabled && !document.querySelector('#accImagePick').disabled);
  document.querySelector('#accColorGrid [data-acc-color="lavanda"]').click();
  setVal('#accInitial', '-1000');
  setVal('#accLimit', '25000');
  setVal('#accStatementDay', '20');
  setVal('#accPaymentDay', '5');
  await submitForm();
  const travel = state.accounts.find(a => a.name === 'Tarjeta Viajes');
  ok('cuenta de crédito agregada con color, límite y fechas', !!travel && travel.type === 'credito' && travel.color === 'lavanda' && travel.limit === 25000 && closeEnough(creditLimitOf(travel), 25000) && travel.statementDay === 20 && travel.paymentDay === 5, JSON.stringify(travel));
  ok('crédito disponible inicial = límite - deuda', !!travel && closeEnough(creditAvailable(travel), 24000), travel ? creditAvailable(travel) : 'sin cuenta');
  ok('modal de cuenta de crédito se cerró', document.querySelector('#modalRoot').hidden);
  const travelCard = document.querySelector('#viewContent .detail-panel');
  ok('tarjeta de crédito muestra límite y disponible', !!travelCard && travelCard.textContent.includes('Crédito disponible') && travelCard.textContent.includes(formatMoney(24000)) && travelCard.textContent.includes('Límite') && travelCard.textContent.includes(formatMoney(25000)) && !!travelCard.querySelector('.credit-progress'), travelCard ? travelCard.textContent : 'sin tarjeta');
  const travelDates = travelCard ? travelCard.querySelector('.credit-dates') : null;
  ok('detalle de tarjeta muestra fecha de corte y de pago', !!travelDates && travelDates.textContent.includes('Corte día 20') && travelDates.textContent.includes('Pago día 5'), travelDates ? travelDates.textContent : 'sin fechas');
  const travelIconColor = travelCard ? getComputedStyle(travelCard.querySelector('.type-icon')).color : '';
  ok('color personalizado se aplica al icono de la cuenta', travelIconColor === 'rgb(124, 92, 214)', travelIconColor);

  // ---------- imagen/logo y URL del banco en tarjetas ----------
  const testLogo = makeTestPng();
  const testSiteLogo = makeTestPng('#0b4ea2');
  let siteFetchCalls = [];
  let siteFetchResult = null;
  window.__KUBO_FETCH_SITE_ICON__ = async url => {
    siteFetchCalls.push(url);
    if (typeof siteFetchResult === 'string') return siteFetchResult;
    throw new Error('Sin conexión de prueba');
  };
  const brandSan = sanitizeState({ accounts: [
    { id: 'b1', name: 'Crédito', type: 'credito', limit: 1000, logo: testLogo, bankUrl: 'bbva.mx' },
    { id: 'b2', name: 'Débito', type: 'banco', logo: testLogo, logoSource: 'site', bankUrl: 'https://www.santander.com.mx/tarjetas' },
    { id: 'b3', name: 'Efectivo', type: 'efectivo', logo: testLogo, bankUrl: 'bbva.mx' },
    { id: 'b4', name: 'Mal', type: 'credito', limit: 1000, logo: 'javascript:alert(1)', logoSource: 'site', bankUrl: 'javascript:alert(1)' }
  ] }).accounts;
  ok('sanitizar conserva logo y URL de banco solo en crédito y banco', brandSan[0].logo === testLogo && brandSan[0].logoSource === 'upload' && brandSan[0].bankUrl === 'https://bbva.mx/' && brandSan[1].logo === testLogo && brandSan[1].logoSource === 'site' && brandSan[1].bankUrl === 'https://www.santander.com.mx/tarjetas' && brandSan[2].logo === '' && brandSan[2].logoSource === '' && brandSan[2].bankUrl === '' && brandSan[3].logo === '' && brandSan[3].logoSource === '' && brandSan[3].bankUrl === '', JSON.stringify(brandSan.map(a => [a.type, !!a.logo, a.logoSource, a.bankUrl])));
  let httpIconRejected = false;
  try { await requestSiteIcon('http://bbva.mx'); } catch (_) { httpIconRejected = true; }
  ok('solicitar icono rechaza URLs sin HTTPS', httpIconRejected);
  let invalidIconRejected = false;
  siteFetchResult = 'no-es-una-imagen';
  try { await requestSiteIcon('https://bbva.mx'); } catch (_) { invalidIconRejected = true; }
  ok('solicitar icono rechaza respuestas que no son imágenes', invalidIconRejected && siteFetchCalls.indexOf('https://bbva.mx/') !== -1, siteFetchCalls.join(','));
  siteFetchResult = testSiteLogo;
  const fetchedDirect = await requestSiteIcon('www.bbva.mx');
  ok('solicitar icono devuelve el icono válido del sitio', fetchedDirect === testSiteLogo);
  siteFetchResult = null;
  siteFetchCalls = [];
  ok('URL de banco se normaliza y rechaza esquemas no seguros', normalizeBankUrl('www.bbva.mx') === 'https://www.bbva.mx/' && normalizeBankUrl('http://banorte.com') === 'http://banorte.com/' && normalizeBankUrl('ftp://bbva.mx') === '' && normalizeBankUrl('javascript:alert(1)') === '' && normalizeBankUrl('hola') === '' && normalizeBankUrl('') === '', [normalizeBankUrl('www.bbva.mx'), normalizeBankUrl('hola')].join(' / '));
  ok('marca del banco genera iniciales y color desde el dominio', accountBrandInitials({ bankUrl: 'https://www.bbva.mx' }) === 'BB' && bankBrandColor({ bankUrl: 'https://www.bbva.mx' }) === '#1464a5' && accountBrandInitials({ bankUrl: 'https://www.santander.com.mx' }) === 'SA' && accountBrandInitials({ bankUrl: 'https://fondos.example.com' }) === 'FO' && accountBrandInitials({ bankUrl: '' }) === '', accountBrandInitials({ bankUrl: 'https://fondos.example.com' }));
  ok('logo de cuenta prioriza imagen sobre monograma y usa icono por defecto', accountLogoHTML({ type: 'credito', logo: testLogo, bankUrl: 'https://www.bbva.mx' }, 'lg').includes('<img src="' + testLogo + '"') && accountLogoHTML({ type: 'credito', logo: '', bankUrl: 'https://www.bbva.mx' }, 'lg').includes('>BB<') && accountLogoHTML({ type: 'credito', logo: '', bankUrl: '' }, 'lg').includes('<svg'));

  openAccountDialog(travel.id);
  const dialogFields = [...document.querySelectorAll('#modalForm .form-grid > .field')];
  const brandIndex = dialogFields.findIndex(f => f.id === 'accBrandWrap');
  const datesIndex = dialogFields.findIndex(f => f.id === 'accCreditDatesWrap');
  const colorIndex = dialogFields.findIndex(f => f.querySelector('#accColorGrid'));
  ok('personalización del banco queda al final del formulario', brandIndex === dialogFields.length - 1 && brandIndex > datesIndex && brandIndex > colorIndex && document.querySelector('#accBrandWrap').nextElementSibling === null, dialogFields.map(f => f.id || f.querySelector('label')?.textContent).join(' | '));
  ok('editar tarjeta muestra sección de imagen y URL del banco', !document.querySelector('#accBrandWrap').hidden && !document.querySelector('#accBankUrl').disabled && !document.querySelector('#accImagePick').disabled && !!document.querySelector('#accIconFetch') && !document.querySelector('#accIconFetch').disabled && !!document.querySelector('#accBrandPreview .icon'));
  siteFetchCalls = [];
  setVal('#accBankUrl', 'https://www.bbva.mx');
  await sleep(30);
  ok('URL del banco actualiza la vista previa con iniciales si no hay icono', document.querySelector('#accBrandPreview .acc-logo-mono')?.textContent === 'BB' && siteFetchCalls.length === 1 && siteFetchCalls[0] === 'https://www.bbva.mx/' && /Sin conexión de prueba/.test(document.querySelector('#accImageStatus')?.textContent || ''), siteFetchCalls.join(',') + ' :: ' + (document.querySelector('#accImageStatus')?.textContent || ''));
  setVal('#accImageData', testLogo);
  ok('imagen cargada se muestra en la vista previa y permite quitarla', document.querySelector('#accBrandPreview img')?.getAttribute('src') === testLogo && !document.querySelector('#accImageRemove').hidden);
  await submitForm();
  ok('editar tarjeta guarda imagen y URL del banco', travel.logo === testLogo && travel.bankUrl === 'https://www.bbva.mx/', JSON.stringify({ logo: (travel.logo || '').slice(0, 30), bankUrl: travel.bankUrl }));
  setView('accounts');
  const brandHero = document.querySelector('#viewContent .detail-panel .account-logo');
  const brandSide = document.querySelector('#sideAccounts .side-account[data-id="' + travel.id + '"] .side-acc-icon');
  ok('imagen del banco se muestra en el detalle y la barra lateral', !!brandHero?.querySelector('img[src="' + testLogo + '"]') && !!brandSide?.querySelector('img[src="' + testLogo + '"]') && document.querySelector('#viewContent .detail-title p')?.textContent.includes('bbva.mx'));

  openAccountDialog(travel.id);
  ok('editar tarjeta precarga imagen y URL del banco', document.querySelector('#accBankUrl').value === 'https://www.bbva.mx/' && document.querySelector('#accImageData').value === testLogo && document.querySelector('#accBrandPreview img')?.getAttribute('src') === testLogo && !document.querySelector('#accImageRemove').hidden);
  document.querySelector('#accImageRemove').click();
  ok('quitar imagen deja el monograma del banco', !document.querySelector('#accBrandPreview img') && document.querySelector('#accBrandPreview .acc-logo-mono')?.textContent === 'BB' && document.querySelector('#accImageRemove').hidden);
  setVal('#accBankUrl', 'javascript:alert(1)');
  await submitForm();
  ok('URL de banco inválida se rechaza', !document.querySelector('#modalRoot').hidden && /URL de banco válida/i.test(document.querySelector('.form-error')?.textContent || '') && travel.bankUrl === 'https://www.bbva.mx/', document.querySelector('.form-error')?.textContent || 'sin error');
  setVal('#accBankUrl', 'https://www.santander.com.mx');
  await submitForm();
  ok('guardar sin imagen usa el monograma de la nueva URL', travel.logo === '' && travel.bankUrl === 'https://www.santander.com.mx/' && document.querySelector('#viewContent .account-logo .acc-logo-mono')?.textContent === 'SA' && document.querySelector('#sideAccounts .side-account[data-id="' + travel.id + '"] .acc-logo-mono')?.textContent === 'SA', JSON.stringify({ logo: travel.logo, bankUrl: travel.bankUrl }));

  // ---------- descarga del icono del sitio (simulada) ----------
  openAccountDialog(travel.id);
  siteFetchResult = testSiteLogo;
  siteFetchCalls = [];
  setVal('#accBankUrl', 'https://www.bbva.mx');
  await sleep(40);
  ok('al escribir la URL se descarga y muestra el icono del sitio', document.querySelector('#accBrandPreview img')?.getAttribute('src') === testSiteLogo && document.querySelector('#accImageData').value === testSiteLogo && document.querySelector('#accImageSource').value === 'site' && siteFetchCalls.length === 1 && siteFetchCalls[0] === 'https://www.bbva.mx/' && /Icono obtenido/.test(document.querySelector('#accImageStatus')?.textContent || ''), siteFetchCalls.join(',') + ' :: ' + (document.querySelector('#accImageStatus')?.textContent || ''));
  await submitForm();
  ok('editar tarjeta guarda el icono descargado como sitio', travel.logo === testSiteLogo && travel.logoSource === 'site' && travel.bankUrl === 'https://www.bbva.mx/', JSON.stringify({ source: travel.logoSource, bankUrl: travel.bankUrl }));
  setView('accounts');
  ok('icono del sitio se muestra en el detalle y la barra lateral', !!document.querySelector('#viewContent .detail-panel .account-logo img[src="' + testSiteLogo + '"]') && !!document.querySelector('#sideAccounts .side-account[data-id="' + travel.id + '"] .side-acc-icon img[src="' + testSiteLogo + '"]'));

  openAccountDialog(travel.id);
  setVal('#accImageData', testLogo);
  setVal('#accImageSource', 'upload');
  siteFetchCalls = [];
  setVal('#accBankUrl', 'https://www.santander.com.mx');
  await sleep(30);
  ok('la imagen propia tiene prioridad y no se reemplaza al cambiar la URL', siteFetchCalls.length === 0 && document.querySelector('#accImageData').value === testLogo && document.querySelector('#accImageSource').value === 'upload' && document.querySelector('#accBrandPreview img')?.getAttribute('src') === testLogo, siteFetchCalls.join(','));
  siteFetchResult = testSiteLogo;
  document.querySelector('#accIconFetch').click();
  await sleep(40);
  ok('el botón Obtener icono reemplaza la imagen propia por el icono del sitio', document.querySelector('#accImageData').value === testSiteLogo && document.querySelector('#accImageSource').value === 'site' && siteFetchCalls.length === 1 && siteFetchCalls[0] === 'https://www.santander.com.mx/');
  closeModal(false);
  await sleep(20);

  openAccountDialog(travel.id);
  document.querySelector('#accImageRemove').click();
  siteFetchResult = testSiteLogo;
  siteFetchCalls = [];
  const urlInputNoChange = document.querySelector('#accBankUrl');
  urlInputNoChange.value = 'https://www.bbva.mx';
  urlInputNoChange.dispatchEvent(new Event('input', { bubbles: true }));
  await submitForm(220);
  ok('al guardar con URL sin icono se descarga el icono automáticamente', travel.logo === testSiteLogo && travel.logoSource === 'site' && travel.bankUrl === 'https://www.bbva.mx/' && siteFetchCalls.length === 1, siteFetchCalls.join(',') + ' :: ' + JSON.stringify({ logo: (travel.logo || '').slice(0, 24), source: travel.logoSource }));

  openAccountDialog(travel.id);
  setVal('#accType', 'banco');
  ok('cuenta de banco (débito) también muestra imagen y URL del banco', !document.querySelector('#accBrandWrap').hidden && !document.querySelector('#accBankUrl').disabled);
  setVal('#accType', 'efectivo');
  ok('cuenta no bancaria oculta y deshabilita imagen y URL del banco', document.querySelector('#accBrandWrap').hidden && document.querySelector('#accBankUrl').disabled && document.querySelector('#accImageData').disabled && document.querySelector('#accImagePick').disabled);
  document.querySelector('[data-action="close-modal"]')?.click();
  await sleep(30);
  delete window.__KUBO_FETCH_SITE_ICON__;

  openAccountDialog();
  setVal('#accName', 'Crédito sin límite');
  setVal('#accType', 'credito');
  setVal('#accLimit', '0');
  await submitForm();
  ok('tarjeta de crédito rechaza límite cero', !document.querySelector('#modalRoot').hidden && /límite de crédito/i.test(document.querySelector('.form-error')?.textContent || ''), document.querySelector('.form-error')?.textContent || 'sin error');
  document.querySelector('[data-action="close-modal"]')?.click();
  await sleep(30);

  openAccountDialog();
  setVal('#accName', 'Crédito fechas inválidas');
  setVal('#accType', 'credito');
  setVal('#accLimit', '5000');
  setVal('#accStatementDay', '32');
  setVal('#accPaymentDay', '5');
  await submitForm();
  const cutBad = !document.querySelector('#modalRoot').hidden && /fecha de corte/i.test(document.querySelector('.form-error')?.textContent || '');
  setVal('#accStatementDay', '20');
  setVal('#accPaymentDay', '0');
  await submitForm();
  const payBad = !document.querySelector('#modalRoot').hidden && /fecha de pago/i.test(document.querySelector('.form-error')?.textContent || '');
  ok('tarjeta rechaza fechas de corte y pago fuera de 1 a 31', cutBad && payBad && !state.accounts.some(a => a.name === 'Crédito fechas inválidas'), document.querySelector('.form-error')?.textContent || 'sin error');
  setVal('#accStatementDay', '');
  setVal('#accPaymentDay', '');
  await submitForm();
  const noDates = state.accounts.find(a => a.name === 'Crédito fechas inválidas');
  ok('fechas de corte y pago son opcionales al crear crédito', !!noDates && noDates.statementDay === 0 && noDates.paymentDay === 0 && !!noDates && document.querySelector('#modalRoot').hidden, JSON.stringify(noDates));
  if (noDates) {
    state.accounts = state.accounts.filter(a => a.id !== noDates.id);
    ui.selectedAccount = travel ? travel.id : 'all';
    renderAll();
  }

  if (travel) {
    openTransactionDialog();
    setVal('#txAmount', '500');
    setVal('#txAccount', travel.id);
    setVal('#txCategory', 'Comida');
    setVal('#txDate', today);
    setVal('#txNote', 'Compra tarjeta viajes');
    await submitForm();
    ok('gasto en tarjeta de crédito reduce el crédito disponible', closeEnough(creditAvailable(travel), 23500), creditAvailable(travel));
    openTransactionDialog();
    document.querySelector('#txTypeSeg [data-txtype="ingreso"]').click();
    setVal('#txAmount', '200');
    setVal('#txAccount', travel.id);
    setVal('#txDate', today);
    setVal('#txNote', 'Abono tarjeta viajes');
    await submitForm();
    ok('ingreso en tarjeta de crédito aumenta el crédito disponible', closeEnough(creditAvailable(travel), 23700), creditAvailable(travel));
    setView('accounts');
    const travelCard2 = document.querySelector('#viewContent .detail-panel');
    ok('tarjeta refleja el crédito disponible tras movimientos', !!travelCard2 && travelCard2.querySelector('.credit-line strong')?.textContent === formatMoney(23700) && travelCard2.querySelector('.credit-progress > span')?.style.width === '5.2%', travelCard2 ? travelCard2.querySelector('.credit-line strong')?.textContent + ' / ' + travelCard2.querySelector('.credit-progress > span')?.style.width : 'sin tarjeta');

    const bankPrePay = accountBalance('acc-bank');
    openTransactionDialog();
    document.querySelector('#txTypeSeg [data-txtype="transferencia"]').click();
    setVal('#txAmount', '300');
    setVal('#txAccount', 'acc-bank');
    setVal('#txTo', travel.id);
    setVal('#txDate', today);
    setVal('#txNote', 'Pago tarjeta viajes');
    await submitForm();
    ok('pago por transferencia a la tarjeta aumenta el crédito disponible', closeEnough(creditAvailable(travel), 24000) && closeEnough(accountBalance('acc-bank'), bankPrePay - 300), creditAvailable(travel) + ' / banco ' + accountBalance('acc-bank'));

    openAccountDialog(travel.id);
    ok('editar cuenta precarga nombre, color, límite y fechas', document.querySelector('#accName').value === 'Tarjeta Viajes' && document.querySelector('#accColor').value === 'lavanda' && document.querySelector('#accLimit').value === '25000' && !document.querySelector('#accLimitWrap').hidden && !document.querySelector('#accCreditDatesWrap').hidden && document.querySelector('#accStatementDay').value === '20' && document.querySelector('#accPaymentDay').value === '5');
    setVal('#accName', 'Tarjeta Viajes Plus');
    document.querySelector('#accColorGrid [data-acc-color="coral"]').click();
    setVal('#accLimit', '30000');
    setVal('#accStatementDay', '22');
    setVal('#accPaymentDay', '8');
    await submitForm();
    ok('editar cuenta actualiza nombre, color, límite y fechas sin perder movimientos', travel.name === 'Tarjeta Viajes Plus' && travel.color === 'coral' && travel.limit === 30000 && travel.statementDay === 22 && travel.paymentDay === 8 && state.transactions.filter(t => t.accountId === travel.id).length === 2 && state.transactions.filter(t => t.toAccountId === travel.id).length === 1, JSON.stringify(travel));
    ok('editar límite recalcula el crédito disponible', closeEnough(creditAvailable(travel), 29000), creditAvailable(travel));

    setView('accounts');
    const editBtn = document.querySelector('#viewContent .detail-panel [data-action="edit-account"]');
    editBtn?.click();
    await sleep(30);
    ok('botón editar cuenta abre el diálogo', !document.querySelector('#modalRoot').hidden && document.querySelector('#accName')?.value === 'Tarjeta Viajes Plus');
    closeModal(false);
    await sleep(20);

    openAccountDialog(travel.id);
    setVal('#accType', 'efectivo');
    await submitForm();
    ok('cambiar tarjeta a tipo no bancario quita imagen y URL', travel.type === 'efectivo' && travel.logo === '' && travel.bankUrl === '', JSON.stringify({ type: travel.type, logo: travel.logo, bankUrl: travel.bankUrl }));

    state.transactions = state.transactions.filter(t => t.accountId !== travel.id && t.toAccountId !== travel.id);
    state.accounts = state.accounts.filter(a => a.id !== travel.id);
    renderAll();
  }

  // ---------- rediseño: barra lateral agrupada, detalle y gráfica ----------
  ui.selectedAccount = 'all';
  setView('accounts');
  ok('vista de cuentas inicia en Todas las cuentas', ui.selectedAccount === 'all' && document.querySelector('#viewContent .detail-title h2')?.textContent === 'Todas las cuentas', document.querySelector('#viewContent .detail-title h2')?.textContent);
  const groupsNow = accountGroups();
  ok('cuentas agrupadas por tipo con totales', document.querySelectorAll('#sideAccounts .side-group').length === groupsNow.length && [...document.querySelectorAll('#sideAccounts .side-group')].every((el, i) => el.querySelector('.side-group-toggle span')?.textContent === groupsNow[i].label && el.querySelector('.side-group-total')?.textContent === formatMoney(groupsNow[i].total)), groupsNow.map(g => g.label + '=' + g.total).join(', '));
  ok('grupos de la barra lateral incluyen crédito, banco y efectivo', ['Tarjetas de crédito', 'Cuentas bancarias', 'Efectivo'].every(l => groupsNow.some(g => g.label === l)), groupsNow.map(g => g.label).join(','));
  ok('barra lateral muestra métricas Pasivos, Hoy, Efectivo e Inversión', document.querySelectorAll('#sideMetrics .side-metric').length === 4 && ['Pasivos', 'Hoy', 'Efectivo', 'Inversión'].every(l => [...document.querySelectorAll('#sideMetrics .sm-label')].some(e => e.textContent === l)), document.querySelector('#sideMetrics')?.textContent);
  ok('barra inferior tiene 5 pestañas', document.querySelectorAll('#nav .nav-btn').length === 5 && ['accounts', 'movements', 'budgets', 'recurring', 'reports'].every(v => !!document.querySelector('#nav .nav-btn[data-view="' + v + '"]')), document.querySelectorAll('#nav .nav-btn').length);
  const bankGroup = [...document.querySelectorAll('#sideAccounts .side-group')].find(g => g.querySelector('.side-group-toggle span')?.textContent === 'Cuentas bancarias');
  bankGroup?.querySelector('[data-action="toggle-account-group"]')?.click();
  await sleep(20);
  const collapsedBank = [...document.querySelectorAll('#sideAccounts .side-group')].find(g => g.classList.contains('collapsed'));
  ok('grupo de cuentas se pliega y oculta sus filas', !!collapsedBank && collapsedBank.querySelector('.side-group-toggle')?.getAttribute('aria-expanded') === 'false' && !collapsedBank.querySelector('.side-account'), collapsedBank ? collapsedBank.textContent : 'sin grupo');
  document.querySelector('#sideAccounts [data-action="toggle-account-group"][data-group="banco"]')?.click();
  await sleep(20);
  ok('grupo de cuentas se despliega de nuevo', !document.querySelector('#sideAccounts [data-action="toggle-account-group"][data-group="banco"]')?.closest('.side-group')?.classList.contains('collapsed'));
  state.accounts.push({ id: 'test-inv', name: 'Fondo Indexado', type: 'inversion', initial: 5000 });
  renderAll();
  ok('grupo Inversiones aparece al tener cuentas de inversión', accountGroups().some(g => g.key === 'inversion') && [...document.querySelectorAll('#sideAccounts .side-group-toggle span')].some(e => e.textContent === 'Inversiones'));
  state.accounts = state.accounts.filter(a => a.id !== 'test-inv');
  renderAll();
  document.querySelector('#sideAccounts [data-action="select-account"][data-id="acc-bank"]')?.click();
  await sleep(20);
  ok('clic en cuenta muestra su detalle', ui.selectedAccount === 'acc-bank' && document.querySelector('#viewContent .detail-title h2')?.textContent === 'Cuenta principal' && document.querySelector('#viewContent .detail-balance')?.textContent === formatMoney(accountBalance('acc-bank')), document.querySelector('#viewContent .detail-title h2')?.textContent);
  ok('fila activa de la barra lateral marca aria-current', document.querySelector('#sideAccounts .side-account.active')?.getAttribute('data-id') === 'acc-bank' && document.querySelector('#sideAccounts .side-account.active')?.getAttribute('aria-current') === 'true');
  ok('vista agregada muestra el patrimonio neto', (() => { selectAccount('all'); return document.querySelector('#viewContent .detail-title h2')?.textContent === 'Todas las cuentas' && document.querySelector('#viewContent .detail-balance')?.textContent === formatMoney(totalNetWorth()); })());
  const seriesAll = accountBalanceSeries('all', '1M');
  ok('serie de saldo usa datos reales y cierra en el saldo actual', seriesAll.points.length === 30 && closeEnough(seriesAll.closing, totalNetWorth()) && closeEnough(seriesAll.points[seriesAll.points.length - 1].value, totalNetWorth()) && closeEnough(seriesAll.opening, balanceOnDate('all', ymd(addDays(periodStartDate('1M'), -1)))), `${seriesAll.opening} -> ${seriesAll.closing}`);
  selectAccount('acc-bank');
  const svgChart = document.querySelector('#viewContent .detail-chart svg');
  ok('gráfica SVG de evolución con área, línea y puntos', !!svgChart && svgChart.getAttribute('role') === 'img' && !!svgChart.querySelector('.chart-line') && !!svgChart.querySelector('.chart-area') && !!svgChart.querySelector('.chart-dot') && svgChart.querySelectorAll('.chart-point').length === 30, svgChart ? svgChart.querySelectorAll('.chart-point').length : 'sin svg');
  ok('punto final de la gráfica describe fecha y saldo real', (() => { const t = svgChart?.querySelector('.chart-dot title')?.textContent || ''; return t.includes(ymd(todayDate())) && t.includes(formatMoney(accountBalance('acc-bank'))); })(), svgChart?.querySelector('.chart-dot title')?.textContent);
  ok('selector de periodo tiene 1S, 1M, 3M, 6M y 1A', [...document.querySelectorAll('#viewContent [data-action="chart-period"]')].map(b => b.getAttribute('data-period')).join(',') === '1S,1M,3M,6M,1A');
  document.querySelector('#viewContent [data-action="chart-period"][data-period="1A"]')?.click();
  await sleep(20);
  ok('cambiar periodo actualiza gráfica y estado', ui.chartPeriod === '1A' && document.querySelector('#viewContent [data-action="chart-period"][data-period="1A"]')?.getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#viewContent .chart-point').length === 365, document.querySelectorAll('#viewContent .chart-point').length);
  const moneyTicks = [...document.querySelectorAll('#viewContent .chart-axis')].map(e => e.textContent);
  ok('eje de la gráfica en modo dinero usa formato compacto', moneyTicks.some(t => /^−?\$/.test(t)), moneyTicks.join(' | '));
  document.querySelector('#viewContent [data-action="chart-mode"][data-mode="percent"]')?.click();
  await sleep(20);
  const pctTicks = [...document.querySelectorAll('#viewContent .chart-axis')].map(e => e.textContent);
  ok('modo porcentaje muestra variación en el eje', ui.chartMode === 'percent' && document.querySelector('#viewContent .detail-chart')?.getAttribute('data-mode') === 'percent' && pctTicks.some(t => /%$/.test(t)) && document.querySelector('#viewContent [data-action="chart-mode"][data-mode="percent"]')?.getAttribute('aria-pressed') === 'true', pctTicks.join(' | '));
  document.querySelector('#viewContent [data-action="chart-mode"][data-mode="money"]')?.click();
  await sleep(20);
  ok('modo dinero vuelve a mostrar saldos', ui.chartMode === 'money' && document.querySelector('#viewContent .detail-chart')?.getAttribute('data-mode') === 'money');
  ok('pestaña Resumen muestra 5 tarjetas y movimientos recientes', document.querySelectorAll('#viewContent .summary-card').length === 5 && document.querySelector('#viewContent [data-action="detail-tab"][data-tab="resumen"]')?.getAttribute('aria-selected') === 'true' && document.querySelectorAll('#viewContent .detail-tx-list .tx-row').length >= 1, document.querySelectorAll('#viewContent .summary-card').length);
  document.querySelector('#viewContent [data-action="detail-tab"][data-tab="movimientos"]')?.click();
  await sleep(20);
  const periodRows = document.querySelectorAll('#viewContent .detail-tx-list .tx-row').length;
  ok('pestaña Movimientos lista los movimientos del periodo', ui.detailTab === 'movimientos' && document.querySelector('#viewContent [data-action="detail-tab"][data-tab="movimientos"]')?.getAttribute('aria-selected') === 'true' && !document.querySelector('#viewContent .summary-cards') && periodRows === periodTransactions('acc-bank', ui.chartPeriod).length && periodRows >= 1, periodRows + ' vs ' + periodTransactions('acc-bank', ui.chartPeriod).length);
  document.querySelector('#viewContent [data-action="detail-tab"][data-tab="resumen"]')?.click();
  await sleep(20);
  const wasPriv = state.settings.hideAmounts;
  if (!wasPriv) togglePrivacy();
  const privMoneyTicks = [...document.querySelectorAll('#viewContent .chart-axis')].map(e => e.textContent).filter(t => t.includes('$') || t.includes('−'));
  const privTitleAmount = (document.querySelector('#viewContent .chart-dot title')?.textContent || '').split('·')[1] || '';
  ok('privacidad enmascara etiquetas y tooltips de la gráfica', privMoneyTicks.length === 5 && privMoneyTicks.every(t => t.includes('$***') && !/\d/.test(t)) && privTitleAmount.includes('******') && !/\d/.test(privTitleAmount), privMoneyTicks.join(' | ') + ' / ' + privTitleAmount);
  if (!wasPriv) togglePrivacy();
  const shownTicks = [...document.querySelectorAll('#viewContent .chart-axis')].map(e => e.textContent);
  ok('al desactivar privacidad las etiquetas vuelven a mostrar cifras', shownTicks.some(t => /\d/.test(t)) && !shownTicks.some(t => t.includes('$***')), shownTicks.slice(0, 3).join(' | '));
  document.querySelector('#sideToggle')?.click();
  await sleep(20);
  ok('botón pliega la barra lateral', ui.sidebarCollapsed === true && document.querySelector('#appShell').classList.contains('side-collapsed') && document.querySelector('#sideToggle').getAttribute('aria-expanded') === 'false');
  document.querySelector('#sideToggle')?.click();
  await sleep(20);
  ok('botón despliega la barra lateral', ui.sidebarCollapsed === false && !document.querySelector('#appShell').classList.contains('side-collapsed') && document.querySelector('#sideToggle').getAttribute('aria-expanded') === 'true');
  setVal('#globalSearch', 'súper');
  await sleep(30);
  ok('búsqueda superior salta a Movimientos con el término', ui.view === 'movements' && ui.search === 'súper' && document.querySelector('#txSearch')?.value === 'súper' && document.querySelectorAll('#txList .tx-row').length >= 1, ui.view + ' / ' + ui.search + ' / ' + document.querySelectorAll('#txList .tx-row').length);
  ui.search = ''; ui.movementScope = 'month';
  setView('accounts');
  ok('pestaña inferior de Cuentas queda activa', document.querySelector('#nav .nav-btn[data-view="accounts"]')?.classList.contains('active') && document.querySelector('#nav .nav-btn[data-view="accounts"]')?.getAttribute('aria-current') === 'page');

  // ---------- agregar cuentas: botón persistente desde cero y con cuentas ----------
  setView('accounts');
  ok('barra lateral ya no muestra Agregar cuenta', !document.querySelector('#sideAccounts [data-action="new-account"]') && !document.querySelector('#sideAccounts .side-add-account'));
  const individualAddButtons = state.accounts.map(a => { selectAccount(a.id); return !!document.querySelector('#viewContent .detail-actions [data-action="new-account"]'); });
  ok('cuentas individuales no muestran botón Agregar cuenta', individualAddButtons.every(v => !v), individualAddButtons.join(','));
  selectAccount('all');
  ok('Todas las cuentas muestra botón Agregar cuenta', !!document.querySelector('#viewContent .detail-actions [data-action="new-account"]'));
  const savedAccountsForEmpty = state.accounts.slice();
  state.accounts = [];
  ui.selectedAccount = 'all';
  renderAll();
  ok('sin cuentas, el estado vacío ofrece Agregar cuenta y la barra no', !!document.querySelector('#viewContent [data-action="new-account"]') && !document.querySelector('#sideAccounts [data-action="new-account"]') && document.querySelector('#sideAccounts .side-empty').textContent.includes('panel principal'));
  openAccountDialog();
  setVal('#accName', 'Primera Cuenta');
  setVal('#accInitial', '50');
  await submitForm();
  ok('al crear la primera cuenta se abre su detalle sin botón Agregar cuenta', state.accounts.length === 1 && !document.querySelector('#sideAccounts [data-action="new-account"]') && !document.querySelector('#viewContent .detail-actions [data-action="new-account"]') && document.querySelector('#viewContent .detail-title h2')?.textContent === 'Primera Cuenta', state.accounts.length + ' / ' + !!document.querySelector('#viewContent .detail-actions [data-action="new-account"]'));
  selectAccount('all');
  ok('Todas las cuentas conserva Agregar cuenta tras crear la primera', !!document.querySelector('#viewContent .detail-actions [data-action="new-account"]'));
  state.accounts = savedAccountsForEmpty;
  ui.selectedAccount = 'all';
  renderAll();
  document.querySelector('#viewContent .detail-actions [data-action="new-account"]')?.click();
  await sleep(30);
  ok('botón del detalle abre el diálogo de cuenta', !document.querySelector('#modalRoot').hidden && !!document.querySelector('#accName') && document.querySelector('#modalTitle')?.textContent === 'Agregar cuenta');
  setVal('#accName', 'Cuenta Persistente');
  setVal('#accType', 'banco');
  setVal('#accInitial', '120');
  await submitForm();
  const persistentAcc = state.accounts.find(a => a.name === 'Cuenta Persistente');
  ok('cuenta creada desde el botón de Todas las cuentas', !!persistentAcc && document.querySelector('#modalRoot').hidden);
  ok('la cuenta recién creada se abre en su detalle sin Agregar cuenta', !document.querySelector('#sideAccounts [data-action="new-account"]') && !document.querySelector('#viewContent .detail-actions [data-action="new-account"]') && document.querySelector('#viewContent .detail-title h2')?.textContent === 'Cuenta Persistente');
  selectAccount('all');
  ok('Todas las cuentas mantiene Agregar cuenta y la barra no', !document.querySelector('#sideAccounts [data-action="new-account"]') && !!document.querySelector('#viewContent .detail-actions [data-action="new-account"]'));
  if (persistentAcc) state.accounts = state.accounts.filter(a => a.id !== persistentAcc.id);
  ui.selectedAccount = 'all';
  renderAll();

  // ---------- ojos de privacidad por cuenta y grupo ----------
  state.settings.hideAmounts = false;
  state.settings.hiddenBalances = { accounts: [], groups: [] };
  applyPrivacy();
  renderAll();
  const hbSan = sanitizeState({ settings: { hiddenBalances: { accounts: ['a', 2, ''], groups: ['banco', null] } } }).settings.hiddenBalances;
  ok('sanitiza saldos ocultos por cuenta y grupo', hbSan.accounts.length === 1 && hbSan.accounts[0] === 'a' && hbSan.groups.length === 1 && hbSan.groups[0] === 'banco', JSON.stringify(hbSan));
  const findSideGroup = label => [...document.querySelectorAll('#sideAccounts .side-group')].find(g => g.querySelector('.side-group-toggle span')?.textContent === label);
  ok('la barra lateral ya no muestra botones de contactos ni de agregar cuenta', !document.querySelector('#contactsBtn') && !document.querySelector('.side-controls [data-action="open-contacts"]') && !document.querySelector('#sideAccounts .side-add-account'));
  findSideGroup('Cuentas bancarias')?.querySelector('[data-action="toggle-balance-privacy"][data-scope="group"]')?.click();
  await sleep(20);
  const bankGroupAfter = findSideGroup('Cuentas bancarias');
  const creditGroupAfter = findSideGroup('Tarjetas de crédito');
  const bankAccountsNow = accountGroups().find(g => g.key === 'banco').accounts;
  ok('ojo de grupo oculta el total del grupo y los saldos de todas sus cuentas', bankGroupAfter?.querySelector('.side-group-total')?.textContent === maskMoney(accountGroups().find(g => g.key === 'banco').total) && bankGroupAfter.querySelectorAll('.side-acc-balance').length === bankAccountsNow.length && [...bankGroupAfter.querySelectorAll('.side-acc-balance')].every(el => el.textContent.includes('******')) && !state.settings.hideAmounts && !document.body.classList.contains('privacy'), bankGroupAfter ? bankGroupAfter.textContent : 'sin grupo');
  ok('ojo de grupo no afecta a otros grupos ni al patrimonio global', creditGroupAfter?.querySelector('.side-group-total')?.textContent === formatMoney(accountGroups().find(g => g.key === 'credito').total) && [...creditGroupAfter.querySelectorAll('.side-acc-balance')].every(el => !el.textContent.includes('******')) && document.querySelector('#sideNetWorth')?.textContent === formatMoney(totalNetWorth()));
  ok('ojo de grupo marca aria-pressed en el grupo y en sus cuentas', bankGroupAfter?.querySelector('[data-action="toggle-balance-privacy"][data-scope="group"]')?.getAttribute('aria-pressed') === 'true' && bankAccountsNow.every(a => document.querySelector('#sideAccounts [data-action="toggle-balance-privacy"][data-scope="account"][data-key="' + a.id + '"]')?.getAttribute('aria-pressed') === 'true') && state.settings.hiddenBalances.groups.includes('banco') && bankAccountsNow.every(a => state.settings.hiddenBalances.accounts.includes(a.id)));
  bankGroupAfter?.querySelector('[data-action="toggle-balance-privacy"][data-scope="group"]')?.click();
  await sleep(20);
  const bankGroupShown = findSideGroup('Cuentas bancarias');
  ok('segundo clic en el ojo de grupo vuelve a mostrar el grupo y sus cuentas', bankGroupShown?.querySelector('.side-group-total')?.textContent === formatMoney(accountGroups().find(g => g.key === 'banco').total) && [...bankGroupShown.querySelectorAll('.side-acc-balance')].every(el => !el.textContent.includes('******')) && state.settings.hiddenBalances.accounts.length === 0 && state.settings.hiddenBalances.groups.length === 0, bankGroupShown ? bankGroupShown.textContent : 'sin grupo');
  document.querySelector('#sideAccounts [data-action="toggle-balance-privacy"][data-scope="account"][data-key="acc-bank"]')?.click();
  await sleep(20);
  const bankRowBalance = document.querySelector('#sideAccounts .side-account[data-id="acc-bank"] .side-acc-balance');
  const creditRowBalance = document.querySelector('#sideAccounts .side-account[data-id="acc-credit"] .side-acc-balance');
  ok('ojo de cuenta oculta solo el saldo de esa cuenta', bankRowBalance?.textContent === maskMoney(accountBalance('acc-bank')) && creditRowBalance?.textContent === formatMoney(accountBalance('acc-credit')) && !state.settings.hideAmounts, bankRowBalance?.textContent + ' / ' + creditRowBalance?.textContent);
  ok('ojo de cuenta marca aria-pressed y no cambia la cuenta seleccionada', document.querySelector('#sideAccounts [data-action="toggle-balance-privacy"][data-scope="account"][data-key="acc-bank"]')?.getAttribute('aria-pressed') === 'true' && ui.selectedAccount === 'all');
  document.querySelector('#sideAccounts [data-action="toggle-balance-privacy"][data-scope="account"][data-key="acc-credit"]')?.click();
  await sleep(20);
  const creditHiddenRow = document.querySelector('#sideAccounts .side-account[data-id="acc-credit"] .side-acc-balance');
  const creditHiddenColor = creditHiddenRow ? getComputedStyle(creditHiddenRow).color : '';
  ok('ojo de cuenta en saldo negativo oculta el signo y el color de negativo', accountBalance('acc-credit') < 0 && creditHiddenRow?.textContent === '$******' && creditHiddenRow.classList.contains('masked') && !creditHiddenRow.classList.contains('negative') && creditHiddenColor !== 'rgb(255, 158, 168)', creditHiddenRow?.textContent + ' / ' + creditHiddenColor);
  document.querySelector('#privacyBtn')?.click();
  await sleep(30);
  ok('ojo global sigue ocultando todos los montos aunque haya ojos locales', state.settings.hideAmounts && document.querySelector('#sideNetWorth')?.textContent === maskMoney(totalNetWorth()) && [...document.querySelectorAll('#sideAccounts .side-acc-balance')].every(el => el.textContent.includes('******')) && [...document.querySelectorAll('#sideAccounts .side-group-total')].every(el => el.textContent.includes('******')));
  document.querySelector('#privacyBtn')?.click();
  await sleep(30);
  state.settings.hiddenBalances = { accounts: [], groups: [] };
  saveState();
  renderAll();
  ok('al quitar ojos locales los saldos vuelven a verse', !document.querySelector('#sideAccounts .side-acc-balance')?.textContent.includes('******') && !document.querySelector('#sideAccounts .side-group-total')?.textContent.includes('******'));

  // ---------- opciones rápidas superiores ----------
  setView('accounts');
  closeModal(false);
  const qbtn = document.querySelector('#quickOptionsBtn');
  ok('control superior derecho abre opciones rápidas con aria', !!qbtn && qbtn.getAttribute('data-action') === 'toggle-quick-options' && qbtn.getAttribute('aria-haspopup') === 'dialog' && qbtn.getAttribute('aria-expanded') === 'false');
  qbtn?.click();
  await sleep(20);
  const qpop = document.querySelector('#quickOptions');
  ok('opciones rápidas se abren sin abrir ajustes completos', !!qpop && !qpop.hidden && document.querySelector('#modalRoot').hidden && qbtn.getAttribute('aria-expanded') === 'true');
  ok('opciones rápidas incluyen tema, acento, moneda y privacidad', qpop.querySelectorAll('.quick-theme-opt').length === 3 && qpop.querySelectorAll('.quick-accent-opt').length === 4 && qpop.querySelectorAll('.quick-currency-opt').length === 3 && !!qpop.querySelector('[role="switch"][data-action="toggle-privacy"]') && qpop.textContent.includes('Opciones rápidas'));
  qpop.querySelector('.quick-theme-opt[data-theme-choice="dark"]')?.click();
  await sleep(30);
  ok('opciones rápidas cambian el tema sin cerrar el panel', state.settings.theme === 'dark' && document.body.getAttribute('data-theme') === 'dark' && !qpop.hidden && qpop.querySelector('.quick-theme-opt[data-theme-choice="dark"]')?.getAttribute('aria-pressed') === 'true');
  qpop.querySelector('.quick-accent-opt[data-accent-choice="bosque"]')?.click();
  await sleep(30);
  ok('opciones rápidas cambian el acento', state.settings.accent === 'bosque' && document.body.getAttribute('data-accent') === 'bosque' && qpop.querySelector('.quick-accent-opt[data-accent-choice="bosque"]')?.classList.contains('active'));
  qpop.querySelector('.quick-currency-opt[data-currency="USD"]')?.click();
  await sleep(30);
  ok('opciones rápidas cambian la moneda y reformatean', state.settings.currency === 'USD' && formatMoney(10) === 'US$10.00' && qpop.querySelector('.quick-currency-opt[data-currency="USD"]')?.classList.contains('active'));
  qpop.querySelector('[role="switch"][data-action="toggle-privacy"]')?.click();
  await sleep(40);
  ok('interruptor rápido de privacidad oculta los montos', state.settings.hideAmounts && document.body.classList.contains('privacy') && qpop.querySelector('[role="switch"][data-action="toggle-privacy"]')?.getAttribute('aria-checked') === 'true');
  qpop.querySelector('[role="switch"][data-action="toggle-privacy"]')?.click();
  await sleep(40);
  qpop.querySelector('[data-action="close-quick-options"]')?.click();
  await sleep(20);
  ok('opciones rápidas se cierran y devuelven aria-expanded', qpop.hidden && qbtn.getAttribute('aria-expanded') === 'false' && ui.quickOptionsOpen === false);
  qbtn?.click();
  await sleep(20);
  document.querySelector('#quickOptions [data-action="open-settings"]')?.click();
  await sleep(30);
  ok('desde opciones rápidas se abren los ajustes completos', !document.querySelector('#modalRoot').hidden && document.querySelector('#modalTitle')?.textContent === 'Ajustes' && document.querySelector('#quickOptions').hidden);
  closeModal(false);
  await sleep(20);
  setTheme('light');
  setAccent('vino');
  setCurrency('MXN');
  ok('valores de apariencia restaurados tras opciones rápidas', state.settings.theme === 'light' && state.settings.accent === 'vino' && state.settings.currency === 'MXN' && document.body.getAttribute('data-theme') === 'light' && document.body.getAttribute('data-accent') === 'vino');

  // ---------- movimientos: alta, validación, transferencia, búsqueda ----------
  state.accounts.push({ id: 'test-savings', name: 'Test Ahorro', type: 'ahorro', initial: 1000 });
  setView('movements');
  ui.month = startOfMonth(todayDate());
  ui.movementScope = 'month';
  renderAll();
  const cashBefore = accountBalance('acc-cash');
  openTransactionDialog();
  setVal('#txAmount', '150.75');
  setVal('#txAccount', 'acc-cash');
  setVal('#txCategory', 'Comida');
  setVal('#txDate', today);
  setVal('#txNote', 'Cena <img src=x onerror=alert(1)>');
  await submitForm();
  const addedTx = state.transactions.find(t => t.note === 'Cena <img src=x onerror=alert(1)>');
  ok('gasto agregado con nota', !!addedTx && addedTx.type === 'gasto' && closeEnough(addedTx.amount, 150.75));
  ok('el gasto baja el saldo de efectivo', closeEnough(accountBalance('acc-cash'), cashBefore - 150.75));
  ok('nota con HTML no inyecta etiquetas', !document.querySelector('#viewContent img') && document.querySelector('#viewContent').textContent.includes('Cena <img src=x onerror=alert(1)>'));

  openTransactionDialog();
  document.querySelector('#txTypeSeg [data-txtype="transferencia"]').click();
  setVal('#txAmount', '100');
  setVal('#txAccount', 'acc-bank');
  setVal('#txTo', 'acc-bank');
  setVal('#txDate', today);
  await submitForm();
  ok('transferencia a la misma cuenta se rechaza', !document.querySelector('#modalRoot').hidden && /distinta/i.test(document.querySelector('.form-error')?.textContent || ''), document.querySelector('.form-error')?.textContent || 'sin error');
  const bankBeforeT = accountBalance('acc-bank');
  const savBeforeT = accountBalance('test-savings');
  setVal('#txTo', 'test-savings');
  setVal('#txNote', 'Traspaso de prueba');
  await submitForm();
  ok('transferencia válida se registra', state.transactions.some(t => t.type === 'transferencia' && t.note === 'Traspaso de prueba' && t.toAccountId === 'test-savings'));
  ok('transferencia resta origen y suma destino', closeEnough(accountBalance('acc-bank'), bankBeforeT - 100) && closeEnough(accountBalance('test-savings'), savBeforeT + 100), `${accountBalance('acc-bank')} / ${accountBalance('test-savings')}`);
  ok('modal de transferencia cerrado', document.querySelector('#modalRoot').hidden);

  // búsqueda
  ui.search = 'súper';
  ui.accountFilter = 'all';
  ui.movementScope = 'month';
  ui.month = startOfMonth(todayDate());
  setView('movements');
  setVal('#txSearch', 'súper');
  const rowsSearch = [...document.querySelectorAll('#txList .tx-row')];
  ok('búsqueda por nota/categoría filtra', rowsSearch.length >= 1 && rowsSearch.every(r => normalizeText(r.textContent).includes('super')), rowsSearch.map(r => r.textContent).join(' | '));
  setVal('#txSearch', 'zzzz-no-existe');
  ok('búsqueda sin resultados muestra estado vacío', !!document.querySelector('#txList .empty'));
  ui.search = '';
  setVal('#txSearch', '');
  setVal('#accountFilter', 'acc-credit');
  const creditRows = [...document.querySelectorAll('#txList .tx-row')];
  ok('filtro por cuenta coincide con los datos', creditRows.length === filteredTransactions().length && creditRows.length > 0, `${creditRows.length} vs ${filteredTransactions().length}`);
  ui.accountFilter = 'all';
  renderMovements(document.querySelector('#viewContent'));

  // eliminar movimiento
  if (addedTx) {
    const pTx = deleteTransaction(addedTx.id);
    await sleep(40);
    await submitForm();
    await pTx;
    ok('movimiento eliminado', !state.transactions.some(t => t.id === addedTx.id));
  }

  // ---------- contactos: gestión y uso en transferencias/gastos ----------
  ok('semilla incluye contactos de ejemplo', Array.isArray(state.contacts) && state.contacts.length >= 4 && state.contacts.some(c => c.name === 'Juan Pérez'), state.contacts.map(c => c.name).join(','));
  const badContacts = sanitizeState({ contacts: [{ id: 'x', name: '  Ana  ', note: '  Vecina  ' }, { id: 'x', name: 'Duplicado' }, { id: 'y', name: '' }], transactions: [{ id: 't', contactId: 123 }] }).contacts;
  ok('sanitiza contactos y conserva solo los válidos', badContacts.length === 2 && badContacts[0].name === 'Ana' && badContacts[0].note === 'Vecina' && sanitizeState({ transactions: [{ contactId: 123 }] }).transactions[0].contactId === '', JSON.stringify(badContacts));
  document.querySelector('#quickOptionsBtn')?.click();
  await sleep(20);
  document.querySelector('#quickOptions [data-action="open-contacts"]')?.click();
  await sleep(30);
  ok('botón de contactos abre el apartado de gestión', !document.querySelector('#modalRoot').hidden && document.querySelector('#modalTitle')?.textContent === 'Contactos' && document.querySelectorAll('#modalRoot .contact-row').length === state.contacts.length && !!document.querySelector('#modalRoot [data-action="new-contact"]'));
  document.querySelector('#modalRoot [data-action="new-contact"]')?.click();
  await sleep(30);
  ok('formulario de nuevo contacto con campos', !!document.querySelector('#contactName') && !!document.querySelector('#contactNote') && document.querySelector('#modalTitle')?.textContent === 'Nuevo contacto');
  setVal('#contactName', 'Café Central');
  setVal('#contactNote', 'Cafetería');
  await submitForm(140);
  await sleep(140);
  const cafe = state.contacts.find(c => c.name === 'Café Central');
  ok('contacto nuevo se guarda y vuelve a la lista', !!cafe && cafe.note === 'Cafetería' && document.querySelector('#modalTitle')?.textContent === 'Contactos' && document.querySelector('#modalRoot').textContent.includes('Café Central'), JSON.stringify(cafe));
  document.querySelector('#modalRoot [data-action="new-contact"]')?.click();
  await sleep(30);
  setVal('#contactName', 'café central');
  await submitForm(80);
  ok('contacto duplicado se rechaza', !document.querySelector('#modalRoot').hidden && /existe/i.test(document.querySelector('.form-error')?.textContent || ''), document.querySelector('.form-error')?.textContent || 'sin error');
  document.querySelector('#modalRoot [data-action="close-modal"]')?.click();
  await sleep(140);
  const cafeRow = [...document.querySelectorAll('#modalRoot .contact-row')].find(r => r.textContent.includes('Café Central'));
  cafeRow?.querySelector('[data-action="edit-contact"]')?.click();
  await sleep(30);
  ok('editar contacto precarga sus datos', document.querySelector('#contactName')?.value === 'Café Central' && document.querySelector('#contactNote')?.value === 'Cafetería');
  setVal('#contactName', 'Café Central Norte');
  setVal('#contactNote', 'Cafetería de barrio');
  await submitForm(140);
  await sleep(140);
  ok('editar contacto actualiza la lista', state.contacts.some(c => c.name === 'Café Central Norte' && c.note === 'Cafetería de barrio') && document.querySelector('#modalRoot').textContent.includes('Café Central Norte'));
  closeModal(false);
  await sleep(20);

  openTransactionDialog();
  const contactSel = document.querySelector('#txContact');
  ok('diálogo de gasto ofrece selector de contactos y gestión', !!contactSel && [...contactSel.options].some(o => o.textContent.includes('Café Central Norte')) && !document.querySelector('#txContactWrap').hidden && !!document.querySelector('#modalRoot [data-action="open-contacts"]'));
  setVal('#txAmount', '85');
  setVal('#txAccount', 'acc-cash');
  setVal('#txCategory', 'Comida');
  setVal('#txDate', today);
  setVal('#txContact', cafe ? cafe.id : '');
  setVal('#txNote', 'Desayuno con contacto');
  await submitForm();
  const cafeTx = state.transactions.find(t => t.note === 'Desayuno con contacto');
  ok('gasto guarda el contacto elegido', !!cafeTx && cafeTx.contactId === cafe.id, JSON.stringify(cafeTx));
  setView('movements');
  ui.search = ''; ui.accountFilter = 'all'; ui.movementScope = 'month'; ui.month = startOfMonth(todayDate());
  renderMovements(document.querySelector('#viewContent'));
  const cafeRowEl = document.querySelector('#txList .tx-row[data-tx-id="' + (cafeTx ? cafeTx.id : '') + '"]');
  ok('fila de gasto indica el contacto', !!cafeRowEl && cafeRowEl.querySelector('.tx-meta')?.textContent.includes('Café Central Norte'), cafeRowEl ? cafeRowEl.textContent : 'sin fila');

  openTransactionDialog();
  document.querySelector('#txTypeSeg [data-txtype="transferencia"]')?.click();
  await sleep(20);
  ok('transferencia pide a quién se transfiere y muestra contactos', !document.querySelector('#txContactWrap').hidden && /A quién transfieres/i.test(document.querySelector('#txContactLabel')?.textContent || '') && [...document.querySelector('#txContact').options].some(o => o.textContent.includes('Juan Pérez')));
  setVal('#txAmount', '75');
  setVal('#txAccount', 'acc-bank');
  setVal('#txTo', 'test-savings');
  setVal('#txDate', today);
  setVal('#txContact', 'con-juan');
  setVal('#txNote', 'Traspaso a Juan');
  await submitForm();
  const juanTx = state.transactions.find(t => t.type === 'transferencia' && t.note === 'Traspaso a Juan');
  ok('transferencia guarda el contacto indicado', !!juanTx && juanTx.contactId === 'con-juan' && juanTx.toAccountId === 'test-savings', JSON.stringify(juanTx));
  setView('movements');
  ui.search = 'Juan Pérez'; ui.accountFilter = 'all'; ui.movementScope = 'month'; ui.month = startOfMonth(todayDate());
  renderMovements(document.querySelector('#viewContent'));
  const contactRows = [...document.querySelectorAll('#txList .tx-row')];
  ok('búsqueda encuentra movimientos por contacto y muestra a quién se transfirió', contactRows.some(r => r.textContent.includes('Traspaso a Juan') && r.querySelector('.tx-meta')?.textContent.includes('Juan Pérez')), contactRows.map(r => r.textContent).join(' | '));
  ui.search = '';
  openTransactionDialog();
  document.querySelector('#txTypeSeg [data-txtype="ingreso"]')?.click();
  await sleep(20);
  ok('ingreso oculta el campo de contacto', document.querySelector('#txContactWrap')?.hidden === true);
  closeModal(false);
  await sleep(20);

  document.querySelector('#quickOptionsBtn')?.click();
  await sleep(20);
  document.querySelector('#quickOptions [data-action="open-contacts"]')?.click();
  await sleep(30);
  const delContactRow = [...document.querySelectorAll('#modalRoot .contact-row')].find(r => r.textContent.includes('Café Central Norte'));
  delContactRow?.querySelector('[data-action="delete-contact"]')?.click();
  await sleep(40);
  ok('eliminar contacto pide confirmación', document.querySelector('#modalTitle')?.textContent === 'Eliminar contacto');
  await submitForm();
  await sleep(80);
  ok('contacto eliminado y la lista sigue abierta', !state.contacts.some(c => c.id === (cafe ? cafe.id : '')) && document.querySelector('#modalTitle')?.textContent === 'Contactos' && !document.querySelector('#modalRoot').textContent.includes('Café Central Norte'), document.querySelector('#modalTitle')?.textContent);
  closeModal(false);
  await sleep(20);
  if (cafeTx) state.transactions = state.transactions.filter(t => t.id !== cafeTx.id);
  if (juanTx) state.transactions = state.transactions.filter(t => t.id !== juanTx.id);
  renderAll();

  // ---------- presupuestos ----------
  setView('budgets');
  renderBudgets(document.querySelector('#viewContent'));
  ok('tarjetas de presupuesto visibles', document.querySelectorAll('#viewContent .budget-card').length === 8, document.querySelectorAll('#viewContent .budget-card').length);
  const overCard = [...document.querySelectorAll('#viewContent .budget-card')].find(c => c.classList.contains('over'));
  ok('se muestra una categoría excedida con barra roja', !!overCard, 'ninguna');
  openBudgetDialog('Comida');
  setVal('#budgetLimit', '8000');
  await submitForm();
  ok('presupuesto actualizado', state.budgets.find(b => b.category === 'Comida').limit === 8000, state.budgets.find(b => b.category === 'Comida')?.limit);
  openBudgetDialog();
  setVal('#budgetCat', 'Comida');
  setVal('#budgetLimit', '0');
  await submitForm();
  ok('presupuesto con tope 0 se rechaza', !document.querySelector('#modalRoot').hidden && (document.querySelector('.form-error')?.textContent || '').length > 0);
  document.querySelector('[data-action="close-modal"]')?.click();
  await sleep(30);
  const pBud = deleteBudget('Otros');
  await sleep(40);
  await submitForm();
  await pBud;
  ok('presupuesto eliminado', !state.budgets.some(b => b.category === 'Otros'));

  // ---------- pagos programados ----------
  setView('recurring');
  ui.month = startOfMonth(todayDate());
  renderAll();
  ok('calendario con celdas de pago', document.querySelectorAll('#viewContent .cal-day.has').length >= 1, document.querySelectorAll('#viewContent .cal-day.has').length);
  ok('leyenda de cuatro resúmenes', document.querySelectorAll('#viewContent .summary-tiles .tile').length === 4);
  const cardMonthEvents = creditEventsForMonth(startOfMonth(todayDate()));
  ok('eventos de tarjeta del mes incluyen corte y pago', cardMonthEvents.some(e => e.kind === 'cut' && e.account.id === 'acc-credit' && e.day === 20) && cardMonthEvents.some(e => e.kind === 'pay' && e.account.id === 'acc-credit' && e.day === 5), JSON.stringify(cardMonthEvents.map(e => e.kind + ':' + e.date)));
  ok('calendario muestra corte y pago de la tarjeta con colores distintos', document.querySelectorAll('#viewContent .cal-day .dot.cut').length === 1 && document.querySelectorAll('#viewContent .cal-day .dot.pay').length === 1 && document.querySelector('#viewContent .calendar-head')?.textContent.includes('corte') && document.querySelector('#viewContent .calendar-head')?.textContent.includes('pago de tarjeta'), document.querySelectorAll('#viewContent .cal-day .dot.cut').length + ' / ' + document.querySelectorAll('#viewContent .cal-day .dot.pay').length);
  const cutDayCell = [...document.querySelectorAll('#viewContent .cal-day')].find(el => (el.getAttribute('title') || '').includes('Corte de Tarjeta Oro'));
  cutDayCell?.click();
  await sleep(40);
  const cutCard = document.querySelector('#viewContent .pay-card.credit-event.cut');
  ok('al tocar el día de corte se muestra el evento de la tarjeta', !!cutCard && cutCard.textContent.includes('Corte de Tarjeta Oro') && cutCard.textContent.includes('día 20') && !!cutCard.querySelector('[data-action="edit-account"]'), cutCard ? cutCard.textContent : 'sin tarjeta');
  document.querySelector('#viewContent [data-action="clear-day"]')?.click();
  await sleep(40);
  const anyDay = document.querySelector('#viewContent .cal-day.has');
  anyDay?.click();
  await sleep(40);
  ok('al tocar un día se filtra y aparece chip', !!document.querySelector('#viewContent .chip-row') && document.querySelectorAll('#viewContent .pay-card').length >= 1, document.querySelectorAll('#viewContent .pay-card').length);
  document.querySelector('#viewContent [data-action="clear-day"]')?.click();
  await sleep(40);
  ok('se puede quitar el filtro del día', !document.querySelector('#viewContent .chip-row'));

  openRecurringDialog();
  setVal('#recName', 'Spotify');
  setVal('#recAmount', '129');
  setVal('#recDay', '31');
  setVal('#recAccount', 'acc-credit');
  setVal('#recCategory', 'Ocio');
  await submitForm();
  const spotify = state.recurrings.find(r => r.name === 'Spotify');
  ok('pago programado agregado', !!spotify && spotify.day === 31 && spotify.frequency === 'mensual', JSON.stringify(spotify));
  ok('validación de pago: monto cero', await (async () => {
    openRecurringDialog();
    setVal('#recName', 'Malo'); setVal('#recAmount', '0'); setVal('#recAccount', 'acc-cash');
    await submitForm();
    const bad = !document.querySelector('#modalRoot').hidden && (document.querySelector('.form-error')?.textContent || '').length > 0;
    document.querySelector('[data-action="close-modal"]')?.click();
    await sleep(30);
    return bad;
  })());
  if (spotify) {
    const pRec = deleteRecurring(spotify.id);
    await sleep(40);
    await submitForm();
    await pRec;
    ok('pago programado eliminado', !state.recurrings.some(r => r.id === spotify.id));
  }

  // ---------- vincular pagos programados con el Calendario de Apple ----------
  const calendarOriginalRecurrings = state.recurrings.map(r => Object.assign({}, r, { calendarEventIds: [] }));
  const calBase = { id: 'rec-prueba', name: 'Renta; pruebas, enero', amount: 1234.5, frequency: 'mensual', day: 15, month: 1, accountId: 'acc-bank', category: 'Vivienda' };
  const calMonthly = recurringCalendarItem(calBase, { from: new Date(2027, 0, 14) });
  ok('pago programado mensual genera un evento con repetición mensual y notas de Kubo', calMonthly.title === 'Pago programado: Renta; pruebas, enero' && calMonthly.notes.includes('Creado desde Kubo') && calMonthly.notes.includes('Frecuencia: mensual (día 15)') && calMonthly.events.length === 1 && calMonthly.events[0].date === '2027-01-15' && calMonthly.events[0].hour === 9 && calMonthly.events[0].minute === 0 && calMonthly.events[0].durationMinutes === 30 && calMonthly.events[0].recurrence && calMonthly.events[0].recurrence.frequency === 'monthly' && calMonthly.events[0].recurrence.dayOfMonth === 15, JSON.stringify(calMonthly));
  const calAnnual = recurringCalendarItem({ id: 'rec-anual', name: 'Seguro', amount: 6500, frequency: 'anual', day: 28, month: 11, accountId: 'acc-bank', category: 'Servicios' }, { from: new Date(2027, 11, 1) });
  ok('pago anual usa repetición anual y la próxima fecha correspondiente', calAnnual.events.length === 1 && calAnnual.events[0].date === '2028-11-28' && calAnnual.events[0].recurrence && calAnnual.events[0].recurrence.frequency === 'yearly' && calAnnual.events[0].recurrence.month === 11 && calAnnual.events[0].recurrence.dayOfMonth === 28, JSON.stringify(calAnnual));
  const calDay31 = recurringCalendarItem(Object.assign({}, calBase, { day: 31 }), { from: new Date(2027, 0, 15) });
  ok('día 29-31 mensual genera ocurrencias individuales ajustadas al último día del mes', calDay31.events.length === 24 && calDay31.events[0].date === '2027-01-31' && calDay31.events[1].date === '2027-02-28' && calDay31.events[2].date === '2027-03-31' && calDay31.events.every(e => e.recurrence === null), calDay31.events.slice(0, 3).map(e => e.date).join(','));
  const calFebAnnual = recurringCalendarItem({ id: 'rec-feb', name: 'Anual febrero', amount: 100, frequency: 'anual', day: 30, month: 2, accountId: 'acc-bank', category: 'Servicios' }, { from: new Date(2027, 0, 1) });
  ok('pago anual de febrero con día 30 se ajusta a 28 o 29 según el año', calFebAnnual.events.length === 8 && calFebAnnual.events[0].date === '2027-02-28' && calFebAnnual.events[1].date === '2028-02-29' && calFebAnnual.events.every(e => e.recurrence === null), calFebAnnual.events.slice(0, 2).map(e => e.date).join(','));
  const todayForCal = todayDate();
  const calToday = recurringCalendarItem(Object.assign({}, calBase, { day: todayForCal.getDate() }), { from: todayForCal });
  ok('un pago que vence hoy se incluye en la planificación de Calendario', calToday.events[0].date === ymd(todayForCal), calToday.events[0].date);
  const sanitizedCal = sanitizeState({ recurrings: [{ id: 'r1', name: 'X', amount: 10, day: 1, month: 1, accountId: 'acc-bank', category: 'Otros', calendarEventIds: ['a', 'a', '', 'x'.repeat(301), 42, 'b'] }] }).recurrings[0];
  ok('identificadores de Calendario se sanean sin duplicados ni valores inválidos', JSON.stringify(sanitizedCal.calendarEventIds) === '["a","b"]', JSON.stringify(sanitizedCal.calendarEventIds));

  state.recurrings.forEach(r => { r.calendarEventIds = []; });
  ui.selectedDay = null;
  renderAll();
  const calButtons = document.querySelectorAll('#viewContent [data-action="add-to-calendar"]');
  ok('cada pago programado ofrece añadir a Calendario de Apple y editarlo', calButtons.length === state.recurrings.length && document.querySelectorAll('#viewContent [data-action="edit-recurring"]').length === state.recurrings.length && !!document.querySelector('#viewContent [data-action="add-all-to-calendar"]') && calButtons[0]?.getAttribute('title') === 'Añadir a Calendario de Apple' && document.querySelector('#viewContent [data-action="add-all-to-calendar"]')?.textContent.includes('Añadir todos a Calendario'), calButtons.length + ' / ' + state.recurrings.length);

  const prevCalendarStub = window.__KUBO_CALENDAR_SYNC__;
  let calendarCalls = [];
  let calendarMode = 'ok';
  let calendarEventSeq = 0;
  window.__KUBO_CALENDAR_SYNC__ = (action, items) => {
    calendarCalls.push({ action, items });
    if (calendarMode === 'deny') return { ok: false, error: 'Kubo no tiene permiso para acceder a Calendario. Actívalo en Ajustes del Sistema → Privacidad y seguridad → Calendarios.' };
    if (calendarMode === 'fail-item') return { ok: true, results: items.map(it => ({ recurringId: it.recurringId, eventIds: [], error: 'No se pudo crear el evento' })) };
    if (action === 'remove') return { ok: true, results: items.map(it => ({ recurringId: it.recurringId, eventIds: [] })) };
    return { ok: true, results: items.map(it => ({ recurringId: it.recurringId, eventIds: it.events.map((ev, idx) => 'ev-' + it.recurringId + '-' + (++calendarEventSeq) + '-' + idx) })) };
  };

  document.querySelector('#viewContent [data-action="add-to-calendar"][data-id="rec-rent"]')?.click();
  await sleep(60);
  const rentCall = calendarCalls[0] || { items: [] };
  const rentItem = rentCall.items[0] || {};
  const rentStart = ymd(nextRecurringDate(state.recurrings.find(r => r.id === 'rec-rent')));
  ok('el botón de calendario envía el pago al puente EventKit con sus datos', rentCall.action === 'save' && rentCall.items.length === 1 && rentItem.recurringId === 'rec-rent' && rentItem.title === 'Pago programado: Renta' && rentItem.notes.includes('Creado desde Kubo') && rentItem.events.length === 1 && rentItem.events[0].date === rentStart && rentItem.events[0].recurrence && rentItem.events[0].recurrence.frequency === 'monthly' && rentItem.events[0].recurrence.dayOfMonth === 1, JSON.stringify(rentItem).slice(0, 300));
  const rentAfterAdd = state.recurrings.find(r => r.id === 'rec-rent');
  ok('vincular un pago guarda los identificadores devueltos por Calendario', rentAfterAdd.calendarEventIds.length === 1 && /^ev-rec-rent-/.test(rentAfterAdd.calendarEventIds[0]) && (document.querySelector('#toast')?.textContent || '').includes('Calendario'), JSON.stringify(rentAfterAdd.calendarEventIds) + ' :: ' + (document.querySelector('#toast')?.textContent || ''));
  ok('un pago vinculado muestra estado activo, actualizar y quitar', !!document.querySelector('#viewContent [data-action="add-to-calendar"][data-id="rec-rent"].calendar-linked') && document.querySelector('#viewContent [data-action="add-to-calendar"][data-id="rec-rent"]')?.getAttribute('title') === 'Actualizar en Calendario de Apple' && !!document.querySelector('#viewContent [data-action="remove-from-calendar"][data-id="rec-rent"]') && document.querySelector('#viewContent [data-action="add-all-to-calendar"]')?.textContent.includes('Sincronizar con Calendario'));

  const rentFirstId = rentAfterAdd.calendarEventIds[0];
  calendarCalls = [];
  document.querySelector('#viewContent [data-action="add-all-to-calendar"]')?.click();
  await sleep(80);
  const allCall = calendarCalls[0] || { items: [] };
  const allRentItem = allCall.items.find(it => it.recurringId === 'rec-rent') || {};
  ok('sincronizar todos envía cada pago y conserva los identificadores para actualizar', allCall.action === 'save' && allCall.items.length === state.recurrings.length && allCall.items.every(it => it.title.startsWith('Pago programado: ') && it.notes.includes('Creado desde Kubo') && it.events.length >= 1) && Array.isArray(allRentItem.eventIds) && allRentItem.eventIds[0] === rentFirstId && state.recurrings.every(r => r.calendarEventIds.length >= 1) && (document.querySelector('#toast')?.textContent || '').includes('sincronizados'), calendarCalls.length + ' :: ' + (document.querySelector('#toast')?.textContent || ''));

  const rentIdsBeforeRemove = state.recurrings.find(r => r.id === 'rec-rent').calendarEventIds.slice();
  calendarCalls = [];
  document.querySelector('#viewContent [data-action="remove-from-calendar"][data-id="rec-rent"]')?.click();
  await sleep(60);
  const removeCall = calendarCalls[0] || { items: [] };
  const rentAfterRemove = state.recurrings.find(r => r.id === 'rec-rent');
  ok('quitar de Calendario elimina solo los eventos del pago y limpia su vínculo', removeCall.action === 'remove' && removeCall.items.length === 1 && removeCall.items[0].recurringId === 'rec-rent' && JSON.stringify(removeCall.items[0].eventIds) === JSON.stringify(rentIdsBeforeRemove) && rentAfterRemove.calendarEventIds.length === 0 && !!document.querySelector('#viewContent [data-action="add-to-calendar"][data-id="rec-rent"]:not(.calendar-linked)') && !document.querySelector('#viewContent [data-action="remove-from-calendar"][data-id="rec-rent"]') && (document.querySelector('#toast')?.textContent || '').includes('quitado'), JSON.stringify(removeCall).slice(0, 240) + ' :: ' + (document.querySelector('#toast')?.textContent || ''));

  await addRecurringToCalendar('rec-rent');
  await sleep(30);
  calendarMode = 'deny';
  calendarCalls = [];
  const removeDenied = await removeRecurringFromCalendar('rec-rent');
  ok('si se deniega el permiso al quitar, el pago sigue vinculado y se avisa', removeDenied === false && state.recurrings.find(r => r.id === 'rec-rent').calendarEventIds.length === 1 && calendarCalls.length === 1 && calendarCalls[0].action === 'remove' && (document.querySelector('#toast')?.textContent || '').includes('permiso') && (document.querySelector('#toast')?.textContent || '').includes('Calendario'), (document.querySelector('#toast')?.textContent || ''));

  calendarMode = 'ok';
  await removeRecurringFromCalendar('rec-netflix');
  await sleep(20);
  calendarMode = 'deny';
  calendarCalls = [];
  const addDenied = await addRecurringToCalendar('rec-netflix');
  const addDeniedToast = document.querySelector('#toast')?.textContent || '';
  ok('si se deniega el permiso al añadir, no se guarda vínculo y se explica cómo activarlo', addDenied === false && state.recurrings.find(r => r.id === 'rec-netflix').calendarEventIds.length === 0 && calendarCalls.length === 1 && calendarCalls[0].action === 'save' && addDeniedToast.includes('permiso') && addDeniedToast.includes('Ajustes del Sistema'), JSON.stringify({ addDenied, calls: calendarCalls.length, ids: state.recurrings.find(r => r.id === 'rec-netflix').calendarEventIds, addDeniedToast }));
  calendarMode = 'fail-item';
  const addFailed = await addRecurringToCalendar('rec-netflix');
  ok('si Calendario rechaza un pago, se muestra el error concreto', addFailed === false && state.recurrings.find(r => r.id === 'rec-netflix').calendarEventIds.length === 0 && (document.querySelector('#toast')?.textContent || '').includes('No se pudo crear el evento'), (document.querySelector('#toast')?.textContent || ''));
  calendarMode = 'ok';

  await addRecurringToCalendar('rec-netflix');
  await sleep(30);
  const netflixOldIds = state.recurrings.find(r => r.id === 'rec-netflix').calendarEventIds.slice();
  calendarCalls = [];
  openRecurringDialog('rec-netflix');
  ok('editar un pago programado precarga sus datos', document.querySelector('#modalTitle')?.textContent === 'Editar pago programado' && document.querySelector('#recName')?.value === 'Netflix' && document.querySelector('#recAmount')?.value === '249' && document.querySelector('#recDay')?.value === '15' && document.querySelector('#recAccount')?.value === 'acc-credit' && document.querySelector('#recCategory')?.value === 'Ocio', document.querySelector('#recName')?.value + ' / ' + document.querySelector('#recAmount')?.value + ' / ' + document.querySelector('#recDay')?.value);
  setVal('#recName', 'Netflix Premium');
  setVal('#recAmount', '299');
  setVal('#recDay', '20');
  await submitForm();
  await sleep(60);
  const netflixEdited = state.recurrings.find(r => r.id === 'rec-netflix');
  const editCall = calendarCalls[0] || { items: [] };
  const editItem = editCall.items[0] || {};
  ok('guardar la edición actualiza nombre, monto y día en Kubo', netflixEdited.name === 'Netflix Premium' && closeEnough(netflixEdited.amount, 299) && netflixEdited.day === 20 && document.querySelector('#modalRoot').hidden, JSON.stringify({ name: netflixEdited.name, amount: netflixEdited.amount, day: netflixEdited.day }));
  ok('editar un pago vinculado reemplaza su evento en Calendario', editCall.action === 'save' && editCall.items.length === 1 && editItem.recurringId === 'rec-netflix' && editItem.title === 'Pago programado: Netflix Premium' && JSON.stringify(editItem.eventIds) === JSON.stringify(netflixOldIds) && editItem.events.length === 1 && editItem.events[0].recurrence && editItem.events[0].recurrence.dayOfMonth === 20 && netflixEdited.calendarEventIds.length === 1 && netflixEdited.calendarEventIds[0] !== netflixOldIds[0] && (document.querySelector('#toast')?.textContent || '').includes('actualizado'), JSON.stringify(editItem).slice(0, 260) + ' :: ' + (document.querySelector('#toast')?.textContent || ''));

  const netflixIdsBeforeDelete = netflixEdited.calendarEventIds.slice();
  calendarCalls = [];
  const deleteLinked = deleteRecurring('rec-netflix');
  await sleep(40);
  await submitForm();
  await deleteLinked;
  await sleep(20);
  const deleteCall = calendarCalls[0] || { items: [] };
  ok('eliminar un pago vinculado quita su evento de Calendario', !state.recurrings.some(r => r.id === 'rec-netflix') && deleteCall.action === 'remove' && deleteCall.items.length === 1 && deleteCall.items[0].recurringId === 'rec-netflix' && JSON.stringify(deleteCall.items[0].eventIds) === JSON.stringify(netflixIdsBeforeDelete) && (document.querySelector('#toast')?.textContent || '') === 'Pago programado eliminado', JSON.stringify(deleteCall).slice(0, 200) + ' :: ' + (document.querySelector('#toast')?.textContent || ''));

  await addRecurringToCalendar('rec-insurance');
  await sleep(30);
  calendarMode = 'deny';
  calendarCalls = [];
  const pDeleteDenied = deleteRecurring('rec-insurance');
  await sleep(40);
  await submitForm();
  await pDeleteDenied;
  await sleep(20);
  ok('si no se puede quitar de Calendario al eliminar, el pago se elimina igualmente con aviso', !state.recurrings.some(r => r.id === 'rec-insurance') && calendarCalls.length === 1 && calendarCalls[0].action === 'remove' && (document.querySelector('#toast')?.textContent || '').includes('no se pudo quitar') && (document.querySelector('#toast')?.textContent || '').includes('Calendario'), (document.querySelector('#toast')?.textContent || ''));
  calendarMode = 'ok';

  state.recurrings = [
    Object.assign({}, calendarOriginalRecurrings[0], { calendarEventIds: ['ev-a', 'ev-b'] }),
    Object.assign({}, calendarOriginalRecurrings[1], { calendarEventIds: ['ev-c'] })
  ];
  calendarCalls = [];
  await detachAllCalendarEvents();
  const detachCall = calendarCalls[0] || { items: [] };
  ok('borrar todos los datos pide quitar antes los eventos vinculados', detachCall.action === 'remove' && detachCall.items.length === 2 && JSON.stringify(detachCall.items[0].eventIds) === '["ev-a","ev-b"]' && JSON.stringify(detachCall.items[1].eventIds) === '["ev-c"]', JSON.stringify(detachCall).slice(0, 200));

  state.recurrings = calendarOriginalRecurrings.map(r => Object.assign({}, r, { calendarEventIds: [] }));
  ui.selectedDay = null;
  renderAll();
  if (prevCalendarStub === undefined) delete window.__KUBO_CALENDAR_SYNC__; else window.__KUBO_CALENDAR_SYNC__ = prevCalendarStub;

  const savedRecurrings = state.recurrings.slice();
  const savedAccountsForCalendar = state.accounts.slice();
  state.recurrings = [];
  ui.selectedDay = null;
  renderAll();
  ok('calendario sigue visible solo con fechas de tarjeta', !!document.querySelector('#viewContent .calendar-card') && document.querySelectorAll('#viewContent .cal-day .dot.cut').length === 1 && document.querySelectorAll('#viewContent .cal-day .dot.pay').length === 1, document.querySelectorAll('#viewContent .cal-day .dot.cut').length + ' / ' + document.querySelectorAll('#viewContent .cal-day .dot.pay').length);
  state.accounts = state.accounts.filter(a => a.type !== 'credito');
  renderAll();
  ok('sin pagos ni fechas de tarjeta muestra estado vacío', !document.querySelector('#viewContent .calendar-card') && (document.querySelector('#viewContent .empty')?.textContent || '').includes('Sin pagos programados'), document.querySelector('#viewContent')?.textContent.slice(0, 80));
  state.accounts = savedAccountsForCalendar;
  state.recurrings = savedRecurrings;
  ui.selectedDay = null;
  renderAll();

  // ---------- reportes ----------
  ui.month = startOfMonth(todayDate());
  setView('reports');
  ui.reportType = 'expense';
  renderView();
  ok('dona de gastos con segmentos', document.querySelectorAll('#viewContent .donut-seg').length >= 2, document.querySelectorAll('#viewContent .donut-seg').length);
  ok('leyenda con montos y porcentajes', document.querySelectorAll('#viewContent .legend-row').length >= 2 && [...document.querySelectorAll('#viewContent .legend-pct')].every(e => /%$/.test(e.textContent.trim())));
  ok('flujo de efectivo con barras', document.querySelectorAll('#viewContent .cashflow-card svg rect').length >= 2, document.querySelectorAll('#viewContent .cashflow-card svg rect').length);
  document.querySelector('#viewContent [data-action="report-type"][data-type="income"]')?.click();
  await sleep(40);
  ok('selector cambia a ingresos', ui.reportType === 'income' && document.querySelectorAll('#viewContent .donut-seg').length >= 1 && document.querySelector('#viewContent').textContent.includes('Ingresos'));
  ui.month = addMonths(startOfMonth(todayDate()), 3);
  renderView();
  ok('mes sin datos muestra estado vacío en la dona', !!document.querySelector('#viewContent .empty'));
  ui.month = startOfMonth(todayDate());
  ui.reportType = 'expense';
  renderView();

  // ---------- moneda y privacidad ----------
  setCurrency('USD');
  ok('formato USD', formatMoney(12345.5) === 'US$12,345.50', formatMoney(12345.5));
  setCurrency('EUR');
  ok('formato EUR', formatMoney(12345.5) === '€12.345,50', formatMoney(12345.5));
  setCurrency('MXN');
  ok('formato MXN', formatMoney(12345.5) === '$12,345.50', formatMoney(12345.5));
  const wasPrivacy = document.body.classList.contains('privacy');
  togglePrivacy();
  const privacySide = document.querySelector('#sideNetWorth');
  const privacyCss = [...document.styleSheets[0].cssRules].map(r => r.cssText || '').join('\n');
  ok('ojo oculta montos con asteriscos', document.body.classList.contains('privacy') !== wasPrivacy && document.querySelector('#privacyBtn').getAttribute('aria-pressed') === (!wasPrivacy ? 'true' : 'false') && privacySide.textContent === '$******' && document.querySelector('#viewContent').textContent.includes('******'), privacySide.textContent);
  ok('montos ocultos no usan desenfoque', getComputedStyle(privacySide).filter === 'none' && !/\.privacy[^{]*\{[^}]*blur/i.test(privacyCss), getComputedStyle(privacySide).filter);
  togglePrivacy();
  ok('ojo vuelve a mostrar montos', document.body.classList.contains('privacy') === wasPrivacy && !privacySide.textContent.includes('******'));
  privacyTemp(true);
  ok('al perder el foco se muestran asteriscos temporales', document.body.classList.contains('privacy-temp') && privacySide.textContent === '$******' && document.querySelector('#viewContent').textContent.includes('******'));
  privacyTemp(false);
  ok('al recuperar el foco vuelven los montos', !document.body.classList.contains('privacy-temp') && !privacySide.textContent.includes('******') && !document.querySelector('#viewContent').textContent.includes('******'));

  // ---------- montos ocultos: siempre positivos y del mismo color ----------
  const prevPrivSign = state.settings.hideAmounts;
  const prevViewSign = ui.view;
  const prevSelectedSign = ui.selectedAccount;
  if (!state.settings.hideAmounts) togglePrivacy();
  const hiddenForms = [formatMoney(-1234.5), formatMoney(1234.5), maskMoney(-1234.5), maskMoney(1234.5), formatCompact(-1234.5), formatCompact(1234.5)].join('|');
  ok('montos ocultos siempre son positivos y con el mismo formato', hiddenForms === '$******|$******|$******|$******|$***|$***' && formatMoney(-1) === '$******' && !formatMoney(-1).includes('−'), hiddenForms);
  ui.selectedAccount = 'acc-credit';
  setView('accounts');
  const summaryValues = [...document.querySelectorAll('#viewContent .sc-value')];
  const summaryColors = new Set(summaryValues.map(el => getComputedStyle(el).color));
  ok('tarjetas de resumen ocultan importes sin signos ni colores de negativo', summaryValues.length === 5 && summaryValues.every(el => el.textContent === '$******') && summaryColors.size === 1, summaryValues.map(el => el.textContent + ':' + getComputedStyle(el).color).join(' | '));
  const txHiddenAmounts = [...document.querySelectorAll('#viewContent .detail-tx-list .tx-amount')];
  ok('movimientos ocultos no muestran signos ni colores distintos', txHiddenAmounts.length >= 1 && txHiddenAmounts.every(el => el.textContent === '$******') && new Set(txHiddenAmounts.map(el => getComputedStyle(el).color)).size === 1, txHiddenAmounts.map(el => el.textContent + ':' + getComputedStyle(el).color).join(' | '));
  const hiddenChange = changeBadgeHTML({ delta: -1234.5, pct: -12.3 }, '1M');
  ok('variación oculta no muestra flechas, signos ni color de negativo', !/[▲▼−+]/.test(hiddenChange) && hiddenChange.includes('$******') && hiddenChange.includes('***%'), hiddenChange);
  const detailBalanceHidden = document.querySelector('#viewContent .detail-balance');
  const detailChangeHidden = document.querySelector('#viewContent .detail-change');
  ok('saldo y variación ocultos del detalle comparten color', detailBalanceHidden?.textContent === '$******' && !!detailChangeHidden && !/[▲▼−+]/.test(detailChangeHidden.textContent) && getComputedStyle(detailBalanceHidden).color === getComputedStyle(detailChangeHidden).color, (detailBalanceHidden?.textContent || '') + ' / ' + (detailChangeHidden?.textContent || '') + ' / ' + (detailBalanceHidden ? getComputedStyle(detailBalanceHidden).color : '') + ' vs ' + (detailChangeHidden ? getComputedStyle(detailChangeHidden).color : ''));
  const sideHiddenValues = [document.querySelector('#sideNetWorth'), ...document.querySelectorAll('#sideMetrics .sm-value'), ...document.querySelectorAll('#sideAccounts .side-acc-balance'), ...document.querySelectorAll('#sideAccounts .side-group-total')].filter(Boolean);
  const sideHiddenColors = new Set(sideHiddenValues.map(el => getComputedStyle(el).color));
  ok('valores ocultos de la barra lateral son positivos y del mismo color', sideHiddenValues.length >= 8 && sideHiddenValues.every(el => el.textContent === '$******') && sideHiddenColors.size === 1, sideHiddenValues.length + ' :: ' + [...sideHiddenColors].join(' | ') + ' :: ' + sideHiddenValues.map(el => el.textContent).join(','));
  if (!prevPrivSign) togglePrivacy();
  ui.selectedAccount = prevSelectedSign;
  setView(prevViewSign);

  // ---------- personalización: foto de perfil, acento y privacidad en ajustes ----------
  ok('ajustes por defecto: acento vino y sin foto', state.settings.accent === 'vino' && state.settings.profilePhoto === '');
  const badSan = sanitizeState({ settings: { accent: '<script>', profilePhoto: 'javascript:alert(1)' } }).settings;
  ok('sanitiza acento inválido y foto no permitida', badSan.accent === 'vino' && badSan.profilePhoto === '', JSON.stringify(badSan));
  const pc = document.createElement('canvas'); pc.width = 64; pc.height = 40;
  const pg = pc.getContext('2d'); pg.fillStyle = '#2b6cb0'; pg.fillRect(0, 0, 64, 40); pg.fillStyle = '#fff'; pg.fillRect(16, 10, 32, 20);
  const blob = await new Promise(resolve => pc.toBlob(resolve, 'image/png'));
  ok('se genera imagen de prueba', !!blob);
  const processed = await fileToProfilePhoto(new File([blob], 'perfil.png', { type: 'image/png' }));
  ok('foto se recorta y comprime a cuadrado pequeño', validProfilePhoto(processed) && processed.indexOf('data:image/jpeg;base64,') === 0 && processed.length < 150000, processed.slice(0, 40) + ' len=' + processed.length);
  const logoProcessed = await fileToAccountLogo(new File([blob], 'banco.png', { type: 'image/png' }));
  ok('imagen de banco se recorta y comprime como logo', validAccountLogo(logoProcessed) && logoProcessed.indexOf('data:image/jpeg;base64,') === 0 && logoProcessed.length < 150000, logoProcessed.slice(0, 40) + ' len=' + logoProcessed.length);
  let rejected = false;
  try { await fileToProfilePhoto(new File(['hola'], 'x.txt', { type: 'text/plain' })); } catch (_) { rejected = true; }
  ok('archivo que no es imagen se rechaza', rejected);
  state.settings.profilePhoto = processed;
  renderAll();
  const brandImg = document.querySelector('#brandMark img'), lockImg = document.querySelector('#lockMark img');
  ok('foto reemplaza la K en barra lateral y bloqueo', !!brandImg && !!lockImg && brandImg.getAttribute('src') === processed && lockImg.getAttribute('src') === processed);
  ok('la K no queda visible cuando hay foto', document.querySelector('#brandMark').textContent.trim() === '' && document.querySelector('#lockMark').textContent.trim() === '');
  openSettingsDialog();
  ok('ajustes muestran Perfil y Apariencia', !!document.querySelector('#profileInput') && !!document.querySelector('[data-action="pick-photo"]') && document.querySelectorAll('.accent-opt').length === 4);
  const settingsGroupLabels = [...document.querySelectorAll('#modalRoot .settings-group-label')].map(el => el.textContent);
  const settingsRowTitles = [...document.querySelectorAll('#modalRoot .srow-title')].map(el => el.textContent);
  ok('ajustes agrupan Apariencia y Datos estilo MoneyWiz', settingsGroupLabels.includes('Apariencia') && settingsGroupLabels.includes('Datos') && document.querySelectorAll('#modalRoot .settings-card').length >= 4, settingsGroupLabels.join(', '));
  ok('apartados de Apariencia y Datos están presentes', ['Tema', 'Tamaño de fuente', 'Color de acento', 'Barra de navegación', 'Parte superior de las pantallas', 'Cantidades', 'Filas de transacción', 'Campos de transacción', 'Categorías', 'Contactos y beneficiarios', 'Monedas'].every(t => settingsRowTitles.includes(t)), settingsRowTitles.join(', '));
  ok('ajustes ofrecen 4 tamaños de fuente', document.querySelectorAll('.font-opt').length === 4 && document.querySelector('.font-opt.active')?.getAttribute('data-size') === 'md');
  document.querySelector('.font-opt[data-size="lg"]')?.click();
  await sleep(30);
  ok('tamaño de fuente se aplica y persiste', state.settings.fontSize === 'lg' && document.body.getAttribute('data-font-size') === 'lg' && document.querySelector('.font-opt.active')?.getAttribute('data-size') === 'lg');
  document.querySelector('.font-opt[data-size="md"]')?.click();
  await sleep(30);
  ok('tamaño de fuente vuelve a normal', state.settings.fontSize === 'md' && document.body.getAttribute('data-font-size') === 'md');
  document.querySelector('#modalRoot [data-action="open-settings-page"][data-page="nav"]')?.click();
  await sleep(25);
  ok('subpágina de barra de navegación muestra las 5 pestañas', document.querySelector('#modalTitle')?.textContent === 'Ajustes' && document.querySelectorAll('#modalRoot [data-action="toggle-pref"][data-group="nav"]').length === 5 && document.querySelector('#modalRoot .settings-page-head h3')?.textContent === 'Barra de navegación');
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="nav"][data-key="reports"]')?.click();
  await sleep(25);
  ok('ocultar pestaña quita su botón de la barra inferior', state.settings.nav.reports === false && [...document.querySelectorAll('#nav .nav-btn')].find(b => b.getAttribute('data-view') === 'reports')?.hidden === true, JSON.stringify(state.settings.nav));
  for (const tab of ['movements', 'budgets', 'recurring']) {
    document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="nav"][data-key="' + tab + '"]')?.click();
    await sleep(25);
  }
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="nav"][data-key="accounts"]')?.click();
  await sleep(25);
  ok('no se puede ocultar la última pestaña visible', state.settings.nav.accounts === true && navPrefs().accounts === true && document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="nav"][data-key="accounts"]')?.getAttribute('aria-checked') === 'true');
  for (const tab of ['movements', 'budgets', 'recurring', 'reports']) {
    document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="nav"][data-key="' + tab + '"]')?.click();
    await sleep(25);
  }
  ok('pestañas de navegación se restauran', Object.values(navPrefs()).every(Boolean) && [...document.querySelectorAll('#nav .nav-btn')].every(b => !b.hidden));
  document.querySelector('#modalRoot .settings-back')?.click();
  await sleep(25);
  document.querySelector('#modalRoot [data-action="open-settings-page"][data-page="amounts"]')?.click();
  await sleep(25);
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="amounts"][data-key="decimals"]')?.click();
  await sleep(25);
  ok('desactivar decimales reformatea los importes sin decimales', state.settings.amounts.decimals === false && formatMoney(10) === '$10', formatMoney(10));
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="amounts"][data-key="decimals"]')?.click();
  await sleep(25);
  ok('reactivar decimales vuelve a mostrar centavos', state.settings.amounts.decimals === true && formatMoney(10) === '$10.00');
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="amounts"][data-key="colors"]')?.click();
  await sleep(25);
  ok('colores de importes se desactivan con atributo en body', state.settings.amounts.colors === false && document.body.getAttribute('data-amount-colors') === 'off');
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="amounts"][data-key="colors"]')?.click();
  await sleep(25);
  const prefSan = sanitizeState({ settings: { fontSize: 'xl', nav: { reports: false }, amounts: { signs: false }, txRows: { group: 'day' }, txFields: { uppercase: true }, customCategories: { expense: ['Mascotas', 'Mascotas', 'Comida', ''], income: ['Becas'] } } }).settings;
  ok('sanitiza preferencias nuevas y categorías personalizadas', prefSan.fontSize === 'xl' && prefSan.nav.reports === false && prefSan.nav.accounts === true && prefSan.amounts.signs === false && prefSan.amounts.decimals === true && prefSan.txRows.group === 'day' && prefSan.txFields.uppercase === true && prefSan.customCategories.expense.length === 1 && prefSan.customCategories.expense[0] === 'Mascotas' && prefSan.customCategories.income[0] === 'Becas', JSON.stringify(prefSan.customCategories));
  document.querySelector('#modalRoot .settings-back')?.click();
  await sleep(25);
  document.querySelector('#modalRoot [data-action="open-settings-page"][data-page="categories"]')?.click();
  await sleep(25);
  ok('subpágina de categorías lista gastos e ingresos', document.querySelector('#modalRoot .settings-page-head h3')?.textContent === 'Categorías' && document.querySelectorAll('#modalRoot .category-row').length === expenseCategories().length + incomeCategories().length && !!document.querySelector('#newCategoryExpense') && !!document.querySelector('#newCategoryIncome'));
  setVal('#newCategoryExpense', 'Mascotas');
  document.querySelector('#modalRoot [data-action="add-category"][data-type="expense"]')?.click();
  await sleep(30);
  ok('agregar categoría personalizada la guarda y la ofrece en formularios', state.settings.customCategories.expense.includes('Mascotas') && expenseCategories().includes('Mascotas') && document.querySelector('#modalRoot').textContent.includes('Mascotas') && categoryOptions('gasto', 'Mascotas').includes('value="Mascotas"'));
  setVal('#newCategoryExpense', 'mascotas');
  document.querySelector('#modalRoot [data-action="add-category"][data-type="expense"]')?.click();
  await sleep(30);
  ok('no permite categorías duplicadas', state.settings.customCategories.expense.filter(c => c === 'Mascotas').length === 1);
  setVal('#newCategoryIncome', 'Becas');
  document.querySelector('#modalRoot [data-action="add-category"][data-type="income"]')?.click();
  await sleep(30);
  ok('agregar categoría de ingreso la ofrece en ingresos', state.settings.customCategories.income.includes('Becas') && incomeCategories().includes('Becas') && categoryOptions('ingreso', 'Becas').includes('value="Becas"'));
  document.querySelector('#modalRoot [data-action="delete-category"][data-type="expense"][data-name="Mascotas"]')?.click();
  await sleep(30);
  ok('eliminar categoría personalizada la quita de las listas', !state.settings.customCategories.expense.includes('Mascotas') && !expenseCategories().includes('Mascotas'));
  document.querySelector('#modalRoot [data-action="delete-category"][data-type="income"][data-name="Becas"]')?.click();
  await sleep(30);
  ok('categoría de ingreso eliminada', !state.settings.customCategories.income.includes('Becas'));
  document.querySelector('#modalRoot .settings-back')?.click();
  await sleep(25);
  ok('volver desde subpágina regresa a Apariencia y Datos', document.querySelector('#modalTitle')?.textContent === 'Ajustes' && document.querySelectorAll('#modalRoot .theme-opt').length === 3 && document.querySelectorAll('#modalRoot .accent-opt').length === 4);
  document.querySelector('#modalRoot [data-action="open-settings-page"][data-page="txfields"]')?.click();
  await sleep(25);
  document.querySelector('#modalRoot [data-action="toggle-pref"][data-group="txFields"][data-key="contact"]')?.click();
  await sleep(25);
  ok('desactivar campo de contacto se refleja en preferencias', state.settings.txFields.contact === false);
  closeModal(false);
  await sleep(20);
  openTransactionDialog();
  await sleep(20);
  ok('diálogo de movimiento oculta el campo de contacto si está desactivado', document.querySelector('#txContactWrap')?.hidden === true);
  closeModal(false);
  await sleep(20);
  togglePref('txFields', 'contact');
  openSettingsDialog('main');
  await sleep(25);
  ok('ajustes vuelven a la página principal con contacto restaurado', !!document.querySelector('#profileInput') && state.settings.txFields.contact === true);
  ok('vista previa de perfil con foto y botón quitar', !!document.querySelector('#avatarPreview img') && !document.querySelector('#profileRemoveBtn').hidden);
  document.querySelector('[data-action="set-accent"][data-accent-choice="oceano"]').click();
  await sleep(30);
  ok('cambio de acento aplicado al documento', state.settings.accent === 'oceano' && document.body.getAttribute('data-accent') === 'oceano' && document.querySelector('.accent-opt.active')?.getAttribute('data-accent-choice') === 'oceano');
  const accentColor = getComputedStyle(document.body).getPropertyValue('--accent').trim();
  ok('variable CSS de acento actualizada', accentColor === '#2b6cb0', accentColor);
  const privacyPrev = document.querySelector('#currencyPreview');
  document.querySelector('[data-action="toggle-setting"][data-key="hideAmounts"]').click();
  await sleep(40);
  ok('interruptor de privacidad en ajustes oculta con asteriscos', state.settings.hideAmounts && document.querySelector('#sideNetWorth').textContent === '$******' && privacyPrev.textContent.includes('******'), privacyPrev.textContent);
  document.querySelector('[data-action="toggle-setting"][data-key="hideAmounts"]').click();
  await sleep(40);
  ok('interruptor de privacidad vuelve a mostrar montos', !state.settings.hideAmounts && !document.querySelector('#sideNetWorth').textContent.includes('******') && !document.querySelector('#currencyPreview').textContent.includes('******'));
  document.querySelector('[data-action="remove-photo"]').click();
  await sleep(40);
  ok('quitar foto restaura la K', !document.querySelector('#brandMark img') && document.querySelector('#brandMark').textContent.trim() === 'K' && !document.querySelector('#avatarPreview img') && document.querySelector('#profileRemoveBtn').hidden && state.settings.profilePhoto === '');
  closeModal(false);
  await sleep(30);
  setAccent('vino');
  ok('acento vuelve a vino', document.body.getAttribute('data-accent') === 'vino' && state.settings.accent === 'vino');

  // ---------- tema claro / oscuro / automático ----------
  ok('tema por defecto claro', state.settings.theme === 'light' && document.body.getAttribute('data-theme') === 'light');
  const badTheme = sanitizeState({ settings: { theme: 'neon' } }).settings;
  ok('sanitiza tema inválido a claro', badTheme.theme === 'light', JSON.stringify(badTheme));
  const badAccSan = sanitizeState({ accounts: [{ id: 'x', name: 'X', type: 'credito', initial: 0, color: 'nope', limit: 1200.5 }] }).accounts[0];
  ok('sanitiza color de cuenta inválido y conserva límite', badAccSan.color === '' && closeEnough(badAccSan.limit, 1200.5) && badAccSan.limit === 1200.5, JSON.stringify(badAccSan));
  openSettingsDialog();
  ok('ajustes muestran selector de tema con 3 opciones', document.querySelectorAll('.theme-opt').length === 3 && document.querySelectorAll('.theme-opt.active').length === 1 && document.querySelector('.theme-opt.active').getAttribute('data-theme-choice') === 'light');
  ok('ajustes enlazan los tres documentos legales y muestran la aceptación', document.querySelectorAll('#modalRoot [data-action="open-legal"]').length === 3 && /Aceptados/.test(document.querySelector('#modalRoot .modal-body').textContent), document.querySelector('#modalRoot .modal-body').textContent.slice(0, 80));
  document.querySelector('#modalRoot [data-action="open-legal"][data-doc="eula"]').click();
  await sleep(40);
  ok('documento legal se abre desde ajustes', !document.querySelector('#modalRoot').hidden && document.querySelector('#modalTitle').textContent.includes('EULA') && document.querySelector('#modalRoot .legal-modal-content').textContent.includes('Licencia otorgada'));
  closeModal(true);
  await sleep(220);
  ok('al cerrar el documento legal se vuelve a ajustes', !document.querySelector('#modalRoot').hidden && document.querySelector('#modalTitle').textContent === 'Ajustes' && document.querySelectorAll('.theme-opt').length === 3);
  document.querySelector('[data-action="set-theme"][data-theme-choice="dark"]').click();
  await sleep(40);
  ok('modo oscuro se aplica al documento', state.settings.theme === 'dark' && document.body.getAttribute('data-theme') === 'dark' && document.querySelector('.theme-opt.active')?.getAttribute('data-theme-choice') === 'dark');
  ok('variables CSS cambian en modo oscuro', getComputedStyle(document.body).getPropertyValue('--bg').trim() === '#111015' && getComputedStyle(document.body).getPropertyValue('--panel').trim() === '#1b1a21');
  ok('fondo oscuro calculado', getComputedStyle(document.body).backgroundColor === 'rgb(17, 16, 21)', getComputedStyle(document.body).backgroundColor);
  document.querySelector('[data-action="set-theme"][data-theme-choice="auto"]').click();
  await sleep(40);
  const sysDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  ok('tema automático sigue al sistema', state.settings.theme === 'auto' && document.body.getAttribute('data-theme') === (sysDark ? 'dark' : 'light'), state.settings.theme + ' / ' + document.body.getAttribute('data-theme'));
  document.querySelector('[data-action="set-theme"][data-theme-choice="light"]').click();
  await sleep(40);
  ok('vuelve al tema claro', state.settings.theme === 'light' && document.body.getAttribute('data-theme') === 'light' && getComputedStyle(document.body).getPropertyValue('--bg').trim() === '#f2f2f7');
  openSettingsDialog('main');
  const settingsOverlay = document.querySelector('#modalRoot');
  settingsOverlay.click();
  const stayedAfterOne = !settingsOverlay.hidden && document.querySelector('#modalTitle')?.textContent === 'Ajustes';
  document.querySelector('#modalRoot .modal').click();
  settingsOverlay.click();
  const stayedAfterReset = !settingsOverlay.hidden;
  settingsOverlay.click();
  ok('ajustes requieren dos clics fuera para salir', stayedAfterOne && stayedAfterReset && settingsOverlay.hidden, stayedAfterOne + ' / ' + stayedAfterReset + ' / ' + settingsOverlay.hidden);
  openAccountDialog('acc-credit');
  const accountOverlay = document.querySelector('#modalRoot');
  accountOverlay.click();
  const cardStayedAfterOne = !accountOverlay.hidden && document.querySelector('#modalTitle')?.textContent === 'Editar cuenta';
  accountOverlay.click();
  ok('los ajustes de una tarjeta también requieren dos clics fuera para cerrarse', cardStayedAfterOne && accountOverlay.hidden, cardStayedAfterOne + ' / ' + accountOverlay.hidden);
  await sleep(20);

  // ---------- navegación por mes ----------
  ui.month = startOfMonth(todayDate());
  const baseMonth = monthKey(ui.month);
  shiftMonth(-1);
  ok('mes anterior', monthKey(ui.month) !== baseMonth);
  goCurrentMonth();
  ok('botón Hoy vuelve al mes actual', monthKey(ui.month) === monthKey(startOfMonth(todayDate())));

  // ---------- PIN y bloqueo ----------
  ok('Web Crypto disponible en este entorno', !!(window.crypto && window.crypto.subtle));
  const rec = await createPinRecord('1234');
  ok('PIN se guarda como hash con sal', rec.verifier !== '1234' && rec.salt.length > 0 && rec.verifier.length > 10 && rec.algo !== undefined, JSON.stringify(rec));
  ok('PIN correcto verifica', await verifyPinRecord('1234', rec));
  ok('PIN incorrecto no verifica', !(await verifyPinRecord('1235', rec)));

  const t0 = performance.now();
  const testRec = await createPinRecord('9876');
  ok('derivación de PIN funciona', await verifyPinRecord('9876', testRec), Math.round(performance.now() - t0) + 'ms');

  openPinDialog('set');
  setVal('#pinNew', '2468');
  setVal('#pinConfirm', '2468');
  await submitForm(1100);
  ok('bloqueo con PIN activado', securityEnabled() && !!state.settings.security.salt && !!state.settings.security.verifier);
  closeModal(false);
  await sleep(200);
  closeModal(false);
  lockApp(false);
  ok('bloquear oculta la app y muestra pantalla de bloqueo', ui.locked && !document.querySelector('#lockScreen').hidden && document.body.classList.contains('is-locked'));
  ok('bloquear cierra diálogos abiertos', document.querySelector('#modalRoot').hidden);
  setVal('#unlockPin', '0000');
  document.querySelector('#unlockForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await sleep(350);
  ok('PIN incorrecto mantiene bloqueada la app', ui.locked && /incorrecto/i.test(document.querySelector('#unlockError').textContent), document.querySelector('#unlockError').textContent);
  setVal('#unlockPin', '2468');
  document.querySelector('#unlockForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await sleep(500);
  ok('PIN correcto desbloquea', !ui.locked && document.querySelector('#lockScreen').hidden && !document.body.classList.contains('is-locked'));

  openPinDialog('disable');
  setVal('#pinCurrent', '2468');
  await submitForm(700);
  closeModal(false);
  closeModal(false);
  ok('bloqueo con PIN desactivado', !securityEnabled() && !state.settings.security.salt && !state.settings.security.verifier);

  // deja los datos limpios para la prueba de persistencia
  state.accounts = state.accounts.filter(a => a.id !== 'test-savings');
  // (los movimientos de prueba ya se eliminaron; la transferencia de prueba queda enlazada a test-savings)
  state.transactions = state.transactions.filter(t => t.accountId !== 'test-savings' && t.toAccountId !== 'test-savings');
  renderAll();
} catch (err) {
  out.push({ name: 'EXCEPCIÓN EN LAS PRUEBAS', pass: false, extra: String(err && err.stack ? err.stack : err) });
}

const failed = out.filter(t => !t.pass);
return JSON.stringify({ total: out.length, passed: out.length - failed.length, failed: failed.map(f => f.name + ' :: ' + f.extra), all: out.map(t => (t.pass ? 'OK ' : 'FAIL ') + t.name) });
