#!/usr/bin/env bash
# Kubo · ejecuta la suite funcional dentro de la app con un directorio temporal.
set -euo pipefail
cd "$(dirname "$0")/.."

APP="build/Kubo.app/Contents/MacOS/Kubo"
if [ ! -x "$APP" ]; then
  echo "→ No existe $APP; compilando primero…"
  ./build.sh
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

OUTPUT="$(KUBO_DATA_DIR="$TMP_DIR" KUBO_TEST_JS="$PWD/tests/logic.js" KUBO_TEST_QUIT=1 "$APP" 2>&1 || true)"
printf '%s\n' "$OUTPUT" | grep -E "TEST_RESULT|TEST_ERROR" || true

printf '%s\n' "$OUTPUT" | node -e '
let input = "";
process.stdin.on("data", chunk => { input += chunk; });
process.stdin.on("end", () => {
  const line = input.split("\n").find(l => l.includes("TEST_RESULT:"));
  if (!line) {
    console.error("No se recibió TEST_RESULT de la app.");
    process.exit(1);
  }
  let data;
  try {
    data = JSON.parse(line.slice(line.indexOf("TEST_RESULT:") + "TEST_RESULT:".length).trim());
  } catch (err) {
    console.error("TEST_RESULT no es JSON válido:", err.message);
    process.exit(1);
  }
  const failed = Array.isArray(data.failed) ? data.failed : [];
  if (failed.length || data.passed !== data.total || !data.total) {
    console.error(`Fallaron ${failed.length} de ${data.total} pruebas:`);
    failed.forEach(f => console.error(" - " + f));
    process.exit(1);
  }
  console.log(`OK: ${data.passed}/${data.total} pruebas aprobadas`);
});
'
