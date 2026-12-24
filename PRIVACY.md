# Política de Privacidad de Kubo

**Aplicación:** Kubo 1.0.0 para macOS 13 o posterior
**Documento:** versión 1.4 · **Última actualización:** 24 de diciembre de 2026
**Responsable:** Crisswl · **Contacto:** onassiscrvz@gmail.com

## 1. Resumen

Kubo es una aplicación **gratuita y de código abierto** de finanzas personales que funciona **de forma local**. La app **no recopila, recibe, transmite, comparte ni vende datos personales**. No incluye telemetría, analítica, informes de fallos, publicidad, cookies, sincronización en la nube, conexión bancaria ni actualizador automático. La **única conexión a internet es opcional**: la descarga del icono del sitio web de un banco cuando tú indicas su URL y lo solicitas al salir del campo, pulsar «Obtener icono» o guardar la cuenta.

Toda la información que registras permanece en tu Mac y bajo tu control. Esta política explica qué guarda la app en tu dispositivo, con qué finalidad y cómo puedes eliminarla.

## 2. Qué datos guarda la app en tu dispositivo

Kubo guarda únicamente en tu equipo la información que tú introduces o generas al usarla:

- **Cuentas:** nombre, tipo (efectivo, banco, crédito, ahorro o inversión), saldo inicial, color y, en tarjetas de crédito, límite de crédito y fechas de corte y pago. En cuentas de banco y tarjetas de crédito puede guardarse la URL del banco, el icono obtenido de ese sitio o una imagen propia (recortada a un cuadrado de hasta 256 px y guardada cifrada).
- **Movimientos:** tipo (ingreso, gasto o transferencia), importe, cuenta de origen y destino, categoría, contacto asociado, fecha y nota.
- **Presupuestos:** categoría y límite mensual.
- **Pagos programados:** nombre, importe, frecuencia (mensual o anual), día, mes, cuenta y categoría. Si decides vincular un pago con el Calendario de Apple, Kubo guarda los identificadores de los eventos que crea y escribe en ellos el nombre, importe, cuenta, categoría y frecuencia del pago junto con la marca «Creado desde Kubo»; para ello necesitas conceder permiso de acceso a Calendario. Kubo solo crea, actualiza y elimina eventos suyos, y no accede a tus calendarios si no usas esta función.
- **Contactos y beneficiarios:** nombre y detalle opcional que agregas manualmente dentro de la app. Kubo **no** accede a la app Contactos de macOS ni importa su información.
- **Ajustes y preferencias:** moneda, tema, color de acento, tamaño de fuente, pestañas visibles, aspecto de la interfaz, formato de cantidades, filas y campos de transacción, categorías personalizadas, preferencias de privacidad en pantalla, opciones de seguridad (verificador del PIN, tiempo de bloqueo automático, bloqueo al ocultar) y registro de aceptación legal (versión y fecha).
- **Foto de perfil opcional:** la imagen que elijas se recorta a 256 × 256 px, se convierte a JPEG y se guarda cifrada dentro del archivo de datos. No se usa la cámara ni la fototeca.
- **Imagen o icono del banco opcional:** puedes subir una imagen propia (se recorta a cuadrado y se guarda cifrada) o escribir la URL del banco. El icono descargado de ese sitio se guarda cifrado como parte de la cuenta; la URL se conserva como referencia.
- **Datos de ejemplo:** en el primer arranque sin datos, la app crea cuentas, movimientos, presupuestos, pagos y contactos ficticios para que puedas probarla. Puedes editarlos o eliminarlos.

La app **no solicita ni almacena** tu nombre real, correo electrónico, teléfono, ubicación, datos de salud, credenciales bancarias ni identificadores publicitarios. Tampoco se conecta a bancos ni a la nube; solo descarga el icono del sitio que tú indiques si usas esa función opcional.

## 3. Finalidades

Los datos locales se usan exclusivamente para mostrar tus finanzas, calcular saldos y reportes, aplicar presupuestos y pagos programados, recordar tus preferencias y opciones de seguridad y acreditar que aceptaste los documentos legales. No se usan para publicidad, perfilado, analítica ni fines distintos.

## 4. Red, permisos y terceros

