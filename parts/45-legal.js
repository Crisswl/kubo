/* ============================================================
   Kubo · documentos legales y aceptación en el primer inicio
   ============================================================ */
'use strict';

const LEGAL_DOCS = [
  {
    key: 'terms',
    tab: 'Términos y condiciones',
    shortTitle: 'Términos y condiciones',
    title: 'Términos y condiciones de uso',
    html: '<h4>1. Aceptación</h4>' +
      '<p>Al usar Kubo aceptas estos Términos y condiciones, el Aviso de privacidad y el EULA. Si no estás de acuerdo, no uses la aplicación. La aceptación queda registrada en tus ajustes locales junto con la versión de los documentos.</p>' +
      '<h4>2. Objeto y naturaleza de la app</h4>' +
      '<p>Kubo es una herramienta de finanzas personales para macOS que funciona de forma local y guarda tus datos únicamente en tu equipo. La única conexión a internet es opcional: la descarga del icono del sitio web de un banco cuando tú lo solicitas al indicar su URL. Si decides vincular un pago programado con el Calendario de Apple, Kubo te pedirá permiso de acceso a Calendario y creará, actualizará o quitará únicamente los eventos creados por Kubo para ese pago; si no lo vinculas, no accede a tus calendarios. Los cálculos, saldos, presupuestos, proyecciones y reportes son informativos y no constituyen asesoría financiera, contable, fiscal ni legal. Eres responsable de verificar la información y de tomar tus decisiones.</p>' +
      '<h4>3. Uso permitido</h4>' +
      '<ul><li>Puedes usar Kubo para fines personales o profesionales legítimos, cumpliendo la ley aplicable.</li>' +
      '<li>No debes usar la app para actividades ilícitas, para almacenar información de terceros sin autorización o para intentar vulnerar su seguridad.</li>' +
      '<li>Eres responsable de mantener la confidencialidad de tu PIN y de la seguridad de tu cuenta de macOS.</li></ul>' +
      '<h4>4. Datos y copias de seguridad</h4>' +
      '<p>La información se guarda cifrada en tu Mac. No hay servidor, respaldo automático ni sincronización. Si borras los datos, pierdes el acceso al PIN o dañas el equipo, la recuperación depende de tus propias copias. Kubo no se hace responsable de pérdidas derivadas de la falta de copias, del olvido del PIN o del acceso a tu cuenta de usuario.</p>' +
      '<h4>5. Disponibilidad y cambios</h4>' +
      '<p>La app se proporciona «tal cual» y «según disponibilidad». Podemos actualizar la aplicación, sus funciones o estos documentos. Si los cambios son materiales, la app pedirá una nueva aceptación. El uso continuado tras una actualización implica la aceptación de los términos vigentes.</p>' +
      '<h4>6. Garantías y responsabilidad</h4>' +
      '<p>En la medida permitida por la ley, Kubo se ofrece sin garantías expresas o implícitas de exactitud, idoneidad para un fin concreto o ausencia de errores. La responsabilidad total por el uso de la app se limita al importe máximo permitido por la legislación aplicable. Nada en estos términos excluye derechos que la ley te reconozca como consumidor y que no puedan renunciarse.</p>' +
      '<h4>7. Terminación</h4>' +
      '<p>Puedes dejar de usar Kubo en cualquier momento y eliminar tus datos desde Ajustes. Si incumples estos términos, cesa el derecho de uso de la aplicación.</p>' +
      '<h4>8. Legislación aplicable</h4>' +
      '<p>Estos términos se interpretan conforme a las leyes del lugar donde resides habitualmente, sin perjuicio de las normas imperativas de protección al consumidor que resulten aplicables.</p>' +
      '<h4>9. Contacto</h4>' +
      '<p>Para consultas sobre estos términos, soporte o reportes de seguridad puedes escribir a onassiscrvz@gmail.com o abrir un issue en https://github.com/Crisswl/kubo/issues. Los reportes de vulnerabilidades deben enviarse de forma privada.</p>'
  },
  {
    key: 'privacy',
    tab: 'Aviso de privacidad',
    shortTitle: 'Aviso de privacidad',
    title: 'Aviso de privacidad',
    html: '<h4>1. Responsable y alcance</h4>' +
      '<p>Kubo es una aplicación local. El desarrollador no recopila, recibe, transmite ni vende datos personales desde la app. La información que registras permanece en tu Mac y queda bajo tu control.</p>' +
      '<h4>2. Datos que se guardan en tu dispositivo</h4>' +
      '<p>La app almacena localmente las cuentas (incluida la URL del banco y la imagen o icono opcional de la cuenta o tarjeta), movimientos, presupuestos, pagos programados, ajustes, la foto de perfil opcional, el verificador cifrado del PIN y el registro de aceptación de estos documentos (versión y fecha). Si decides vincular un pago programado con el Calendario de Apple, Kubo te pedirá permiso de acceso a Calendario, creará y actualizará un evento con el nombre, importe, cuenta, categoría y frecuencia del pago y la marca «Creado desde Kubo», y guardará los identificadores de esos eventos para poder actualizarlos o quitarlos; solo modifica eventos creados por Kubo y no accede a tus calendarios si no usas esta función. No solicita nombre real, correo, teléfono, ubicación, contactos, datos de salud, credenciales bancarias ni identificadores publicitarios.</p>' +
      '<h4>3. Finalidades</h4>' +
      '<p>Los datos se usan exclusivamente para mostrar tus finanzas, calcular saldos y reportes, aplicar presupuestos y pagos programados, y recordar tus preferencias y opciones de seguridad dentro de la app.</p>' +
      '<h4>4. Comunicaciones y terceros</h4>' +
      '<p>Kubo no incluye analítica, publicidad, cookies ni servicios de terceros, y no se conecta a bancos ni a la nube. La única conexión a internet es opcional: cuando indicas la URL de un banco y pulsas «Obtener icono», sales del campo o guardas la cuenta, la app pide directamente al sitio indicado su página y su icono mediante una petición HTTPS efímera. Esa petición revela al sitio tu dirección IP y datos técnicos estándar de la conexión (como el agente de usuario); el desarrollador no recibe ni almacena esa información y no se envían datos financieros. El icono se guarda cifrado en tu Mac. Si no usas esta función, la app no se conecta a internet.</p>' +
      '<h4>5. Seguridad</h4>' +
      '<p>En la app de macOS los datos se cifran en disco con AES-256-GCM y una clave local aleatoria guardada en la misma carpeta privada de Kubo; el PIN se guarda como hash con sal (PBKDF2-HMAC-SHA-256) y nunca en texto plano. Puedes ocultar montos, ocultar la app al perder el foco y bloquearla con PIN. La ventana permite capturas de pantalla y grabaciones; si compartes tu pantalla, se verá lo que esté visible en ese momento, así que activa «Ocultar montos» o bloquea la app cuando sea necesario. La seguridad depende también de la contraseña de tu Mac, de FileVault y de tus copias de seguridad.</p>' +
      '<h4>6. Conservación y derechos</h4>' +
      '<p>Los datos se conservan hasta que los elimines. Puedes consultarlos, corregirlos, exportarlos manualmente si lo necesitas o suprimirlos desde Ajustes → Eliminar todos los datos; también puedes borrar la carpeta ~/Library/Application Support/Kubo. La app no tiene servidores ni cuentas, por lo que no hay solicitudes de acceso que deban enviarse a un tercero. Si olvidas tu PIN, deberás borrar los datos para entrar.</p>' +
      '<h4>7. Cambios</h4>' +
      '<p>Si este aviso cambia, se actualizará la versión del documento y la app solicitará una nueva aceptación cuando los cambios sean materiales. La versión vigente indica la fecha de última actualización.</p>'
  },
  {
    key: 'eula',
    tab: 'EULA',
    shortTitle: 'EULA',
    title: 'EULA — Contrato de licencia de usuario final',
    html: '<h4>1. Licencia otorgada</h4>' +
      '<p>Kubo se distribuye de forma gratuita como software de código abierto bajo la licencia MIT incluida en el repositorio del proyecto (archivo LICENSE). Se te concede una licencia personal, gratuita, no exclusiva y mundial para usar, copiar, modificar, fusionar, publicar, distribuir, sublicenciar y vender copias del software, siempre que el aviso de copyright y la nota de permiso de la licencia MIT se incluyan en todas las copias o partes sustanciales del software. La licencia no se vende: el software se licencia.</p>' +
      '<h4>2. Condiciones de la licencia MIT</h4>' +
      '<p>El aviso de copyright y la presente nota de permiso deben conservarse en todas las copias o partes sustanciales de Kubo. El código fuente también está disponible en el repositorio público para su revisión, compilación y mejora.</p>' +
      '<h4>3. Nombre, icono y propiedad intelectual</h4>' +
      '<p>La licencia MIT cubre el código y la documentación, pero no concede derecho a usar el nombre «Kubo», su icono o su logotipo para promocionar productos derivados ni a insinuar que el proyecto original respalda tu versión. Tus datos financieros, la foto de perfil, las imágenes de tus cuentas y el contenido que creas son tuyos y nunca se reclaman como propiedad de la app.</p>' +
      '<h4>4. Componentes del sistema</h4>' +
      '<p>Kubo usa WebKit, CryptoKit, Cocoa, EventKit y otros componentes de macOS proporcionados por Apple. Su uso se rige también por los términos de Apple aplicables a tu sistema operativo. Este contrato se celebra únicamente entre tú y el desarrollador de Kubo, no con Apple.</p>' +
      '<h4>5. Soporte y actualizaciones</h4>' +
      '<p>La app se entrega sin obligación de soporte, mantenimiento ni actualizaciones, salvo que el distribuidor ofrezca lo contrario por escrito. Las actualizaciones pueden modificar funciones o requisitos del sistema.</p>' +
      '<h4>6. Exclusión de garantías</h4>' +
      '<p>En la medida permitida por la ley, el software se proporciona «tal cual», sin garantías de funcionamiento ininterrumpido, exactitud de cálculos o idoneidad para un propósito específico. No se garantiza que la app esté libre de errores. Esta cláusula no restringe los derechos que la licencia MIT te reconoce.</p>' +
      '<h4>7. Limitación de responsabilidad</h4>' +
      '<p>En la medida permitida por la ley, el desarrollador y los titulares del copyright no responderán por daños indirectos, incidentales, especiales o consecuentes, ni por pérdida de datos o beneficios derivados del uso o de la imposibilidad de usar la app. Nada aquí limita derechos irrenunciables del consumidor.</p>' +
      '<h4>8. Terminación y aceptación</h4>' +
      '<p>Puedes dejar de usar Kubo en cualquier momento y eliminar la aplicación y su carpeta de datos. Si dejas de cumplir la licencia MIT, cesa el permiso para usar, copiar o distribuir el software. Al aceptar estos documentos confirmas que leíste y aceptas el EULA junto con los Términos y condiciones y el Aviso de privacidad.</p>'
  }
];

