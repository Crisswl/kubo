# Changelog

Todos los cambios notables de Kubo se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el versionado sigue [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Añadido

- Fechas de corte y pago opcionales en tarjetas de crédito (día 1–31), con validación y ajuste al último día del mes cuando la fecha no existe.
- Las fechas de corte y pago de cada tarjeta se repiten cada mes en el calendario de Pagos programados (ámbar para corte, azul para pago de tarjeta), con acceso directo para editar la tarjeta y resumen de próximas fechas en el detalle de la cuenta.
- Imagen o icono del banco en tarjetas de crédito y cuentas de tipo banco (débito): permite subir una imagen propia (JPG, PNG, WebP o GIF) o indicar la URL del banco para descargar el icono de su sitio web (con respaldo de monograma de iniciales si no hay conexión o el sitio no ofrece icono). La descarga es opcional, directa al dominio indicado por HTTPS y con sesión efímera; es la única conexión a internet de la app. Se muestra en el detalle de la cuenta y en la barra lateral.
- La personalización del banco (URL, icono o imagen) aparece al final del formulario de la cuenta, después del límite y las fechas de la tarjeta.
- Pruebas funcionales para captura, edición, sanitización, validación y visualización en calendario de las fechas de tarjeta, para imagen/URL del banco, descarga simulada del icono del sitio y prioridad de la imagen propia, para montos ocultos siempre positivos y del mismo color, para el cierre de los ajustes con dos clics fuera, incluida la edición de tarjetas, y para la vinculación de pagos programados con el Calendario de Apple mediante un puente EventKit simulado (plan de eventos, repetición, ajuste de día, guardado de identificadores, edición, eliminación, permisos denegados y limpieza previa al borrado total) (307 en total).
- Los pagos programados se vinculan de verdad con el Calendario de Apple mediante EventKit: cada pago tiene un botón para crearlo (recurrente mensual o anual a las 9:00, con recordatorio 30 minutos antes; los días 29–31 y febrero 29–31 se ajustan al último día del mes), un estado activo para actualizarlo, otro botón para quitarlo del calendario y un botón de edición del pago. El calendario ofrece «Añadir todos a Calendario» o «Sincronizar con Calendario». Kubo pide permiso de acceso a Calendario solo al vincular (macOS 14+ acceso completo; macOS 13 acceso a eventos), crea, actualiza y elimina únicamente sus propios eventos con la marca «Creado desde Kubo», y los limpia al eliminar un pago o borrar todos los datos. Si el permiso se deniega o no hay un calendario modificable se muestra un aviso claro sin crear eventos.
- Documentos legales actualizados a la versión 1.4 (24 de diciembre de 2026) para reflejar la vinculación real con el Calendario de Apple mediante EventKit y el permiso opcional de Calendario, además de la descarga opcional del icono del banco; la app solicita una nueva aceptación.

### Cambiado

- El botón «Agregar cuenta» aparece solo en el apartado «Todas las cuentas» y en el estado vacío inicial; el detalle de cada cuenta individual conserva únicamente las acciones de editar y eliminar.
- Todos los diálogos y apartados de ajustes (incluidos los de cuenta y tarjeta) se cierran con dos clics fuera (el primero muestra un aviso) para evitar salir por accidente.

### Corregido

- Al ocultar montos, los valores negativos ya no muestran el signo menos ni colores rojos o verdes: todos los importes ocultos se ven siempre positivos y con un mismo color, incluidos saldos, movimientos, tarjetas de resumen, presupuestos, variaciones, gráfica y barra lateral. Los ojos por cuenta y por grupo también ocultan el signo y el color de los saldos negativos.

## [1.0.0] - 2026-12-21

Primera versión pública de Kubo.

### Añadido

- Aplicación nativa de macOS (Swift + WKWebView) para finanzas personales, con funcionamiento 100 % offline.
- Gestión de cuentas agrupadas por tipo (efectivo, banco, crédito, ahorro e inversión), con saldo inicial, colores y límite de crédito.
- Movimientos de gasto, ingreso y transferencia, con búsqueda, filtros por cuenta, alcance mensual o historial y agrupación por mes o día.
- Panel de cuentas con gráfica de evolución, tarjetas de resumen, pestañas Resumen/Movimientos y selector de periodo.
- Presupuestos mensuales por categoría, pagos programados (mensuales y anuales) e informes por categoría.
- Contactos/beneficiarios gestionables y asociados a gastos y transferencias (sin acceso a la app Contactos de macOS).
- Ajustes agrupados estilo MoneyWiz en «Apariencia» y «Datos»: tema, tamaño de fuente, color de acento, pestañas visibles, cabecera de cuenta, cantidades, filas y campos de transacción, categorías personalizadas, monedas, contactos, almacenamiento y borrado.
- Privacidad en pantalla: ocultar todos los montos, ojos por grupo (ocultan el total y todas sus cuentas), ojos por cuenta individual y opciones rápidas superiores.
- Seguridad: cifrado en reposo AES-256-GCM con CryptoKit, clave local aleatoria con permisos `0600`, PIN opcional con PBKDF2-HMAC-SHA-256 y sal, bloqueo automático, bloqueo al ocultar, ocultamiento temporal al perder el foco y borrado seguro de la sesión.
- Aceptación legal en el primer arranque con Términos y condiciones, Aviso de privacidad y EULA, y consulta posterior desde Ajustes.
- Icono de app generado automáticamente (`makeicon.swift` → `AppIcon.icns`), script `build.sh` y firma ad hoc para uso local.
- Suite funcional local de 230 pruebas automatizadas ejecutada dentro de WKWebView con un directorio de datos temporal.
- Documentación de comunidad: `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1) y `SECURITY.md`.
- Documentos legales del repositorio: `LICENSE` (MIT), `PRIVACY.md`, `TERMS.md` y `THIRD_PARTY_NOTICES.md`.
- Plantillas de GitHub en `.github/`: reporte de bug, propuesta de funcionalidad, configuración de issues y plantilla de Pull Request.
- Flujos de GitHub Actions: `ci.yml` (lint, compilación, firma, 230 pruebas y empaquetado DMG en cada push/PR) y `release.yml` (publicación de DMG y `SHA256SUMS.txt` al crear un tag `v*`).
- Scripts `scripts/lint.sh`, `scripts/run-tests.sh`, `scripts/make-dmg.sh` y `scripts/install.sh` (instalación desde la terminal con verificación SHA-256), además de `package.json` solo con metadatos y scripts de conveniencia (sin dependencias npm).
- `CHANGELOG.md`, `.gitignore` ampliado (artefactos, entorno, logs, certificados y llaves privadas) y carpeta `docs/screenshots/` con 7 capturas reales de Kubo en WebP (cuentas, movimientos, presupuestos, pagos programados, reportes y ajustes).

### Cambiado

- El EULA integrado en la app se alinea con la licencia MIT de código abierto y los documentos legales pasan a la versión 1.1 (21 de diciembre de 2026), con datos de contacto y URL pública completados.
- La barra lateral conserva solo las cuentas agrupadas y sus ojos de privacidad; «Agregar cuenta» vive en el panel de la cuenta y en su estado vacío.
- Los contactos se abren desde Opciones rápidas, el diálogo de movimientos o Ajustes → Datos.

### Documentación

- `PRIVACIDAD-Y-ACCESIBILIDAD.md` y `privacidad-y-accesibilidad.html` actualizados a la versión 1.1: términos, privacidad, EULA alineado con MIT y declaración de accesibilidad.

[1.0.0]: https://github.com/Crisswl/kubo/releases/tag/v1.0.0
