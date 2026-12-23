## Resumen

<!-- ¿Qué cambia este Pull Request y por qué? -->

## Tipo de cambio

- [ ] Corrección de bug (`fix`)
- [ ] Nueva funcionalidad (`feat`)
- [ ] Documentación (`docs`)
- [ ] Refactorización o mantenimiento (`chore` / `refactor`)
- [ ] Pruebas (`test`)
- [ ] Seguridad

## Issues relacionados

<!-- Ej.: Closes #123, Relates to #456 -->

## Cómo se ha probado

<!-- Describe los pasos y entornos usados. -->

- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] `npm test` (indicar resultado: __/248)
- [ ] Prueba manual en macOS (indicar versión y si es Apple Silicon o Intel)

## Capturas

<!-- Si tocaste interfaz, adjunta capturas en tema claro y oscuro con los montos reales ocultos. -->

## Checklist

- [ ] El cambio funciona 100 % offline (sin `fetch`, CDN, fuentes remotas ni telemetría).
- [ ] No he debilitado la CSP, el cifrado ni los permisos de `Info.plist`.
- [ ] Los datos nuevos o modificados pasan por `sanitizeState` y se guardan con `saveState()`.
- [ ] He añadido o actualizado pruebas en `tests/logic.js` cuando corresponde.
- [ ] He actualizado la documentación (incluidos `README.md`, `CHANGELOG.md` y los documentos legales si procede).
- [ ] No he incluido secretos, API keys, certificados, `.env` ni rutas locales personales.
- [ ] Respeto el [Código de conducta](../CODE_OF_CONDUCT.md).
