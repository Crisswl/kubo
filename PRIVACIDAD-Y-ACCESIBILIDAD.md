# Kubo — Términos y condiciones, Aviso de privacidad, EULA y Accesibilidad

**Aplicación:** Kubo 1.0.0 para macOS 13 o posterior · **Documento:** versión 1.4 · **Última actualización:** 24 de diciembre de 2026

Este documento reúne los **Términos y condiciones de uso**, el **Aviso de privacidad**, el **EULA (contrato de licencia de usuario final)** y la declaración de **accesibilidad** de Kubo 1.0.0. Describe la app tal como está implementada. No sustituye una auditoría independiente de seguridad ni una certificación formal de accesibilidad. Al usar Kubo por primera vez, la app muestra la versión vigente de los tres documentos legales y exige su aceptación antes de continuar.

## 1. Términos y condiciones de uso

### 1.1. Aceptación

Al instalar, abrir o usar Kubo aceptas estos Términos y condiciones, el Aviso de privacidad y el EULA. La aceptación es obligatoria para usar la aplicación y queda registrada localmente en tus ajustes, junto con la versión de los documentos y la fecha de aceptación. Si no estás de acuerdo con alguno de ellos, no uses la app y ciérrala.

### 1.2. Objeto y naturaleza de la aplicación

Kubo es una herramienta de finanzas personales para macOS que funciona de forma local y guarda tu información únicamente en tu equipo. La única conexión a internet es opcional: la descarga del icono del sitio web de un banco cuando tú lo solicitas al indicar su URL; esa petición se hace directamente al sitio indicado y se rige también por sus propios términos. Si decides vincular un pago programado con el Calendario de Apple, Kubo te pedirá permiso de acceso a Calendario y creará, actualizará o quitará únicamente los eventos creados por Kubo para ese pago; si no lo vinculas, no accede a tus calendarios. Los saldos, cálculos, presupuestos, proyecciones, gráficas y reportes son informativos y pueden contener errores. Kubo no presta asesoría financiera, contable, fiscal, de inversión ni legal, y no sustituye el consejo de un profesional. Eres responsable de verificar la información y de las decisiones que tomes.

### 1.3. Uso permitido

- Puedes usar Kubo para fines personales o profesionales legítimos, cumpliendo la legislación que te resulte aplicable.
- No debes usar la app para actividades ilícitas, para almacenar datos de terceros sin autorización ni para intentar vulnerar su seguridad o la de tu equipo.
- Eres responsable de mantener la confidencialidad de tu PIN, de tu contraseña de macOS y de la seguridad física y lógica de tu equipo.
- Los datos de ejemplo que Kubo crea en el primer arranque son ficticios y solo sirven para probar la aplicación.

### 1.4. Datos, copias de seguridad y seguridad

La información se cifra en tu Mac con AES-256-GCM y una clave local. No hay servidor, respaldo automático ni sincronización en la nube. Si eliminas los datos, olvidas tu PIN, dañas el equipo o pierdes la carpeta `~/Library/Application Support/Kubo/`, la recuperación depende de tus propias copias. Kubo no se hace responsable de pérdidas derivadas de la falta de copias, del olvido del PIN ni del acceso a tu cuenta de macOS. Consulta el apartado 2 para conocer el detalle del tratamiento local y el apartado 4 para recomendaciones de seguridad.

### 1.5. Capturas de pantalla y compartición

La ventana de Kubo permite capturas de pantalla y grabaciones o comparticiones de pantalla. Eres responsable de lo que capturas, grabas o compartes y de las consecuencias de hacerlo. Si usas Kubo en una pantalla compartida o en un lugar concurrido, puedes activar «Ocultar montos», ocultar la app o bloquearla con PIN.

### 1.6. Disponibilidad, cambios y actualizaciones

La app se proporciona «tal cual» y «según disponibilidad». Podemos actualizar la aplicación, sus funciones o estos documentos. Si los cambios son materiales, la app pedirá una nueva aceptación. El uso continuado después de una actualización implica la aceptación de los términos vigentes. Las actualizaciones pueden modificar funciones, requisitos del sistema o la forma de guardar los datos; procura tener copias antes de actualizar.

### 1.7. Garantías y responsabilidad

En la medida permitida por la ley, Kubo se ofrece sin garantías expresas o implícitas de exactitud, comerciabilidad, idoneidad para un fin concreto, disponibilidad o ausencia de errores. En la misma medida, el desarrollador no responderá por daños indirectos, incidentales, especiales o consecuentes, ni por pérdida de datos o beneficios derivados del uso o de la imposibilidad de usar la app. La responsabilidad total por el uso de la aplicación se limita al importe que hayas pagado por ella o al máximo permitido por la legislación aplicable. Nada en estos términos excluye derechos irrenunciables que la ley te reconozca como consumidor.

### 1.8. Terminación

Puedes dejar de usar Kubo en cualquier momento y eliminar tus datos desde Ajustes. Si incumples estos términos, cesa tu derecho de uso de la aplicación.

### 1.9. Legislación aplicable y consumidores