function legalDoc(key) {
  return LEGAL_DOCS.find(d => d.key === key) || LEGAL_DOCS[0];
}

function legalAccepted() {
  const l = state && state.settings ? state.settings.legal : null;
  return !!(l && l.accepted === true && l.version === LEGAL_VERSION);
}

function legalAcceptedAtText() {
  const iso = state && state.settings && state.settings.legal ? state.settings.legal.acceptedAt : '';
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  try { return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); }
  catch (_) { return iso.slice(0, 10); }
}

function renderLegalGate(tabKey) {
  const doc = legalDoc(tabKey);
  const tabs = $('#legalGateTabs');
  const content = $('#legalGateContent');
  if (!tabs || !content) return;
  tabs.innerHTML = LEGAL_DOCS.map(d =>
    '<button type="button" role="tab" id="legal-tab-' + d.key + '" class="legal-tab' + (d.key === doc.key ? ' active' : '') + '"' +
    ' data-action="legal-tab" data-doc="' + d.key + '" aria-controls="legalGateContent" aria-selected="' + (d.key === doc.key ? 'true' : 'false') + '">' +
    escapeHTML(d.tab) + '</button>'
  ).join('');
  content.setAttribute('aria-labelledby', 'legal-tab-' + doc.key);
  content.innerHTML = doc.html;
  content.scrollTop = 0;
}

