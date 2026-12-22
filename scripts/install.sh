#!/usr/bin/env bash
# Kubo · descarga la Release oficial, verifica su SHA-256 e instala Kubo.app.
#
# Uso:
#   bash scripts/install.sh                 # instala la última versión en /Applications
#   bash scripts/install.sh 1.0.0           # instala una versión concreta
#   bash scripts/install.sh --dir ~/Applications
#   curl -fsSL https://raw.githubusercontent.com/Crisswl/kubo/main/scripts/install.sh | bash
set -euo pipefail

REPO="Crisswl/kubo"
VERSION=""
DEST="${KUBO_INSTALL_DIR:-/Applications}"

usage() {
  cat <<'EOF'
Kubo · instalador para macOS

Uso:
  install.sh [VERSIÓN] [--dir CARPETA]

Opciones:
  VERSIÓN        Versión a instalar sin la «v» inicial (p. ej. 1.0.0). Por defecto, la última.
  --version X    Igual que VERSIÓN.
  --dir CARPETA  Carpeta de destino (por defecto /Applications o KUBO_INSTALL_DIR).
  -h, --help     Muestra esta ayuda.

El script descarga Kubo-<versión>.dmg y SHA256SUMS.txt desde GitHub Releases,
comprueba el hash SHA-256, copia Kubo.app a la carpeta de destino y elimina el
atributo de cuarentena de Gatekeeper tras verificar la firma.
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    -h|--help) usage; exit 0 ;;
    --version)
      [ $# -ge 2 ] || { echo "Error: falta la versión después de --version" >&2; exit 2; }
      VERSION="${2#v}"; shift 2 ;;
    --dir)
      [ $# -ge 2 ] || { echo "Error: falta la carpeta después de --dir" >&2; exit 2; }
      DEST="$2"; shift 2 ;;
    -*)
      echo "Opción desconocida: $1" >&2; usage >&2; exit 2 ;;
    *)
      VERSION="${1#v}"; shift ;;
  esac
done

if ! command -v curl >/dev/null 2>&1 || ! command -v hdiutil >/dev/null 2>&1; then
  echo "Error: este instalador requiere macOS con curl y hdiutil." >&2
  exit 1
fi

if [ -z "$VERSION" ] || [ "$VERSION" = "latest" ]; then
  echo "→ Consultando la última versión publicada…"
  VERSION="$(curl -fsSL -o /dev/null -w '%{url_effective}' "https://github.com/$REPO/releases/latest" | sed 's#.*/tag/v##')"
  if [ -z "$VERSION" ] || [ "$VERSION" = "latest" ]; then
    echo "Error: no se pudo determinar la última versión." >&2
    exit 1
  fi
fi

if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.-]+)?$ ]]; then
  echo "Error: versión no válida: $VERSION" >&2
  exit 2
fi

if pgrep -x Kubo >/dev/null 2>&1; then
  echo "Error: Kubo está abierto. Ciérralo (⌘Q) y vuelve a ejecutar el instalador." >&2
  exit 1
fi

if [ "$DEST" = "/Applications" ] && [ ! -w "/Applications" ]; then
  DEST="$HOME/Applications"
  echo "Aviso: /Applications no es escribible; se instalará en $DEST"
fi
mkdir -p "$DEST"

TAG="v$VERSION"
BASE_URL="https://github.com/$REPO/releases/download/$TAG"
DMG_NAME="Kubo-$VERSION.dmg"

TMP_DIR="$(mktemp -d)"
MNT_DIR="$TMP_DIR/mnt"
mkdir -p "$MNT_DIR"
MOUNTED=0
cleanup() {
  if [ "$MOUNTED" = "1" ]; then
    hdiutil detach "$MNT_DIR" >/dev/null 2>&1 || true
  fi
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

echo "→ Descargando Kubo $VERSION y sus hashes…"
curl -fsSL --retry 3 -o "$TMP_DIR/$DMG_NAME" "$BASE_URL/$DMG_NAME"
curl -fsSL --retry 3 -o "$TMP_DIR/SHA256SUMS.txt" "$BASE_URL/SHA256SUMS.txt"

echo "→ Verificando SHA-256…"
if ! grep -q "$DMG_NAME" "$TMP_DIR/SHA256SUMS.txt"; then
  echo "Error: SHA256SUMS.txt no contiene $DMG_NAME." >&2
  exit 1
fi
(
  cd "$TMP_DIR"
  grep " $DMG_NAME\$" SHA256SUMS.txt | shasum -a 256 -c - >/dev/null
)
echo "  Hash verificado correctamente."

echo "→ Montando el DMG…"
hdiutil attach -nobrowse -readonly -mountpoint "$MNT_DIR" "$TMP_DIR/$DMG_NAME" >/dev/null
MOUNTED=1

if [ ! -d "$MNT_DIR/Kubo.app" ]; then
  echo "Error: el DMG no contiene Kubo.app." >&2
  exit 1
fi

echo "→ Instalando en $DEST/Kubo.app…"
rm -rf "$DEST/Kubo.app"
ditto "$MNT_DIR/Kubo.app" "$DEST/Kubo.app"

hdiutil detach "$MNT_DIR" >/dev/null 2>&1 || true
MOUNTED=0

# La descarga venía de internet: quitamos la cuarentena solo tras verificar el hash.
xattr -dr com.apple.quarantine "$DEST/Kubo.app" 2>/dev/null || true
codesign --verify --deep --strict "$DEST/Kubo.app"

echo ""
echo "✓ Kubo $VERSION instalado en $DEST/Kubo.app"
echo "  Ábrelo con: open \"$DEST/Kubo.app\""