Estos términos se interpretan conforme a las leyes del lugar donde resides habitualmente, sin perjuicio de las normas imperativas de protección al consumidor que resulten aplicables. Si alguna cláusula se declara inválida, el resto seguirá vigente.

### 1.10. Contacto

Para consultas sobre estos términos, soporte o reportes de seguridad puedes escribir a onassiscrvz@gmail.com o abrir un issue en https://github.com/Crisswl/kubo/issues. Los reportes de vulnerabilidades deben enviarse de forma privada según SECURITY.md. La URL pública de este documento es https://github.com/Crisswl/kubo/blob/main/PRIVACIDAD-Y-ACCESIBILIDAD.md.

## 2. Aviso de privacidad

### 2.1. Responsable y alcance

Kubo es una aplicación local. El desarrollador no recopila, recibe, transmite ni vende datos personales desde la app. La información que registras permanece en tu Mac y queda bajo tu control. Este aviso explica qué se guarda en el dispositivo, con qué finalidad y cómo puedes eliminarlo.

### 2.2. Qué datos guarda Kubo

- **Cuentas:** nombre, tipo (efectivo, banco, crédito, ahorro o inversión), saldo inicial, color y, en tarjetas de crédito, límite de crédito y fechas de corte y pago. En cuentas de banco y tarjetas de crédito puede guardarse la URL del banco, el icono descargado de ese sitio o una imagen propia.
- **Movimientos:** tipo (ingreso, gasto o transferencia), importe, cuenta de origen y, si aplica, cuenta de destino, categoría, contacto asociado, fecha y nota.
- **Presupuestos:** categoría y límite mensual.
- **Pagos programados:** nombre, importe, frecuencia (mensual o anual), día, mes, cuenta y categoría. Si decides vincular un pago con el Calendario de Apple, Kubo guarda los identificadores de los eventos que crea y escribe en ellos el nombre, importe, cuenta, categoría y frecuencia del pago junto con la marca «Creado desde Kubo»; para ello necesitas conceder permiso de acceso a Calendario. Kubo solo crea, actualiza y elimina eventos suyos, y no accede a tus calendarios si no usas esta función.
- **Contactos:** nombre y detalle opcional que agregas manualmente para indicar a quién transfieres o en qué se fue un gasto. No se leen ni sincronizan con la app Contactos de macOS.
- **Ajustes:** moneda, tema, color de acento, tamaño de fuente, pestañas visibles de la barra de navegación, aspecto de la parte superior de las pantallas (cabecera a color y tarjetas de resumen), formato de cantidades (decimales, colores y signos), filas de transacción (iconos, fechas, agrupación por mes o día, totales y botón de nuevo movimiento), campos de transacción (contacto, autocompletado y mayúsculas), categorías personalizadas de gasto e ingreso, preferencia de ocultar montos, saldos ocultos por cuenta o grupo, opciones de seguridad (sal y verificador del PIN, tiempo de bloqueo automático, bloqueo al ocultar, ocultar al perder el foco), foto de perfil opcional y registro de aceptación legal (versión, fecha e indicador de aceptado).
- **Foto de perfil:** la imagen elegida se recorta en cuadrado a 256 × 256 px, se convierte a JPEG y se guarda dentro del documento cifrado. No se usa la cámara ni la fototeca.
- **Imagen o icono del banco:** la imagen propia se recorta a cuadrado (hasta 256 px) y se guarda dentro del documento cifrado; el icono descargado del sitio del banco también se guarda cifrado junto con la URL de referencia. La cámara y la fototeca no se usan.

Kubo no accede a la app de Contactos de macOS ni pide ni almacena nombre real, correo electrónico, teléfono, ubicación, datos de salud, credenciales bancarias ni identificadores publicitarios. Los contactos que agregues manualmente solo contienen el nombre y el detalle que escribas. Tampoco se conecta a bancos ni solicita credenciales financieras; solo descarga el icono del sitio que tú indiques si usas esa función opcional.

Al primer arranque sin datos, la app crea un conjunto de ejemplo (4 cuentas, 8 presupuestos, 5 pagos programados, 4 contactos y 5 meses de movimientos) para que puedas probarla. Puedes editar o eliminar cualquier elemento, o usar «Eliminar todos los datos» en Ajustes.

### 2.3. Finalidades y base de uso

Los datos se usan exclusivamente para mostrar tus finanzas, calcular saldos y reportes, aplicar presupuestos y pagos programados, recordar tus preferencias y opciones de seguridad, y registrar que aceptaste los documentos legales. No se usan para publicidad, perfilado, analítica ni fines distintos. Al ser una app local sin comunicación con el desarrollador, no existe una transmisión de datos que requiera una base legal de tratamiento remoto; la aceptación de los documentos se guarda solo en tu dispositivo para poder acreditar que la viste.

### 2.4. Comunicaciones y terceros