function showLegalGate(tabKey = 'terms') {
  const gate = $('#legalGate');
  if (!gate) return;
  closeModal(false);
  const mark = $('#legalMark');
  if (mark) mark.innerHTML = profilePhotoHTML();
  const ver = $('#legalGateVersion');
  if (ver) ver.textContent = LEGAL_VERSION;
  const footVer = $('#legalFootVersion');
  if (footVer) footVer.textContent = LEGAL_VERSION;
  renderLegalGate(tabKey);
  gate.hidden = false;
  document.body.classList.add('legal-locked');
  const shell = $('#appShell');
  if (shell) shell.setAttribute('inert', '');
  const lock = $('#lockScreen');
  if (lock) lock.setAttribute('inert', '');
  document.title = 'Kubo — Aviso legal';
  setTimeout(() => {
    const btn = $('#legalAcceptBtn');
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (_) {} }
  }, 60);
}

function showLegalGateIfNeeded() {
  if (legalAccepted()) return false;
  showLegalGate('terms');
  return true;
}

function acceptLegal() {
  state.settings.legal = { accepted: true, version: LEGAL_VERSION, acceptedAt: new Date().toISOString() };
  saveState();
  const gate = $('#legalGate');
  if (gate) gate.hidden = true;
  document.body.classList.remove('legal-locked');
  const shell = $('#appShell');
  if (shell) shell.removeAttribute('inert');
  const lock = $('#lockScreen');
  if (lock) lock.removeAttribute('inert');
  document.title = ui.locked
    ? 'Kubo — Bloqueado'
    : 'Kubo — ' + (VIEW_META[ui.view] ? VIEW_META[ui.view].title : 'Finanzas personales');
  if (ui.locked) {
    const input = $('#unlockPin');
    if (input) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (_) {} }, 40);
  } else {
    const nav = document.querySelector('#nav .nav-btn.active');
    if (nav) { try { nav.focus({ preventScroll: true }); } catch (_) {} }
  }
  if (!IS_NATIVE) showToast('Términos y condiciones aceptados');
}

