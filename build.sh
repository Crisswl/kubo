#!/bin/zsh
set -euo pipefail
cd "$(dirname "$0")"

APP="build/Kubo.app"
rm -rf build
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

cat parts/10-core.js parts/15-ui.js parts/20-accounts-movements.js parts/25-budgets.js \
    parts/30-recurring.js parts/35-reports.js parts/40-settings-lock.js parts/45-legal.js parts/50-boot.js > app.js
node --check app.js
cat parts/00-head.html app.js parts/99-tail.html > kubo.html
cp kubo.html "$APP/Contents/Resources/kubo.html"
cp Info.plist "$APP/Contents/Info.plist"

swiftc -O -swift-version 5 -framework Cocoa -framework WebKit -framework CryptoKit -framework Security -framework EventKit \
  main.swift -o "$APP/Contents/MacOS/Kubo"

if [ -f makeicon.swift ]; then
  swift makeicon.swift >/dev/null 2>&1 || true
  if [ -f build/icon-1024.png ]; then
    rm -rf build/AppIcon.iconset
    mkdir -p build/AppIcon.iconset
    for spec in "16:icon_16x16.png" "32:icon_16x16@2x.png" "32:icon_32x32.png" "64:icon_32x32@2x.png" \
                "128:icon_128x128.png" "256:icon_128x128@2x.png" "256:icon_256x256.png" \
                "512:icon_256x256@2x.png" "512:icon_512x512.png" "1024:icon_512x512@2x.png"; do
      size="${spec%%:*}"
      name="${spec#*:}"
      sips -z "$size" "$size" build/icon-1024.png --out "build/AppIcon.iconset/$name" >/dev/null
    done
    iconutil -c icns build/AppIcon.iconset -o "$APP/Contents/Resources/AppIcon.icns"
  fi
fi

codesign --force --deep --sign - "$APP"
xattr -cr "$APP" 2>/dev/null || true
echo "Compilado: $PWD/$APP"