Kubo no incluye analítica, publicidad, cookies ni servicios de terceros, y no se conecta a bancos ni a la nube. La única conexión a internet es opcional: cuando indicas la URL de un banco y pulsas «Obtener icono», sales del campo o guardas la cuenta, la app pide directamente al sitio indicado su página y su icono mediante una petición HTTPS efímera (sin cookies ni caché persistente). Esa petición revela al sitio tu dirección IP y datos técnicos estándar de la conexión (como el agente de usuario); el desarrollador no recibe ni almacena esa información y no se envían datos financieros. El icono se guarda cifrado en tu Mac. El sistema operativo y WebKit son componentes de Apple que se rigen por los términos de Apple.

### 2.5. Dónde y cómo se guardan los datos

En la app de macOS, toda la información vive en `~/Library/Application Support/Kubo/`:

| Archivo o carpeta | Contenido | Permisos |
|---|---|---|
| `Kubo/` | Carpeta de datos de la app | `0700` (solo tu usuario) |
| `data.enc` | Documento JSON completo (cuentas, movimientos, presupuestos, pagos, ajustes, foto, verificador del PIN y aceptación legal), cifrado con AES-256-GCM | `0600` |
| `.key` | Clave simétrica aleatoria de 256 bits (32 bytes) generada con `SecRandomCopyBytes` | `0600` |
| `data.corrupt-<marca>.enc` | Copia apartada si `data.enc` no se puede descifrar; no se sobrescribe | — |

- La escritura es atómica y el contenido se valida como JSON antes de guardarse; el documento debe pesar menos de 8 MB.
- La app usa un almacén web no persistente (`WKWebsiteDataStore.nonPersistent()`): no deja cookies, caché ni `localStorage` en el contenedor de WebKit.
- Si se abre `kubo.html` directamente en un navegador (modo sin app nativa), los datos se guardan en `localStorage` **sin cifrado en reposo** y el PIN solo actúa como barrera de acceso. La propia app lo indica en Ajustes; para cifrado en reposo hay que usar la app de macOS.
- Al borrar un dato o editar una cuenta, el documento completo se vuelve a cifrar y escribir.

### 2.6. Cifrado, PIN y alcance de la clave

- **Algoritmo:** AES-256-GCM mediante CryptoKit de Apple, con nonce aleatorio por operación y autenticación integrada, de modo que una alteración del archivo cifrado impide descifrarlo.
- **Clave:** 256 bits aleatorios guardados en `.key`, dentro de la misma carpeta privada de Kubo. No se usa el Llavero de macOS ni se deriva del PIN o de la contraseña de tu cuenta.
- **Qué protege:** evita que los datos queden en texto plano en el disco y que `data.enc` sea legible si se copia sin la clave. También protege el verificador del PIN, la foto de perfil y el registro de aceptación legal.
- **Qué no protege:** la clave está en la misma carpeta y la app la carga al iniciarse, por lo que el cifrado no detiene a alguien con acceso a tu cuenta de macOS mientras Kubo está cerrado, ni a un proceso malicioso que se ejecute con tus permisos. Mientras la app está abierta y desbloqueada, los datos están descifrados en memoria.
- **PIN opcional:** de 4 a 8 dígitos. Se guarda como hash PBKDF2-HMAC-SHA-256 con sal aleatoria de 16 bytes y 210 000 iteraciones cuando WebCrypto está disponible (respaldo con SHA-256 iterado 60 000 veces si no lo está). La comparación es en tiempo constante y el verificador vive dentro de `data.enc`; el PIN nunca se guarda en claro.
- **Bloqueo automático:** configurable en 1, 5, 15, 30 o 60 minutos, o «Nunca». Al activar el PIN se fija en 5 minutos por defecto. La inactividad se mide por interacción de teclado o puntero.
- **Bloquear al ocultar la app** (activado por defecto): al minimizar, ocultar o cambiar de aplicación, Kubo se bloquea si el PIN está activo. Si no hay PIN, oculta los montos temporalmente.
- **Bloqueo al iniciar:** si el PIN está activo, la pantalla de bloqueo aparece desde el arranque. El contenido de la app queda oculto y sin interacción.
- **Bloqueo manual:** botón «Bloquear ahora», menú nativo «Bloquear Kubo» y atajo ⌘L.
- **Intentos fallidos:** tras 5 intentos incorrectos se impone una espera de 30 segundos antes de volver a intentarlo.
- **Recuperación:** no existe. «Olvidé mi PIN» exige borrar todos los datos para entrar; no hay contraseña maestra ni puerta trasera.
- **Alcance:** el PIN es una barrera de acceso a la interfaz, no una clave criptográfica. Como los datos se descifran al iniciar con la clave local, la protección del archivo frente a terceros depende de tu cuenta de macOS y de FileVault. Un PIN de 4 dígitos tiene solo 10 000 combinaciones; el hash con sal y muchas iteraciones encarece los intentos por fuerza bruta, pero no los vuelve inviables si alguien obtiene una copia del verificador.
- **Copias de seguridad:** Time Machine u otras copias pueden incluir `data.enc` y `.key` juntos; en ese caso la confidencialidad depende del cifrado de la copia o de FileVault. Si haces copias, cífralas.

