# Guía de contribución

¡Gracias por tu interés en Kubo! Esta guía explica cómo reportar problemas,
proponer mejoras y enviar cambios.

## Código de conducta

Al participar aceptas cumplir el [Código de conducta](CODE_OF_CONDUCT.md).
Para reportes de seguridad, sigue [SECURITY.md](SECURITY.md) y **no** abras un
issue público.

## ¿Cómo reportar un bug?

1. Busca primero en los [issues existentes](https://github.com/Crisswl/kubo/issues)
   para evitar duplicados.
2. Si no existe, abre un issue con la plantilla **Bug report** e incluye:
   - Versión de Kubo (Ajustes → Acerca de Kubo) y versión de macOS.
   - Pasos para reproducirlo, resultado esperado y resultado observado.
   - Capturas o registros si ayudan (recuerda ocultar montos antes de capturar).
3. No incluyas datos financieros reales, tu PIN, la carpeta
   `~/Library/Application Support/Kubo/` ni el archivo `.key`.

## ¿Cómo proponer una funcionalidad?

Abre un issue con la plantilla **Feature request** explicando:

- El problema o necesidad que motiva la propuesta.
- Cómo encaja con la filosofía de Kubo: **local, offline, cifrado, sin telemetría
  y sin dependencias externas**.
- Alternativas que hayas considerado.

Es recomendable acordar el enfoque en el issue antes de escribir código.

## Entorno de desarrollo

Requisitos:

- macOS 13 o posterior.
- Xcode Command Line Tools (`xcode-select --install`), que incluye `swiftc`,
  `sips` e `iconutil`.
- Node.js 18 o posterior (solo para `node --check` durante la compilación).

```bash
git clone https://github.com/Crisswl/kubo.git
cd kubo
./build.sh
open build/Kubo.app
```

Para ejecutar las pruebas funcionales (usan un directorio temporal y no tocan
datos reales):

```bash
TMP=$(mktemp -d)
KUBO_DATA_DIR="$TMP" KUBO_TEST_JS="$PWD/tests/logic.js" KUBO_TEST_QUIT=1 \
  ./build/Kubo.app/Contents/MacOS/Kubo 2>&1 | grep -E "TEST_RESULT|TEST_ERROR"
```

También puedes usar `npm run lint`, `npm run build`, `npm test` y
`npm run package:dmg`. El proyecto **no tiene dependencias npm**; no ejecutes
`npm install` ni añadas paquetes sin justificarlo y documentarlo en
`THIRD_PARTY_NOTICES.md`.

## Estructura del proyecto

| Ruta | Contenido |
|---|---|
| `main.swift` | Contenedor nativo: ventana, WKWebView, cifrado AES-256-GCM, puente JS↔Swift y menús. |
| `parts/00-head.html` | HTML y CSS de la interfaz. |
| `parts/10-core.js` | Estado, almacenamiento, sanitización, formatos y cálculos. |
| `parts/15-ui.js` | Apariencia, armazón, barra lateral, opciones rápidas y diálogos base. |
| `parts/20-accounts-movements.js` | Cuentas, movimientos, contactos y gráfica. |
| `parts/25-budgets.js`, `30-recurring.js`, `35-reports.js` | Presupuestos, pagos programados e informes. |
| `parts/40-settings-lock.js`, `45-legal.js`, `50-boot.js` | Ajustes, PIN/bloqueo, documentos legales y arranque. |
| `parts/99-tail.html` | Cierre del HTML. |
| `tests/logic.js` | Suite funcional que se ejecuta dentro de la app. |
| `build.sh` | Concatena las partes, valida con `node --check`, compila Swift y firma en modo ad hoc. |
| `Info.plist` | Identificador `com.crvz.kubo`, versión y requisitos de macOS. |
| `PRIVACIDAD-Y-ACCESIBILIDAD.md` / `.html` | Documento legal y de accesibilidad de la app. |

`app.js`, `kubo.html` y `build/` se generan al compilar y no se versionan.

## Reglas del proyecto

- Mantén la app **100 % offline**: nada de `fetch`, `XMLHttpRequest`, WebSocket,
  CDN, fuentes o recursos remotos, analítica ni telemetría.
- No debilites la CSP ni añadas permisos o entidades de red en `Info.plist`.
- Conserva la compatibilidad con macOS 13+ y la interfaz en español.
- JavaScript estándar, sin frameworks ni paso de transpilación.
- Respeta la accesibilidad: `aria-*`, foco visible, `prefers-reduced-motion`,
  contraste en tema claro/oscuro y los cuatro acentos.
- Mantén los selectores y datos existentes; los cambios de estado deben pasar por
  `sanitizeState` y guardarse con `saveState()`.
- Si cambias los documentos legales integrados, actualiza `LEGAL_VERSION`,
  `LEGAL_DATE`, `PRIVACIDAD-Y-ACCESIBILIDAD.md`, `privacidad-y-accesibilidad.html`,
  `PRIVACY.md`/`TERMS.md` y las pruebas correspondientes.
- Añade o actualiza pruebas en `tests/logic.js` para cada cambio de comportamiento.

## Flujo de Pull Requests

1. Haz un *fork* y crea una rama descriptiva:
   `feat/...`, `fix/...`, `docs/...` o `chore/...`.
2. Realiza commits pequeños y claros (se recomienda Conventional Commits:
   `feat:`, `fix:`, `docs:`, `test:`, `chore:`).
3. Ejecuta `npm run lint`, `./build.sh` y la suite de pruebas.
4. Si tocaste interfaz, adjunta capturas en tema claro y oscuro (oculta montos
   reales).
5. Abre el Pull Request usando la plantilla y describe qué cambia y cómo probarlo.

CI ejecutará automáticamente la validación y compilación en macOS para cada push
y Pull Request.

## Soporte

- Dudas y errores: [issues de GitHub](https://github.com/Crisswl/kubo/issues).
- Seguridad: [SECURITY.md](SECURITY.md).
- Documentos legales: [PRIVACY.md](PRIVACY.md) y [TERMS.md](TERMS.md).
