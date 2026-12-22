# Avisos de terceros (Third-Party Notices)

Kubo 1.0.0 es una aplicación nativa de macOS escrita en Swift y JavaScript estándar.
**No incluye dependencias de terceros empaquetadas**: no hay paquetes npm, bibliotecas
externas de JavaScript, fuentes, iconos, CDN ni servicios remotos. `package.json` no
declara dependencias (`dependencies`/`devDependencies` no existen).

## Componentes del sistema operativo (no redistribuidos por Kubo)

Kubo enlaza y utiliza marcos proporcionados por Apple con el sistema operativo macOS.
No se incluyen en el repositorio ni se redistribuyen; su uso se rige por los términos
de la licencia de macOS/Xcode que correspondan al usuario:

| Componente | Uso en Kubo | Proveedor | Licencia / términos |
|---|---|---|---|
| Swift Standard Library / Foundation | Lógica de la app nativa | Apple | Swift License (Apache 2.0 con excepción de runtime) |
| AppKit / Cocoa | Ventana, menús y ciclo de vida | Apple | Términos de macOS / Xcode |
| WebKit (WKWebView) | Renderizado del HTML/CSS/JS embebido | Apple | Términos de macOS / Xcode |
| CryptoKit | Cifrado AES-256-GCM | Apple | Términos de macOS / Xcode |
| Security / CommonCrypto (SecRandomCopyBytes) | Generación de la clave aleatoria | Apple | Términos de macOS / Xcode |
| UniformTypeIdentifiers | Selección y validación de imágenes | Apple | Términos de macOS / Xcode |

## Herramientas de desarrollo (no forman parte del binario distribuido)

| Herramienta | Uso | Licencia |
|---|---|---|
| Swift / `swiftc` (Xcode Command Line Tools) | Compilar `main.swift` | Apple / Swift License |
| Node.js (`node --check`) | Validación de sintaxis en `build.sh` y CI | MIT |
| Git y GitHub Actions | Control de versiones y CI | GPL-2.0 / términos de GitHub |
| Icono de la app | Generado en el propio repositorio por `makeicon.swift` (CoreGraphics, sips, iconutil) | Código del proyecto (MIT) |

## Documentación y plantillas

- El código de conducta (`CODE_OF_CONDUCT.md`) está adaptado de
  [Contributor Covenant, versión 2.1](https://www.contributor-covenant.org/es/version/2/1/code_of_conduct/),
  disponible bajo la licencia [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
- Las insignias (badges) del `README.md` se muestran mediante `img.shields.io`, pero son
  imágenes externas del README y no recursos de la aplicación.
- Las plantillas de issues y Pull Request son de autoría propia del proyecto.

## Licencia del proyecto

El código de Kubo se distribuye bajo la licencia **MIT** incluida en `LICENSE`.
Si en el futuro se añade una dependencia de terceros, deberá documentarse en este
archivo con su versión, autor, licencia y enlace al proyecto original.