### 2.7. Privacidad en pantalla, capturas y foto de perfil

- **Ocultar montos:** botón del ojo superior, atajo ⌘B o interruptor en Ajustes u Opciones rápidas. Todos los importes se sustituyen en el texto por asteriscos (`$******` en formato normal y `$***` en formato compacto), incluidos la barra lateral, las tarjetas, las listas, el eje de la gráfica, sus descripciones emergentes y la etiqueta accesible de la gráfica. Los importes ocultos se muestran siempre positivos (sin signo menos ni signo más) y con un mismo color, sin flechas ni colores de negativo, para no revelar si un saldo es negativo o si un movimiento es gasto o ingreso. No es un simple desenfoque visual.
- **Ojos por cuenta y grupo:** cada cuenta y cada grupo de la barra lateral tiene su propio ojo. El ojo de un grupo oculta su total y los saldos de todas sus cuentas; el ojo de una cuenta oculta solo ese saldo; al volver a pulsar el ojo del grupo se muestran de nuevo el total y todas sus cuentas. El ojo superior sigue ocultando todos los montos a la vez. La preferencia de cada ojo se guarda cifrada en Ajustes.
- **Calendario de Apple:** cada pago programado se puede vincular con el Calendario de Apple mediante EventKit y el botón «Añadir todos a Calendario» o «Sincronizar con Calendario». Al hacerlo, Kubo te pide permiso de acceso completo a Calendario y crea un evento de 30 minutos a las 9:00, con un recordatorio 30 minutos antes, titulado «Pago programado: …» y con notas de monto, cuenta, categoría y frecuencia marcadas como «Creado desde Kubo». La serie es mensual o anual; si el día es 29–31, o febrero con día 29–31, se generan ocurrencias individuales ajustadas al último día del mes. Al editar el pago, Kubo reemplaza su evento; al quitarlo del calendario o eliminarlo de Kubo, borra solo los eventos creados por Kubo. Si borras todos los datos, Kubo intenta quitar antes los eventos vinculados. Si deniegas el permiso o no hay un calendario modificable, no se crea ningún evento y se muestra el aviso correspondiente.
- **Imagen y URL del banco:** en tarjetas de crédito y cuentas de tipo banco puedes escribir la URL del banco para que Kubo descargue su icono, o subir una imagen propia. La descarga del icono es la única conexión a internet de la app: se hace directamente al sitio indicado, solo por HTTPS, al salir del campo de la URL, pulsar «Obtener icono» o guardar la cuenta. Si no hay conexión, el sitio no ofrece icono o usas una imagen propia, se muestra la imagen elegida o un monograma con las iniciales del dominio. Tanto la URL como la imagen se guardan cifradas junto con el resto de tus datos.
- **Contactos y alta de cuentas fuera de la barra lateral:** la barra lateral solo conserva las cuentas agrupadas y sus ojos de privacidad; el botón «Agregar cuenta» está únicamente en el apartado «Todas las cuentas» y en el estado vacío inicial (no en el detalle de cuentas individuales). La gestión de contactos se abre desde Opciones rápidas, el diálogo de movimientos o Ajustes → Datos → Contactos y beneficiarios.
- **Opciones rápidas:** el botón superior derecho abre un panel emergente con tema, color de acento, moneda, privacidad, acceso a contactos y a los ajustes completos, sin abrir el diálogo completo de Ajustes.
- **Ocultar al salir de Kubo** (activado por defecto): al perder el foco la ventana muestra asteriscos temporalmente y los retira al volver.
- **Bloquear al ocultar:** con PIN activo, oculta y bloquea la app al minimizarla o cambiar de aplicación.
- **Capturas y grabaciones:** la ventana se marca siempre con `NSWindow.sharingType = .readOnly`, por lo que macOS permite capturarla, grabarla y compartirla como una ventana normal. La app no impide capturas ni notifica cuándo se hacen. Si compartes pantalla con la app desbloqueada, se verá lo que esté visible; usa «Ocultar montos», oculta la app o bloquea Kubo antes de compartir.
- **Foto de perfil:** se elige con el selector local de archivos (PNG, JPEG, WebP o GIF, hasta 15 MB), se recorta y se guarda cifrada; nunca sale del equipo.
- **Portapapeles y notificaciones:** Kubo no lee el portapapeles, no envía notificaciones del sistema y no muestra contenidos en la barra de menús.

### 2.8. Aceptación legal en el primer arranque

La primera vez que se abre Kubo, o cuando cambie la versión de los documentos legales, la app muestra una pantalla bloqueante con los Términos y condiciones, el Aviso de privacidad y el EULA. El botón «Acepto los términos» registra la versión y la fecha en `data.enc`; hasta entonces no se puede interactuar con la app. El botón «No acepto y salir» cierra la aplicación. La aceptación se conserva al eliminar los datos desde Ajustes para no pedirla de nuevo mientras la versión siga vigente, y puede consultarse en Ajustes → Legal, donde también pueden releerse los tres documentos.

### 2.9. Conservación, derechos, borrado y desinstalación

