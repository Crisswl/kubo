#!/usr/bin/env bash
# Kubo · validación ligera de sintaxis y metadatos (no genera binarios).
set -euo pipefail
cd "$(dirname "$0")/.."

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "→ Validando Info.plist…"
plutil -lint Info.plist

echo "→ Validando package.json…"
node -e "JSON.parse(require('fs').readFileSync('package.json', 'utf8')); console.log('package.json OK')"

echo "→ Validando sintaxis del JavaScript de la app…"
cat parts/10-core.js parts/15-ui.js parts/20-accounts-movements.js parts/25-budgets.js \
    parts/30-recurring.js parts/35-reports.js parts/40-settings-lock.js parts/45-legal.js \
    parts/50-boot.js > "$TMP_DIR/app-check.js"
node --check "$TMP_DIR/app-check.js"

echo "→ Validando sintaxis de tests/logic.js…"
{
  printf 'async function __kuboTestCheck() {\n'
  cat tests/logic.js
  printf '\n}\n'
} > "$TMP_DIR/test-check.js"
node --check "$TMP_DIR/test-check.js"

echo "→ Comprobando que la app no contiene URLs remotas ni telemetría…"
if grep -nE "(fetch\(|XMLHttpRequest|WebSocket|https?://)" parts/*.js parts/00-head.html | grep -v "www.w3.org/2000/svg" | grep -v "legal\|terms\|privacy\|github.com/Crisswl/kubo"; then
  echo "Aviso: revisa las coincidencias anteriores (pueden ser enlaces legales/texto, no red)."
fi

echo "Lint OK"