function declineLegal() {
  if (nativePost({ type: 'quit' })) return;
  const card = document.querySelector('#legalGate .legal-card');
  if (card) {
    card.innerHTML = '<div class="legal-head"><div class="legal-mark">K</div><div><span class="legal-eyebrow">Kubo · Legal</span>' +
      '<h2 id="legalGateTitle">No has aceptado los términos</h2>' +
      '<p>Kubo necesita que aceptes los Términos y condiciones, el Aviso de privacidad y el EULA para funcionar. Cierra esta pestaña si no deseas continuar.</p></div></div>';
  }
  document.title = 'Kubo — Aviso legal';
}

function openLegalDialog(key, fromSettings = false) {
  if (legalGateShowing()) return;
  const doc = legalDoc(key);
  const reopen = () => {
    if (!fromSettings) return;
    setTimeout(() => {
      const gate = $('#legalGate');
      if (gate && !gate.hidden) return;
      openSettingsDialog();
    }, 170);
  };
  openModal({
    title: doc.title,
    subtitle: 'Versión ' + LEGAL_VERSION + ' · ' + LEGAL_DATE,
    submitLabel: 'Cerrar',
    hideCancel: true,
    wide: true,
    autoFocus: false,
    body: '<div class="legal-content legal-modal-content" tabindex="0">' + doc.html + '</div>',
    onSubmit: () => { reopen(); return true; },
    onCancel: reopen
  });
  setTimeout(() => {
    const content = document.querySelector('#modalRoot .legal-modal-content');
    if (content) { try { content.focus({ preventScroll: true }); } catch (_) {} }
  }, 50);
}