- Los datos permanecen en tu Mac hasta que los borras. No se envían ni se comparten.
- **Ajustes → Eliminar todos los datos** pide confirmación, intenta quitar del Calendario de Apple los eventos vinculados creados por Kubo (si hay permiso) y elimina `data.enc` y las copias `data.corrupt-*.enc`, y guarda un estado vacío (incluidos los contactos). Conserva únicamente el registro de aceptación legal vigente. La clave `.key` permanece en la carpeta.
- **Olvidé mi PIN** aplica el mismo borrado (incluida la limpieza de eventos vinculados) desde la pantalla de bloqueo.
- Como la app no tiene servidores ni cuentas, puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición directamente en tu dispositivo: consulta o edita los datos en la app, exporta o respalda la carpeta si lo necesitas y elimínalos con «Eliminar todos los datos» o borrando `~/Library/Application Support/Kubo/`. No hay solicitudes que deban enviarse a un tercero.
- El borrado no es un borrado seguro de disco: en APFS/SSD no se garantiza la destrucción forense de bloques antiguos. Si necesitas esa garantía, elimina también `.key` y usa FileVault.
- **Desinstalar** la app arrastrándola a la papelera no borra la carpeta de datos. Para eliminarla por completo, borra `~/Library/Application Support/Kubo/`.
- En la versión de navegador, «Eliminar todos los datos» borra la clave correspondiente de `localStorage`.

### 2.10. Red, permisos y aislamiento

- **Descarga opcional del icono del banco:** la página declara la política `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'`. No hay `fetch`, `XMLHttpRequest`, WebSocket, fuentes externas, CDN ni recursos remotos; los iconos son SVG en línea y los estilos van incrustados. La única conexión a internet es la petición HTTPS directa desde el contenedor nativo al sitio del banco que tú indiques, con sesión efímera y tiempo máximo limitado, para leer su página y descargar su icono; el desarrollador no recibe ni almacena esa información y no se envían datos financieros. La página web no se muestra ni se ejecuta en ningún navegador. Si no usas esta función, Kubo no se conecta a internet.
- **WKWebView restringido:** almacén no persistente, navegación limitada al `kubo.html` incluido en la app, ventanas nuevas bloqueadas, gestos de retroceso/avance desactivados, zoom por gesto desactivado, extras de desarrollador desactivados y reproducción multimedia sujeta a acción del usuario.
- **Transporte:** `Info.plist` declara `NSAllowsArbitraryLoads = false`.
- **Puente nativo mínimo:** JavaScript solo puede enviar al contenedor los mensajes `save`, `clear`, `theme`, `log`, `quit` (este último solo para el botón «No acepto y salir»), `fetch-site-icon` (solo con una URL HTTPS válida y bajo petición del usuario) y `calendar-sync` (solo con la acción `save` o `remove`, los datos de un pago programado y los identificadores de eventos creados por Kubo, bajo petición del usuario). El contenedor cifra o borra el archivo, ajusta el color de fondo de la ventana, descarga el icono del sitio indicado con una sesión efímera, usa EventKit para crear, actualizar o eliminar los eventos del pago y escribe mensajes técnicos en `stderr`.
- **Permiso de Calendario opcional:** Kubo no usa el Llavero, la cámara, el micrófono, la ubicación, los contactos ni la fototeca, y no accede a tu calendario salvo que tú lo pidas. Al añadir, actualizar o quitar un pago programado vinculado, Kubo solicita permiso de acceso completo a Calendario mediante EventKit; el sistema muestra su propio diálogo de autorización y puedes revocarlo en Ajustes del Sistema → Privacidad y seguridad → Calendarios. Kubo usa ese permiso solo para crear, actualizar y eliminar los eventos que crea, identificados con la marca «Creado desde Kubo», y no lee ni modifica otros eventos. El único acceso a archivos es el panel de selección de la foto de perfil o de la imagen del banco.
- **Sin terceros:** no hay analítica, informes de fallos, publicidad, sincronización en la nube, conexión bancaria ni actualizador automático. Kubo no usa servicios de iconos de terceros: solo intenta leer el icono del dominio indicado.

### 2.11. Cambios al aviso

Si este aviso cambia, se actualizará la versión del documento y la app solicitará una nueva aceptación cuando los cambios sean materiales. La versión vigente indica la fecha de última actualización.

## 3. EULA — Contrato de licencia de usuario final

### 3.1. Licencia otorgada

Kubo se distribuye de forma gratuita como software de código abierto bajo la licencia MIT incluida en el repositorio del proyecto (archivo `LICENSE`). Se te concede una licencia personal, gratuita, no exclusiva y mundial para usar, copiar, modificar, fusionar, publicar, distribuir, sublicenciar y vender copias del software, siempre que el aviso de copyright y la nota de permiso de la licencia MIT se incluyan en todas las copias o partes sustanciales del software. La licencia no se vende: el software se licencia.

### 3.2. Condiciones de la licencia MIT