- **Descarga opcional del icono del banco:** la página de Kubo no tiene acceso a la red (`default-src 'none'`, `connect-src 'none'`, sin `fetch`, `XMLHttpRequest`, WebSocket, CDN ni fuentes remotas) y `Info.plist` declara `NSAllowsArbitraryLoads = false`. La única conexión es una petición HTTPS directa desde el contenedor nativo al sitio del banco que tú indiques, mediante una sesión efímera (sin cookies ni caché persistente, tiempo máximo limitado), para leer su página y descargar su icono. Esa petición revela al sitio tu dirección IP y datos técnicos estándar (como el agente de usuario), igual que al visitar la web; el desarrollador no recibe ni almacena esa información y no se envían datos financieros. La página web no se muestra ni se ejecuta en ningún navegador. Si no usas esta función, Kubo no se conecta a internet.
- **WebView aislada:** `WKWebView` con almacén no persistente, navegación limitada al HTML embebido, bloqueo de ventanas nuevas y sin extras de desarrollador.
- **Permiso de Calendario opcional:** Kubo no usa el Llavero, la cámara, el micrófono, la ubicación, los contactos ni la fototeca, y no accede a tu calendario salvo que tú lo pidas. Al añadir, actualizar o quitar un pago programado vinculado, Kubo solicita permiso de acceso completo a Calendario mediante EventKit; el sistema muestra su propio diálogo de autorización y puedes revocarlo en Ajustes del Sistema → Privacidad y seguridad → Calendarios. Kubo usa ese permiso solo para crear, actualizar y eliminar los eventos que crea, identificados con la marca «Creado desde Kubo», y no lee ni modifica otros eventos. El único acceso a archivos es el panel de selección de la foto de perfil o de la imagen del banco.
- **Sin terceros:** no hay analítica, informes de fallos, publicidad, sincronización en la nube, conexión bancaria ni actualizador automático. Kubo no usa servicios de iconos de terceros: solo intenta leer el icono del dominio indicado.
- **Nota sobre el README del repositorio:** las insignias (badges) del `README.md` son imágenes alojadas en `img.shields.io` que GitHub carga al mostrar la página del repositorio. No forman parte de la app y la app no las solicita.

## 5. Seguridad

En macOS los datos se cifran en disco con **AES-256-GCM** y una clave local aleatoria guardada en la misma carpeta privada de Kubo (`~/Library/Application Support/Kubo/`). El PIN, si lo activas, se guarda como hash con sal mediante PBKDF2-HMAC-SHA-256 (210 000 iteraciones) y nunca en texto plano. Puedes ocultar montos, bloquear la app al ocultarla o al perder el foco y protegerla con PIN. La seguridad depende también de la contraseña de tu Mac, de FileVault y de tus copias de seguridad. Las capturas de pantalla están permitidas: si compartes tu pantalla, activa «Ocultar montos» o bloquea Kubo.

Más detalle en [PRIVACIDAD-Y-ACCESIBILIDAD.md](PRIVACIDAD-Y-ACCESIBILIDAD.md) y [SECURITY.md](SECURITY.md).

## 6. Conservación, derechos y eliminación

Los datos se conservan en tu Mac hasta que los elimines. Como no hay servidores ni cuentas, no existe tratamiento remoto por parte del desarrollador ni solicitudes de acceso que deban enviarse a un tercero. Puedes:

- Corregir o eliminar elementos concretos dentro de la app.
- Usar **Ajustes → Datos → Eliminar todos los datos**, que intenta quitar antes del Calendario de Apple los eventos vinculados creados por Kubo (si hay permiso), borra `data.enc` y las copias corruptas y guarda un estado vacío (conservando solo la aceptación legal vigente). Si el permiso de Calendario está revocado o no hay acceso, algún evento creado por Kubo podría permanecer en tu calendario y puedes borrarlo manualmente.
- Borrar manualmente la carpeta `~/Library/Application Support/Kubo/` cuando la app esté cerrada.

Si olvidas tu PIN, deberás eliminar los datos para volver a entrar. Las copias de seguridad son responsabilidad tuya.

## 7. Menores

Kubo no está dirigida específicamente a menores y no recopila datos personales de ningún usuario, incluidos menores.

## 8. Cambios a esta política

Si esta política cambia, se actualizará la versión del documento y de la fecha de última actualización. La app solicitará una nueva aceptación cuando los cambios sean materiales. La versión integrada en la app coincide con este documento.

## 9. Contacto

Para dudas sobre privacidad o para reportar problemas de seguridad de forma privada: **onassiscrvz@gmail.com**. No publiques vulnerabilidades en issues públicos; sigue [SECURITY.md](SECURITY.md).
