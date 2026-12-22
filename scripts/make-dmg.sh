#!/usr/bin/env bash
# Kubo · compila y empaqueta un DMG distribuible + SHA256SUMS.txt
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' Info.plist)"
APP="build/Kubo.app"
DIST="dist"
STAGE="$DIST/dmg"
DMG="$DIST/Kubo-$VERSION.dmg"

echo "→ Compilando Kubo ${VERSION}…"
./build.sh

if [ ! -d "$APP" ]; then
  echo "Error: no se generó $APP" >&2
  exit 1
fi

echo "→ Preparando contenido del DMG…"
rm -rf "$STAGE" "$DMG"
mkdir -p "$STAGE"
# ditto conserva permisos, enlaces simbólicos y atributos extendidos de la app firmada.
ditto "$APP" "$STAGE/Kubo.app"
ln -s /Applications "$STAGE/Aplicaciones"

echo "→ Creando ${DMG}…"
hdiutil create -volname "Kubo $VERSION" -srcfolder "$STAGE" -ov -format UDZO "$DMG" >/dev/null

echo "→ Calculando SHA-256…"
(
  cd "$DIST"
  shasum -a 256 "Kubo-$VERSION.dmg" > SHA256SUMS.txt
)
rm -rf "$STAGE"

echo "Empaquetado: $PWD/$DMG"
cat "$DIST/SHA256SUMS.txt"
