# Kubo

> Finanzas personales locales, offline y cifradas para macOS.

[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-green.svg)](LICENSE)
[![Versión](https://img.shields.io/badge/versi%C3%B3n-1.0.0-blue.svg)](CHANGELOG.md)
[![Plataforma](https://img.shields.io/badge/macOS-13%2B-black.svg?logo=apple)](#requisitos-del-sistema)
[![Stack](https://img.shields.io/badge/Swift-WKWebView-orange.svg?logo=swift)](#tecnolog%C3%ADa)

Kubo es una aplicación **gratuita y de código abierto** para llevar tus finanzas personales en tu Mac sin cuentas, sin nube y sin conexión a internet salvo la descarga opcional del icono del banco que tú indiques. Tus datos se guardan cifrados en tu equipo con AES-256-GCM y puedes proteger la app con un PIN.

> **Nota sobre la tecnología:** Kubo **no está hecha en React, Electron ni Tauri**. Es una app nativa de macOS escrita en **Swift** con un contenedor `WKWebView` y la interfaz en HTML, CSS y JavaScript estándar (sin dependencias npm ni paso de transpilación). Por eso la distribución actual es solo para **macOS**; Windows no está soportado.

---

## Capturas

### Cuentas y resumen
![Panel de cuentas de Kubo con gráfica de evolución y tarjetas de resumen](docs/screenshots/cuentas.webp)

### Movimientos
![Lista de movimientos de Kubo agrupada por mes](docs/screenshots/movimientos.webp)

### Presupuestos
![Presupuestos mensuales por categoría con barras de progreso](docs/screenshots/presupuestos.webp)

### Pagos programados
![Calendario de pagos programados con vencimientos pendientes y pagados](docs/screenshots/pagos-programados.webp)

### Reportes
![Reportes de gastos por categoría con dona y flujo de efectivo](docs/screenshots/reportes.webp)

### Ajustes · Apariencia
![Ajustes de Kubo: tema, tamaño de fuente, color de acento y filas de configuración](docs/screenshots/ajustes-apariencia.webp)

### Ajustes · Datos, perfil y privacidad
![Ajustes de Kubo: monedas, almacenamiento, perfil y privacidad](docs/screenshots/ajustes-datos.webp)

> Las capturas usan los datos de ejemplo que crea la app y se muestran en formato WebP optimizado (1800 px de ancho).

---

## Características principales

- **Local y offline por defecto:** sin registro, sin telemetría, sin analítica, sin publicidad y sin conexión bancaria. La app no usa la red salvo la descarga opcional del icono del sitio del banco que tú solicites (petición HTTPS directa con sesión efímera).
- **Cifrado en reposo:** los datos se guardan en `data.enc` con AES-256-GCM (CryptoKit); la clave local se crea con `SecRandomCopyBytes` y permisos `0600`.
- **PIN y bloqueo:** PIN opcional de 4 a 8 dígitos con sal y PBKDF2-HMAC-SHA-256 (210 000 iteraciones), bloqueo automático, bloqueo al ocultar y ocultamiento al perder el foco.
- **Cuentas y grupos:** efectivo, banco, crédito, ahorro e inversión; saldos iniciales, colores, límite de crédito, fechas de corte y pago, saldo neto consolidado e imagen o icono de banco en tarjetas y cuentas bancarias. Puedes subir una imagen propia o indicar la URL del banco para descargar el icono de su web (con monograma de iniciales como respaldo si no hay conexión o el sitio no ofrece icono); la personalización aparece al final del formulario de la cuenta.
- **Movimientos:** gastos, ingresos y transferencias con categorías, contactos/beneficiarios, notas, fechas, búsqueda, filtros y agrupación por mes o por día.
- **Gráfica y panel:** evolución del saldo, tarjetas de resumen, selector de periodo y pestañas Resumen/Movimientos.
- **Presupuestos, pagos programados e informes:** límites mensuales por categoría, suscripciones y pagos mensuales/anuales, y reportes por categoría. Cada pago programado se puede vincular con el Calendario de Apple mediante EventKit: al pulsar su botón de calendario (o «Añadir todos a Calendario») Kubo pide permiso de acceso a Calendario y crea un evento a las 9:00 con recordatorio 30 minutos antes, recurrente mensual o anual, con fechas ajustadas al último día del mes cuando corresponde, notas del pago y la marca «Creado desde Kubo». Al editar el pago o volver a pulsar el botón, el evento se actualiza; al quitarlo del calendario, eliminarlo o borrar todos los datos, Kubo quita solo los eventos que creó.
- **Privacidad en pantalla:** ocultar todos los montos, ojo por grupo (oculta el total del grupo y todas sus cuentas) y ojo por cuenta. Todos los importes ocultos se muestran siempre positivos (sin signo menos) y con un mismo color, sin revelar si un saldo es negativo o si un movimiento es gasto o ingreso.
- **Ajustes estilo MoneyWiz:** tema claro/oscuro, tamaño de fuente, color de acento, barra de navegación configurable, parte superior, cantidades, filas y campos de transacción, categorías personalizadas, monedas, contactos, almacenamiento y borrado de datos. Los diálogos de ajustes (incluida la edición de cuentas y tarjetas) requieren dos clics fuera para cerrarse y evitar salidas accidentales.
- **Aceptación legal en el primer arranque:** Términos y condiciones, Aviso de privacidad y EULA, consultables después desde Ajustes.
- **Accesibilidad:** foco visible, etiquetas `aria-*`, navegación con teclado, soporte para `prefers-reduced-motion` y contraste en tema claro/oscuro.

---

## Requisitos del sistema

### Para usar la app

- macOS 13 Ventura o posterior (Apple Silicon o Intel).
- No requiere conexión a internet; solo se conecta al sitio del banco si decides descargar su icono.
- Espacio libre mínimo: ~15 MB.

### Para desarrollar o compilar

- macOS 13 o posterior.
- Xcode Command Line Tools (`xcode-select --install`): incluye `swiftc`, `sips`, `iconutil` y `codesign`.
- Node.js 18 o posterior (solo para `node --check` y los scripts de validación; la app no usa npm).
- No hay dependencias npm ni es necesario ejecutar `npm install`.

---

## Instalación para usuarios finales

1. Descarga el archivo `Kubo-1.0.0.dmg` desde la página de [Releases](https://github.com/Crisswl/kubo/releases).
2. **Verifica el hash SHA-256** antes de abrir el instalador. En la misma Release se publica `SHA256SUMS.txt`:

   ```bash
   shasum -a 256 ~/Downloads/Kubo-1.0.0.dmg
   ```

   El resultado debe coincidir con el de `SHA256SUMS.txt`. Si no coincide, no instales el archivo.
3. Abre el `.dmg` y arrastra **Kubo** a la carpeta **Aplicaciones**.
4. Expulsa la imagen montada.
5. Abre Kubo desde Aplicaciones y acepta los Términos y condiciones, el Aviso de privacidad y el EULA en el primer arranque.

### Advertencias de Gatekeeper (macOS)

Mientras la app se distribuya sin certificado de desarrollador de pago ni notarización de Apple, macOS puede mostrar un aviso como *«Kubo no se puede abrir porque proviene de un desarrollador no identificado»*.

Para abrirla:

1. Haz **clic derecho** (o Control + clic) sobre **Kubo** en Aplicaciones y elige **Abrir**; confirma con **Abrir** de nuevo.
2. Si el aviso persiste, ve a **Ajustes del Sistema → Privacidad y seguridad** y pulsa **Abrir de todos modos**.
3. Alternativa por terminal, solo si confías en el archivo y su hash está verificado:

   ```bash
   xattr -dr com.apple.quarantine /Applications/Kubo.app
   open /Applications/Kubo.app
   ```

### Instalación desde la terminal (macOS)

Si prefieres no descargar el DMG a mano, el repositorio incluye `scripts/install.sh`, que descarga la última Release oficial, **verifica el SHA-256** contra `SHA256SUMS.txt`, copia `Kubo.app` a `/Applications` (o `~/Applications` si no hay permisos), elimina la cuarentena de Gatekeeper y comprueba la firma. Requiere que Kubo esté cerrado.

Opción recomendada (descargar el script, revisarlo y ejecutarlo):

```bash
curl -fsSL -o /tmp/kubo-install.sh https://raw.githubusercontent.com/Crisswl/kubo/main/scripts/install.sh
less /tmp/kubo-install.sh
bash /tmp/kubo-install.sh
```

Opción rápida (última versión directamente):

```bash
curl -fsSL https://raw.githubusercontent.com/Crisswl/kubo/main/scripts/install.sh | bash
```

Opciones disponibles:

```bash
bash /tmp/kubo-install.sh 1.0.0                 # instalar una versión concreta
bash /tmp/kubo-install.sh --version 1.0.0       # equivalente
bash /tmp/kubo-install.sh --dir ~/Applications   # otra carpeta de destino
bash /tmp/kubo-install.sh --help
```

También puedes hacerlo todo a mano con `curl` y `hdiutil`:

```bash
VER=1.0.0
curl -fL -o /tmp/Kubo-$VER.dmg https://github.com/Crisswl/kubo/releases/download/v$VER/Kubo-$VER.dmg
curl -fL -o /tmp/SHA256SUMS.txt https://github.com/Crisswl/kubo/releases/download/v$VER/SHA256SUMS.txt
(cd /tmp && shasum -a 256 -c SHA256SUMS.txt)
hdiutil attach /tmp/Kubo-$VER.dmg
cp -R "/Volumes/Kubo $VER/Kubo.app" /Applications/
hdiutil detach "/Volumes/Kubo $VER"
xattr -dr com.apple.quarantine /Applications/Kubo.app
open /Applications/Kubo.app
```

> Todavía no hay una fórmula de Homebrew; si se añade en el futuro, se documentará aquí.

### Nota sobre Windows y SmartScreen

Kubo **no tiene versión para Windows**: es una app nativa de macOS. Si en el futuro se publicara una build para Windows, la guía de instalación deberá indicar que, sin certificado de firma de código, Windows SmartScreen mostrará *«Windows protegió tu PC»* y que el usuario deberá pulsar **Más información → Ejecutar de todos modos** tras verificar el hash SHA-256 del instalador.

### Hash SHA-256 en las Releases

Cada Release debe incluir un archivo `SHA256SUMS.txt` generado durante el empaquetado:

```bash
shasum -a 256 Kubo-1.0.0.dmg > SHA256SUMS.txt
```

En macOS también puedes verificar el hash de la app instalada con `shasum -a 256` sobre el `.dmg` descargado. No publiques binarios sin su hash ni reemplaces un archivo ya publicado: sube una nueva versión.

---

## Ejecución local y compilación

```bash
git clone https://github.com/Crisswl/kubo.git
cd kubo
./build.sh            # genera app.js, kubo.html, build/Kubo.app y firma en modo ad hoc
open build/Kubo.app
```

`build.sh` concatena las partes de `parts/`, valida la sintaxis de `app.js` con `node --check`, compila `main.swift` con `swiftc`, genera el icono `AppIcon.icns` a partir de `makeicon.swift` y firma la app en modo ad hoc.

Scripts de conveniencia (no requieren `npm install`):

```bash
npm run lint          # valida Info.plist, package.json y la sintaxis de JS y pruebas
npm run build         # equivale a ./build.sh
npm test              # ejecuta la suite funcional de 307 pruebas en un directorio temporal
npm run package:dmg   # compila y genera dist/Kubo-1.0.0.dmg + dist/SHA256SUMS.txt
```

### Pruebas

La suite se ejecuta dentro de la propia app (WKWebView) con un directorio de datos temporal y no toca datos reales:

```bash
TMP=$(mktemp -d)
KUBO_DATA_DIR="$TMP" KUBO_TEST_JS="$PWD/tests/logic.js" KUBO_TEST_QUIT=1 \
  ./build/Kubo.app/Contents/MacOS/Kubo 2>&1 | grep -E "TEST_RESULT|TEST_ERROR"
```

El resultado esperado es `total=307, passed=307, failed=[]`. `npm test` hace lo mismo y devuelve un código de salida distinto de cero si falla alguna prueba.

### Datos de la app

Kubo guarda sus datos en `~/Library/Application Support/Kubo/` (`data.enc` y `.key`). Para pruebas o desarrollo puedes sobrescribir la carpeta con `KUBO_DATA_DIR=/ruta/temporal`. **No compartas esa carpeta ni el archivo `.key`.**

---

## Tecnología y estructura del proyecto

| Ruta | Contenido |
|---|---|
| `main.swift` | Contenedor nativo: ventana, `WKWebView`, cifrado AES-256-GCM, puente JS↔Swift, menús y arnés de pruebas. |
| `parts/00-head.html` | HTML y CSS de la interfaz, iconos SVG en línea y CSP. |
| `parts/10-core.js` | Estado, almacenamiento, sanitización, formatos y cálculos. |
| `parts/15-ui.js` | Apariencia, armazón, barra lateral, opciones rápidas y diálogos base. |
| `parts/20-accounts-movements.js` | Cuentas, movimientos, contactos y gráfica. |
| `parts/25-budgets.js`, `30-recurring.js`, `35-reports.js` | Presupuestos, pagos programados e informes. |
| `parts/40-settings-lock.js`, `45-legal.js`, `50-boot.js` | Ajustes, PIN/bloqueo, documentos legales y arranque. |
| `tests/logic.js` | Suite funcional de 307 pruebas. |
| `build.sh` | Compilación y firma ad hoc. |
| `scripts/make-dmg.sh` | Empaquetado `.dmg` y generación de `SHA256SUMS.txt`. |
| `scripts/install.sh` | Instalador para terminal: descarga la Release, verifica el SHA-256 e instala `Kubo.app`. |
| `scripts/lint.sh`, `scripts/run-tests.sh` | Validación y pruebas para uso local y CI. |
| `Info.plist` | Identificador `com.crvz.kubo`, versión, requisitos, ATS restrictivo y descripción de uso de Calendario. |
| `makeicon.swift` | Generación del icono de la app (`AppIcon.icns`). |

`app.js`, `kubo.html`, `build/` y `dist/` se generan al compilar y están excluidos en `.gitignore`.

---

## Privacidad y seguridad

- **Privacidad:** Kubo funciona de forma local (solo descarga el icono del banco que tú indiques) y **no recopila, transmite ni vende datos personales**. Consulta [PRIVACY.md](PRIVACY.md) y el apartado de privacidad de [PRIVACIDAD-Y-ACCESIBILIDAD.md](PRIVACIDAD-Y-ACCESIBILIDAD.md).
- **Seguridad:** para reportar vulnerabilidades de forma privada, sigue [SECURITY.md](SECURITY.md). No abras issues públicos con detalles explotables.
- **Términos y licencia:** el uso de la app se rige por [TERMS.md](TERMS.md); el código se distribuye bajo [MIT](LICENSE).
- **Terceros:** Kubo no incluye dependencias de terceros empaquetadas; consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## Contribución y soporte

Las contribuciones son bienvenidas. Lee [CONTRIBUTING.md](CONTRIBUTING.md) y respeta el [Código de conducta](CODE_OF_CONDUCT.md).

- **Bugs y propuestas:** abre un [issue](https://github.com/Crisswl/kubo/issues) con la plantilla correspondiente.
- **Seguridad:** reporta en privado según [SECURITY.md](SECURITY.md).
- **Cambios:** consulta [CHANGELOG.md](CHANGELOG.md).

---

## Licencia

Código y documentación bajo la licencia [MIT](LICENSE) © 2026 Crisswl.
Kubo es gratuito; si te resulta útil, puedes compartirlo o contribuir con mejoras.
