# Política de Privacidad de Kubo

**Aplicación:** Kubo 1.0.0 para macOS 13 o posterior
**Documento:** versión 1.1 · **Última actualización:** 21 de diciembre de 2026
**Responsable:** Crisswl · **Contacto:** onassiscrvz@gmail.com

## 1. Resumen

Kubo es una aplicación **gratuita y de código abierto** de finanzas personales que funciona **de forma local y sin conexión**. La app **no recopila, recibe, transmite, comparte ni vende datos personales**. No incluye telemetría, analítica, informes de fallos, publicidad, cookies, sincronización en la nube, conexión bancaria ni actualizador automático.

Toda la información que registras permanece en tu Mac y bajo tu control. Esta política explica qué guarda la app en tu dispositivo, con qué finalidad y cómo puedes eliminarla.

## 2. Qué datos guarda la app en tu dispositivo

Kubo guarda únicamente en tu equipo la información que tú introduces o generas al usarla:

- **Cuentas:** nombre, tipo (efectivo, banco, crédito, ahorro o inversión), saldo inicial, color y, en tarjetas de crédito, límite de crédito.
- **Movimientos:** tipo (ingreso, gasto o transferencia), importe, cuenta de origen y destino, categoría, contacto asociado, fecha y nota.
- **Presupuestos:** categoría y límite mensual.
- **Pagos programados:** nombre, importe, frecuencia (mensual o anual), día, mes, cuenta y categoría.
- **Contactos y beneficiarios:** nombre y detalle opcional que agregas manualmente dentro de la app. Kubo **no** accede a la app Contactos de macOS ni importa su información.
- **Ajustes y preferencias:** moneda, tema, color de acento, tamaño de fuente, pestañas visibles, aspecto de la interfaz, formato de cantidades, filas y campos de transacción, categorías personalizadas, preferencias de privacidad en pantalla, opciones de seguridad (verificador del PIN, tiempo de bloqueo automático, bloqueo al ocultar) y registro de aceptación legal (versión y fecha).
- **Foto de perfil opcional:** la imagen que elijas se recorta a 256 × 256 px, se convierte a JPEG y se guarda cifrada dentro del archivo de datos. No se usa la cámara ni la fototeca.
- **Datos de ejemplo:** en el primer arranque sin datos, la app crea cuentas, movimientos, presupuestos, pagos y contactos ficticios para que puedas probarla. Puedes editarlos o eliminarlos.

La app **no solicita ni almacena** tu nombre real, correo electrónico, teléfono, ubicación, datos de salud, credenciales bancarias ni identificadores publicitarios. Tampoco se conecta a bancos ni a la nube.

## 3. Finalidades

Los datos locales se usan exclusivamente para mostrar tus finanzas, calcular saldos y reportes, aplicar presupuestos y pagos programados, recordar tus preferencias y opciones de seguridad y acreditar que aceptaste los documentos legales. No se usan para publicidad, perfilado, analítica ni fines distintos.

## 4. Red, permisos y terceros

- **Sin red:** la app bloquea toda conexión mediante su política de seguridad (CSP `default-src 'none'`, `connect-src 'none'`, sin `fetch`, `XMLHttpRequest`, WebSocket, CDN ni fuentes remotas). `Info.plist` declara `NSAllowsArbitraryLoads = false`.
- **WebView aislada:** `WKWebView` con almacén no persistente, navegación limitada al HTML embebido, bloqueo de ventanas nuevas y sin extras de desarrollador.
- **Sin permisos del sistema:** Kubo no usa el Llavero, la cámara, el micrófono, la ubicación, los contactos, el calendario ni la fototeca. El único acceso a archivos es el panel de selección de la foto de perfil.
- **Sin terceros:** no hay analítica, informes de fallos, publicidad, sincronización en la nube, conexión bancaria ni actualizador automático.
- **Nota sobre el README del repositorio:** las insignias (badges) del `README.md` son imágenes alojadas en `img.shields.io` que GitHub carga al mostrar la página del repositorio. No forman parte de la app y la app no las solicita.

## 5. Seguridad

En macOS los datos se cifran en disco con **AES-256-GCM** y una clave local aleatoria guardada en la misma carpeta privada de Kubo (`~/Library/Application Support/Kubo/`). El PIN, si lo activas, se guarda como hash con sal mediante PBKDF2-HMAC-SHA-256 (210 000 iteraciones) y nunca en texto plano. Puedes ocultar montos, bloquear la app al ocultarla o al perder el foco y protegerla con PIN. La seguridad depende también de la contraseña de tu Mac, de FileVault y de tus copias de seguridad. Las capturas de pantalla están permitidas: si compartes tu pantalla, activa «Ocultar montos» o bloquea Kubo.

Más detalle en [PRIVACIDAD-Y-ACCESIBILIDAD.md](PRIVACIDAD-Y-ACCESIBILIDAD.md) y [SECURITY.md](SECURITY.md).

## 6. Conservación, derechos y eliminación

Los datos se conservan en tu Mac hasta que los elimines. Como no hay servidores ni cuentas, no existe tratamiento remoto por parte del desarrollador ni solicitudes de acceso que deban enviarse a un tercero. Puedes:

- Corregir o eliminar elementos concretos dentro de la app.
- Usar **Ajustes → Datos → Eliminar todos los datos**, que borra `data.enc` y las copias corruptas y guarda un estado vacío (conservando solo la aceptación legal vigente).
- Borrar manualmente la carpeta `~/Library/Application Support/Kubo/` cuando la app esté cerrada.

Si olvidas tu PIN, deberás eliminar los datos para volver a entrar. Las copias de seguridad son responsabilidad tuya.

## 7. Menores

Kubo no está dirigida específicamente a menores y no recopila datos personales de ningún usuario, incluidos menores.

## 8. Cambios a esta política

Si esta política cambia, se actualizará la versión del documento y de la fecha de última actualización. La app solicitará una nueva aceptación cuando los cambios sean materiales. La versión integrada en la app coincide con este documento.

## 9. Contacto

Para dudas sobre privacidad o para reportar problemas de seguridad de forma privada: **onassiscrvz@gmail.com**. No publiques vulnerabilidades en issues públicos; sigue [SECURITY.md](SECURITY.md).