El aviso de copyright y la nota de permiso deben conservarse en todas las copias o partes sustanciales de Kubo. El código fuente está disponible en el repositorio público para su revisión, compilación y mejora. Si modificas o redistribuyes el código, debes conservar los avisos de licencia y no presentar la versión modificada como si fuera la app oficial.

### 3.3. Nombre, icono y propiedad intelectual

La licencia MIT cubre el código y la documentación, pero no concede derecho a usar el nombre «Kubo», su icono o su logotipo para promocionar productos derivados ni a insinuar que el proyecto original respalda tu versión. Tus datos financieros, la foto de perfil y el contenido que creas son tuyos y nunca se reclaman como propiedad de la app.

### 3.4. Componentes de Apple

Kubo usa WebKit, CryptoKit, Cocoa y otros componentes de macOS proporcionados por Apple. Su uso se rige también por los términos de Apple aplicables a tu sistema operativo. Este contrato se celebra únicamente entre tú y el desarrollador de Kubo, no con Apple.

### 3.5. Soporte y actualizaciones

La app se entrega sin obligación de soporte, mantenimiento ni actualizaciones, salvo que el distribuidor ofrezca lo contrario por escrito. Las actualizaciones pueden modificar funciones o requisitos del sistema.

### 3.6. Exclusión de garantías

En la medida permitida por la ley, el software se proporciona «tal cual», sin garantías de funcionamiento ininterrumpido, exactitud de cálculos o idoneidad para un propósito específico. No se garantiza que la app esté libre de errores. Esta cláusula no restringe los derechos que la licencia MIT te reconoce.

### 3.7. Limitación de responsabilidad

En la medida permitida por la ley, el desarrollador y los titulares del copyright no responderán por daños indirectos, incidentales, especiales o consecuentes, ni por pérdida de datos o beneficios derivados del uso o de la imposibilidad de usar la app. Nada aquí limita derechos irrenunciables del consumidor.

### 3.8. Terminación

Puedes dejar de usar Kubo en cualquier momento y eliminar la aplicación y su carpeta de datos. Si dejas de cumplir la licencia MIT, cesa el permiso para usar, copiar o distribuir el software. Las cláusulas de exclusión de garantías y limitación de responsabilidad seguirán aplicándose tras la terminación en lo que corresponda.

### 3.9. Ley aplicable y aceptación

Este EULA se interpreta conforme a las leyes del lugar donde resides habitualmente, sin perjuicio de las normas imperativas de protección al consumidor. Al aceptar los documentos en el primer arranque confirmas que leíste y aceptas el EULA junto con los Términos y condiciones y el Aviso de privacidad.

## 4. Seguridad: alcance y recomendaciones

### 4.1. Prácticas recomendadas

- Activa FileVault y protege tu cuenta de macOS con una contraseña.
- Usa un PIN de 4 a 8 dígitos con bloqueo automático y «Bloquear al ocultar» activados.
- Deja activado «Ocultar al salir de Kubo» si usas la app en lugares concurridos.
- Si compartes o grabas tu pantalla, activa «Ocultar montos» o bloquea Kubo antes de hacerlo: las capturas están permitidas y la app no las bloquea.
- Cifra tus copias de seguridad y no compartas la carpeta `Kubo` ni su archivo `.key`.
- Si vas a distribuir la app, fírmala con un certificado de desarrollador y notarízala.

### 4.2. Límites conocidos

- La clave de cifrado se guarda junto a los datos y no está ligada al PIN ni a hardware de seguridad (Secure Enclave). El cifrado protege el archivo en reposo, no frente a un acceso completo a tu sesión de macOS.
- La compilación local se firma de forma ad hoc (`Signature=adhoc`), no está notarizada y no usa App Sandbox; se apoya en el aislamiento de WKWebView, la CSP y los permisos del usuario de macOS.
- La seguridad depende también de macOS, de WebKit y de CryptoKit, que se actualizan con el sistema.
- Este documento describe el diseño; no es una certificación de seguridad.

## 5. Accesibilidad

### 5.1. Enfoque

La interfaz se construyó con HTML, CSS y JavaScript sin frameworks, usando controles nativos y atributos ARIA. El objetivo de diseño es acercarse a las pautas WCAG 2.2 nivel AA y a las buenas prácticas de accesibilidad de macOS. **Todavía no se ha realizado una auditoría formal ni una revisión completa con VoiceOver**, por lo que no se declara conformidad total.

### 5.2. Características implementadas

