# Política de seguridad

## Versiones soportadas

| Versión | ¿Recibe parches de seguridad? |
|---|---|
| 1.0.x | Sí |
| anteriores | No |

## Cómo reportar una vulnerabilidad

**No abras un issue público para vulnerabilidades de seguridad.**

Usa preferentemente una de estas vías privadas:

1. **GitHub Security Advisories (recomendado):**
   <https://github.com/Crisswl/kubo/security/advisories/new>
2. **Correo electrónico:** `onassiscrvz@gmail.com` con el asunto
   `[SECURITY] Kubo <versión>`.

Incluye, en la medida de lo posible:

- Versión de Kubo y de macOS afectadas.
- Descripción del problema y su impacto real o potencial.
- Pasos para reproducirlo o una prueba de concepto mínima.
- Cualquier propuesta de mitigación o parche que desees compartir.
- Un medio de contacto para coordinarnos.

### Compromisos

- Acusamos recibo en un plazo orientativo de **72 horas**.
- Te informaremos del estado de la investigación y de la corrección propuesta.
- No compartiremos tu identidad sin tu permiso.
- Si lo solicitas, te acreditaremos en las notas de la versión corregida.
- Aplicaremos divulgación coordinada: te pedimos no publicar detalles hasta que
  exista una versión corregida o hayan pasado 90 días desde el reporte.

## Alcance

Quedan dentro del alcance, entre otros:

- El cifrado en reposo (`data.enc` / `.key`), la generación de la clave y el
  almacenamiento del PIN o su verificación.
- El aislamiento de la WebView, la política CSP, la carga de `kubo.html` y el
  puente nativo `window.webkit.messageHandlers.kubo`.
- La validación y saneamiento de datos importados o guardados
  (`sanitizeState`, fotos de perfil, nombres y textos).
- El flujo de aceptación legal y la lógica de bloqueo/autobloqueo.
- Los scripts `build.sh`, `scripts/make-dmg.sh` y el flujo de CI.

Quedan **fuera del alcance** (son limitaciones conocidas y documentadas):

- El hecho de que `.key` se guarde junto a `data.enc` en la misma carpeta privada:
  el cifrado protege el archivo en reposo, no frente a un actor con acceso completo
  a la sesión de macOS del usuario.
- La compilación local firmada en modo ad hoc y sin notarizar; no usa App Sandbox.
- El acceso físico a un equipo desbloqueado o con la app abierta.
- Ataques de fuerza bruta contra un PIN de 4 a 8 dígitos con acceso local al
  dispositivo (el hash con sal y 210 000 iteraciones solo los encarece).
- La ejecución de código arbitrario en la página mediante variables de entorno
  `KUBO_TEST_JS` / `KUBO_DATA_DIR`: son mecanismos exclusivos para pruebas locales
  y requieren control del proceso que inicia la app.

## Prácticas recomendadas para usuarios

- Mantén macOS actualizado y activa FileVault.
- Descarga la app solo desde las Releases oficiales y verifica el hash SHA-256.
- Si compartes pantalla, activa «Ocultar montos» o bloquea Kubo.
- No compartas la carpeta `~/Library/Application Support/Kubo/`.