- **Estructura y semántica:** idioma declarado (`lang="es"`), regiones `aside` (barra lateral), `nav` (pestañas inferiores), `main` (contenido) y encabezados jerárquicos (`h1`, `h2`, `h3`). El título de la ventana indica la sección activa. Los diálogos usan `role="dialog"`, `aria-modal="true"` y `aria-labelledby`; la pantalla de aceptación legal usa `role="dialog"`, `aria-modal="true"`, `aria-describedby` y pestañas con `role="tablist"`, `role="tab"`, `aria-selected` y `role="tabpanel"`.
- **Pantalla de aceptación legal:** aparece al primer arranque y al cambiar la versión de los documentos; marca el fondo como `inert`, bloquea las acciones de la interfaz, enfoca el botón de aceptación y permite cambiar entre los tres documentos con Tab, Intro y Espacio.
- **Navegación por teclado:** todos los controles son botones, enlaces o campos nativos activables con Tab, Mayús+Tab, Intro y Espacio. Los diálogos enfocan el primer campo al abrirse y se cierran con Escape. La búsqueda superior lleva el foco al buscador de Movimientos al pulsar Intro.
- **Atajos de teclado:** ⌘L bloquea Kubo (si hay PIN activo) y ⌘B oculta o muestra los montos; ambos también están en el menú nativo.
- **Estados anunciados:** `aria-current="page"` en la pestaña inferior activa; `aria-current="true"` en la cuenta seleccionada; `aria-expanded` en los grupos de cuentas plegables, en el botón de la barra lateral y en el disparador de opciones rápidas; `aria-haspopup="dialog"` y `aria-controls` en el panel de opciones rápidas, que se cierra con Escape o al hacer clic fuera; `aria-pressed` en privacidad global, ojos por cuenta/grupo, periodos, modos y opciones de apariencia; `aria-selected` en las pestañas Resumen/Movimientos y en las pestañas legales; `role="switch"` con `aria-checked` en los interruptores; `aria-label` en botones con icono.
- **Contactos:** el apartado de gestión se abre desde las opciones rápidas, el diálogo de movimientos o Ajustes → Datos → Contactos y beneficiarios (no desde la barra lateral); permite crear, editar y eliminar contactos con confirmación, muestra un estado vacío claro y los selectores de gasto y transferencia se etiquetan como «¿En qué se fue?» y «¿A quién transfieres?».
- **Ajustes por apartados:** el diálogo de Ajustes agrupa las opciones en tarjetas con encabezados «Apariencia» y «Datos». Cada subpágina (Barra de navegación, Parte superior de las pantallas, Cantidades, Filas de transacción, Campos de transacción y Categorías) tiene un botón «Ajustes» para volver sin cerrar el diálogo; los controles segmentados y los interruptores tienen nombre accesible y estado (`aria-pressed` o `aria-checked`). Todos los diálogos (incluidos los apartados de Ajustes y los de edición de cuentas y tarjetas) se cierran con dos clics fuera; el primero avisa con un mensaje.
- **Mensajes dinámicos:** los avisos usan `role="status"` con `aria-live="polite"` y los errores de PIN `role="alert"`. Los errores de formulario se muestran como texto.
- **Foco visible:** botones y enlaces muestran un contorno de 2 px con el color de acento (blanco sobre la barra lateral). Los campos de formulario usan borde de acento y halo; el foco inicial de los diálogos es visible.
- **Movimiento reducido:** la regla `@media (prefers-reduced-motion: reduce)` reduce animaciones y transiciones a 0,01 ms. No hay animaciones automáticas ni parpadeos.
- **Color y temas:** modo claro y modo oscuro, con cuatro acentos (vino por defecto, océano, bosque y lavanda). `color-scheme` se actualiza para que los controles nativos combinen con el tema. Los estados no dependen solo del color: hay signos (`+`, `−`, `▲`, `▼`), etiquetas y texto.
- **Formularios:** etiquetas asociadas con `for`, campos numéricos con `inputmode`, PIN como `type="password"` con `inputmode="numeric"`, `pattern` y `autocomplete="off"`, y textos de ayuda.
- **Gráfica de saldo:** el SVG lleva `role="img"` y un `aria-label` descriptivo (cuenta, periodo, modo, saldo actual); cada punto tiene un `<title>` con fecha e importe. Con la privacidad activada también se enmascaran las etiquetas del eje, los tooltips y la etiqueta accesible. Los mismos datos están disponibles como texto en las tarjetas de resumen y en la lista de movimientos.
- **Privacidad y lectores de pantalla:** al ocultar montos, los importes se sustituyen por asteriscos antes de llegar al DOM, por lo que tampoco se anuncian cifras reales.

### 5.3. Limitaciones conocidas y mejoras pendientes

- Falta una auditoría formal WCAG 2.2 AA y pruebas documentadas con VoiceOver, Teclado completo y Zoom de macOS.
- Los diálogos no atrapan el foco dentro (no hay `focus trap`) ni restauran el foco al control que los abrió; el fondo no se marca como inerte para lectores de pantalla. La pantalla de aceptación legal y el diálogo de documentos legales tampoco tienen `focus trap` propio.
- Las pestañas Resumen/Movimientos no implementan navegación con flechas ni `aria-controls`/`role="tabpanel"`; funcionan con Tab, Intro y Espacio. Las pestañas legales sí usan roles de pestaña, pero no flechas.
- Los puntos de la gráfica no se recorren con teclado; sus `<title>` dependen del puntero. El texto alternativo y las tarjetas cubren la información principal.
- La barra lateral usa tipografía compacta (etiquetas de 8 a 10 px) y la ventana tiene un mínimo de 1000 × 680 px. En Ajustes → Apariencia → Tamaño de fuente se puede elegir entre Pequeño, Normal, Grande y Más grande, que escala la interfaz y los diálogos; el zoom por gesto está desactivado en WKWebView y para baja visión también puede usarse Zoom de macOS.
- No se han medido los ratios de contraste de todas las combinaciones de tema, acento y estado; algunos textos secundarios y acentos claros (como lavanda) deben revisarse antes de declarar conformidad.
- No hay soporte específico para `prefers-contrast`, modo de alto contraste ni colores forzados del sistema.
- El contenedor de la vista usa `aria-live="polite"`, lo que puede generar anuncios extensos al cambiar de sección o filtrar; conviene refinarlo.

### 5.4. Cómo verificar la accesibilidad

1. Abre la app con un directorio de datos vacío y comprueba que el aviso legal aparece, marca el fondo como inerte, permite cambiar de documento con teclado y solo deja continuar al aceptar.
2. Activa VoiceOver (⌘F5) y recorre la interfaz con VO+flechas; comprueba regiones, botones, estados y diálogos.
3. Activa «Teclado completo» en Ajustes del Sistema → Accesibilidad → Teclado y recorre toda la app con Tab; verifica que el foco siempre sea visible.
4. Prueba los atajos ⌘L y ⌘B, el cierre de diálogos con Escape y la búsqueda superior con Intro.
5. Cambia entre tema claro y oscuro, los cuatro acentos y «Reducir movimiento» en Ajustes del Sistema.
6. Activa «Ocultar montos» y comprueba que la barra lateral, las tarjetas, las listas y la gráfica muestran asteriscos. Prueba también los ojos de grupo y de cuenta: el del grupo oculta su total y todas sus cuentas, y el de cada cuenta solo ese saldo; abre además Opciones rápidas y Ajustes → Apariencia/Datos para revisar sus apartados y el tamaño de fuente.

## 6. Verificación y contacto

- **Verificación técnica:** el 24 de diciembre de 2026 la suite local de 307 pruebas automatizadas se ejecutó con éxito sobre la compilación de macOS, usando un directorio de datos temporal (sin tocar datos reales). Cubre lógica financiera, presupuestos, pagos programados (incluidas las fechas de corte y pago de tarjetas de crédito en el calendario) e imagen/URL del banco en tarjetas y cuentas bancarias (incluida la descarga simulada del icono del sitio, su prioridad frente a la imagen propia y la validación de URLs), vinculación de pagos programados con el Calendario de Apple mediante un puente EventKit simulado (plan de eventos, recurrencia, ajuste de día, guardado de identificadores, edición, eliminación, permisos denegados y limpieza previa al borrado total), cifrado y PIN, apariencia, privacidad global y por cuenta/grupo (incluido que el ojo de grupo oculta el total y todas sus cuentas, que los montos ocultos son siempre positivos y del mismo color y que los ajustes, incluidas las tarjetas, requieren dos clics fuera para cerrarse), búsqueda, el rediseño de cuentas y gráfica, botón «Agregar cuenta» solo en «Todas las cuentas» (no en cuentas individuales ni en la barra lateral), opciones rápidas superiores, gestión de contactos y su uso en gastos y transferencias, los apartados de Ajustes estilo MoneyWiz (Apariencia y Datos, subpáginas, tamaño de fuente, pestañas de navegación, cantidades y categorías personalizadas), la aceptación legal en el primer arranque y el acceso a los documentos desde Ajustes. Estas pruebas no sustituyen una auditoría de seguridad o accesibilidad. Además, `npm run lint`, la compilación con `./build.sh` y el empaquetado `npm run package:dmg` (con `SHA256SUMS.txt`) se validan en local y en GitHub Actions.
- **Verificación manual:** la captura de pantalla de la app se comprobó con `screencapture` sin variables de entorno tras retirar el bloqueo de capturas.
- **Responsable:** Kubo se ejecuta localmente en tu Mac; no hay servidor ni tratamiento de datos por terceros. Para soporte: onassiscrvz@gmail.com · Documento público: https://github.com/Crisswl/kubo/blob/main/PRIVACIDAD-Y-ACCESIBILIDAD.md · Repositorio: https://github.com/Crisswl/kubo
- **Historial:** versión 1.0 (20 de diciembre de 2026), documento inicial ampliado con Términos y condiciones, Aviso de privacidad y EULA. Versión 1.1 (21 de diciembre de 2026): EULA alineado con la licencia MIT de código abierto, datos de contacto y URL pública completados. Versión 1.2 (23 de diciembre de 2026): descarga opcional del icono del sitio web del banco y actualización de las secciones de red, permisos y terceros. Versión 1.3 (23 de diciembre de 2026): exportación opcional de pagos programados al Calendario de Apple mediante un archivo temporal, sin acceso a calendarios. Versión 1.4 (24 de diciembre de 2026): vinculación real de pagos programados con el Calendario de Apple mediante EventKit y permiso opcional de acceso a Calendario; actualización de las secciones de permisos, borrado y aislamiento. La aceptación legal se solicita de nuevo.
